"use client";

// Site image status (Phase 2) — the transparent "what happened to my images"
// surface required by the roadmap: ready / failed counts, the failed slot
// list, and a retry button that re-runs the image pipeline for failed slots.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon, Loader2, RefreshCw } from "lucide-react";
import { makeT } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";

export type MediaStatusUI = {
  ready: number;
  failed: number;
  uploaded: number;
  failedItems: { slotKey: string; slotType: string; pageSlug: string; error: string | null; alt: string }[];
  lastProvider: string | null;
};

export function MediaStatusBar({ siteId, locale, status, locked }: { siteId: string; locale: string; status: MediaStatusUI; locked: boolean }) {
  const t = makeT(locale);
  const router = useRouter();
  const { toast } = useToast();
  const [retrying, setRetrying] = useState(false);

  async function retry() {
    setRetrying(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/media?retry=1`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { code?: string; error?: string };
      if (res.ok) {
        toast({ title: t("common.success"), description: t("media.retried"), variant: "success" });
        router.refresh();
      } else if (data.code === "PENDING_PLAN_LOCK") {
        toast({ title: t("common.error"), description: t("media.retryLocked"), variant: "error" });
      } else {
        toast({ title: t("common.error"), description: data.error ?? t("cm.image.errGeneric"), variant: "error" });
      }
    } finally {
      setRetrying(false);
    }
  }

  const total = status.ready + status.failed;
  if (total === 0 && status.uploaded === 0) return null;

  return (
    <div className="rounded-2xl border border-line bg-surface/60 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-300">
          <span className="inline-flex items-center gap-2 font-medium text-white">
            <ImageIcon className="h-4 w-4 text-slate-400" />
            {t("media.statusTitle")}
          </span>
          <span className="text-emerald-300">{t("media.ready").replace("{n}", String(status.ready))}</span>
          {status.uploaded > 0 ? (
            <span className="text-sky-300">{t("media.uploaded").replace("{n}", String(status.uploaded))}</span>
          ) : null}
          {status.failed > 0 ? (
            <span className="text-amber-300">{t("media.failed").replace("{n}", String(status.failed))}</span>
          ) : null}
        </div>
        {status.failed > 0 ? (
          <Button size="sm" variant="outline" onClick={() => void retry()} disabled={retrying || locked} title={locked ? t("media.retryLocked") : undefined}>
            {retrying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            {t("media.retry")}
          </Button>
        ) : null}
      </div>
      {status.failedItems.length > 0 ? (
        <ul className="mt-3 space-y-1 border-t border-line pt-3">
          {status.failedItems.map((f) => (
            <li key={f.slotKey} className="text-xs text-slate-400">
              <span className="font-mono text-slate-500">{f.slotType}</span>
              {" — "}
              {f.alt || f.pageSlug}
              {f.error ? <span className="text-slate-500"> ({f.error})</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
