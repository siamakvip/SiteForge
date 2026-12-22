"use client";

import { useState } from "react";
import { Eye, MoreHorizontal, Settings } from "lucide-react";
import { makeT } from "@/i18n/client";

/** Row actions dropdown for the user's sites table (Phase A: placeholder items). */
export function RowActions({ locale }: { locale: string }) {
  const t = makeT(locale);
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        aria-label={t("dash.open")}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            role="menu"
            className="absolute end-0 z-50 mt-1 w-48 overflow-hidden rounded-xl border border-line bg-surface shadow-xl"
          >
            <button
              type="button"
              role="menuitem"
              disabled
              title={t("dash.previewSoon")}
              className="flex w-full cursor-not-allowed items-center gap-2 px-3 py-2.5 text-start text-xs text-slate-500"
            >
              <Eye className="h-3.5 w-3.5" />
              {t("dash.preview")}
              <span className="ms-auto text-[10px] text-slate-600">{t("common.comingSoon")}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              disabled
              title={t("dash.settingsSoon")}
              className="flex w-full cursor-not-allowed items-center gap-2 border-t border-line px-3 py-2.5 text-start text-xs text-slate-500"
            >
              <Settings className="h-3.5 w-3.5" />
              {t("side.settings")}
              <span className="ms-auto text-[10px] text-slate-600">{t("common.comingSoon")}</span>
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

