"use client";

// Phase 4: publish / unpublish a site from the owner dashboard.
// Calls POST /api/sites/[id]/publish ({ publish: boolean }); the server
// enforces the READY+spec guard and reports coded errors that we translate.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink, Globe, Loader2, Rocket, Undo2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { makeT, type TranslationKey } from "@/i18n/client";

export type PublicUrls = {
  publicSlug: string | null;
  pathUrl: string | null;
  subdomainUrl: string | null;
};

/** Server error code → UI message key (stable machine codes from api.ts). */
const ERROR_KEY: Record<string, TranslationKey> = {
  SITE_NOT_READY: "pub.err.notReady",
  SITE_HAS_NO_SPEC: "pub.err.noSpec",
  SITE_NOT_FOUND: "pub.err.generic",
  PAYMENT_NOT_CONFIGURED: "pub.err.generic",
};

export function PublishActions({
  siteId,
  locale,
  siteName,
  siteStatus,
  initialPublished,
  canPublish,
  urls,
}: {
  siteId: string;
  locale: string;
  siteName: string;
  siteStatus: string;
  initialPublished: boolean;
  canPublish: boolean;
  urls: PublicUrls;
}) {
  const t = makeT(locale);
  const { toast } = useToast();
  const router = useRouter();
  const [published, setPublished] = useState(initialPublished);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function toggle(next: boolean) {
    setBusy(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publish: next }),
      });
      const json = (await res.json().catch(() => null)) as { code?: string } | null;
      if (res.ok) {
        setPublished(next);
        toast({ title: t("common.success"), description: t(next ? "pub.published" : "pub.unpublished"), variant: "success" });
        router.refresh();
      } else {
        const key = json?.code && ERROR_KEY[json.code] ? ERROR_KEY[json.code] : "pub.err.generic";
        toast({ title: t("common.error"), description: t(key), variant: "error" });
      }
    } catch {
      toast({ title: t("common.error"), description: t("pub.err.generic"), variant: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function copy(text: string, marker: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(marker);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable (non-secure context) — ignore */
    }
  }

  const liveUrls: { label: string; url: string }[] = [];
  if (urls.pathUrl) liveUrls.push({ label: t("pub.url.path"), url: urls.pathUrl });
  if (urls.subdomainUrl) liveUrls.push({ label: t("pub.url.subdomain"), url: urls.subdomainUrl });

  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Rocket className="h-4 w-4 text-indigo-300" />
            {t("pub.card.title")} — {siteName}
          </h2>
          <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-slate-400">{t("pub.card.desc")}</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone={published ? "READY" : siteStatus}>{t(published ? "pub.badge.live" : "pub.badge.draft")}</Badge>
          {canPublish ? (
            published ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => toggle(false)}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm font-medium text-slate-200 hover:bg-white/[0.06] disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Undo2 className="h-4 w-4" />}
                {t("pub.unpublish")}
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => toggle(true)}
                className="btn-grad inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
                {t("pub.publish")}
              </button>
            )
          ) : (
            <span className="inline-flex h-10 items-center rounded-xl border border-line px-4 text-xs text-slate-500" title={t("pub.err.notReady")}>
              {t("pub.notReadyHint")}
            </span>
          )}
        </div>
      </div>

      {published && urls.publicSlug ? (
        <div className="mt-5 space-y-2.5 border-t border-line pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{t("pub.urls.title")}</p>
          {liveUrls.map(({ label, url }) => (
            <div key={url} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white/[0.02] px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Globe className="h-4 w-4 shrink-0 text-slate-500" />
                <span className="text-xs text-slate-500">{label}</span>
                <span className="truncate font-mono text-xs text-indigo-200" dir="ltr">{url}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copy(url, url)}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:text-white"
                  title={t("common.copy")}
                >
                  {copied === url ? <span className="text-[10px] text-emerald-300">✓</span> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:text-white"
                  title={t("common.open")}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
          <p className="text-[11px] leading-relaxed text-slate-500">{t("pub.urls.note")}</p>
        </div>
      ) : null}

      {!canPublish ? <p className="mt-4 text-xs leading-relaxed text-slate-500">{t("pub.notReadyBody")}</p> : null}
    </div>
  );
}
