"use client";

// Management essentials — owner-side soft delete. The confirm dialog spells
// out the real semantics: the site disappears from the dashboard and stops
// counting toward the plan's site limit, while the data is kept (an admin
// can restore it). Calls DELETE /api/sites/[id] (soft delete server-side).

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { makeT } from "@/i18n/client";

export function DeleteSiteButton({ siteId, locale }: { siteId: string; locale: string }) {
  const t = makeT(locale);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(false);

  async function remove() {
    setBusy(true);
    setError(false);
    try {
      const res = await fetch(`/api/sites/${siteId}`, { method: "DELETE" });
      if (res.ok) {
        setDone(true);
        setOpen(false);
        router.refresh();
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="text-slate-400 hover:bg-red-500/10 hover:text-red-300"
        onClick={() => {
          setDone(false);
          setError(false);
          setOpen(true);
        }}
        title={t("sites.delete")}
      >
        <Trash2 className="h-3.5 w-3.5" />
        {t("sites.delete")}
      </Button>

      {done ? (
        <span className="text-xs text-emerald-300" role="status">
          {t("sites.deleteDone")}
        </span>
      ) : null}
      {error && !open ? (
        <span className="text-xs text-red-300" role="alert">
          {t("common.error")}
        </span>
      ) : null}

      {open ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4"
          role="dialog"
          aria-modal="true"
          aria-label={t("sites.deleteTitle")}
        >
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 className="text-base font-semibold text-white">{t("sites.deleteTitle")}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("common.cancel")}
                className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{t("sites.deleteBody")}</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button variant="danger" onClick={remove} disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                {t("sites.deleteConfirm")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
