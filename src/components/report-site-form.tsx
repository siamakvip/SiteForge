"use client";

// Phase 4 (roadmap risk 1 — the abuse mechanism must exist BEFORE public
// hosting scales): a small "Report this site" form rendered on every
// PUBLISHED site's public pages. Posts to /api/report (anonymous, capped,
// honeypot) — 204 either way so bots learn nothing.

import { useState } from "react";
import { Flag, Loader2 } from "lucide-react";
import { makeT } from "@/i18n/client";

export function ReportSiteForm({ reportedUrl, locale }: { reportedUrl: string; locale: string }) {
  const t = makeT(locale);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [details, setDetails] = useState("");
  const [hp, setHp] = useState(""); // honeypot — humans never fill it
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: reportedUrl, email: email || undefined, details, hp: hp || undefined }),
      });
      if (res.status === 204) {
        setDone(true);
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="mt-10 flex justify-center border-t border-white/10 pt-6">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 transition-colors hover:text-slate-300"
        >
          <Flag className="h-3 w-3" />
          {t("rep.open")}
        </button>
      </div>
    );
  }

  return (
    <div className="mt-10 border-t border-white/10 pt-6">
      <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-black/20 p-5">
        <h2 className="text-sm font-semibold text-slate-200">{t("rep.title")}</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">{t("rep.desc")}</p>
        {done ? (
          <p className="mt-4 text-xs text-emerald-400" role="status">{t("rep.done")}</p>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-3">
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("rep.email")}
              className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-400/60"
            />
            <textarea
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={3000}
              rows={4}
              placeholder={t("rep.details")}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-400/60"
            />
            {/* Honeypot — visually hidden, bots fill it */}
            <input
              type="text"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="pointer-events-none absolute h-0 w-0 opacity-0"
            />
            {error ? <p className="text-xs text-red-400" role="alert">{t("rep.err")}</p> : null}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-9 rounded-lg border border-white/10 px-3 text-xs text-slate-400 hover:text-slate-200"
              >
                {t("common.cancel")}
              </button>
              <button
                type="submit"
                disabled={busy || details.trim().length === 0}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-500/80 px-4 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Flag className="h-3.5 w-3.5" />}
                {t("rep.send")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
