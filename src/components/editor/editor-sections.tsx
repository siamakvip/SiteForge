"use client";

// Sections rail tab (Section-Editor integration — roadmap V9): the page
// STRUCTURE surface of the merged editor. Everything the standalone Section
// Editor used to do — the ordered section list with summaries, add-from-
// catalog, reorder, duplicate, delete — lives HERE, reusing the merged
// editor's shared infrastructure (client state + zero-token sections API +
// auto-save + materializing rebuild). Element SETTINGS stay in the Settings
// tab, so structure has exactly one home and settings another.
//
// Selecting a row lands the section in the Settings tab (same selection the
// canvas click produces — one selection model, no parallel one).

import { useState } from "react";
import { ChevronDown, ChevronUp, Copy, Plus, Trash2 } from "lucide-react";
import { makeT } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { summarizeSection, type SectionCatalogEntry } from "@/sections/schema";
import type { SiteSpecSectionType } from "@/modules/ai-gateway/spec";
import type { EditorSectionUI } from "./spec-canvas";

export function EditorSections({
  locale,
  sections,
  catalog,
  selectedSectionId,
  dirty,
  locked,
  onSelect,
  onSectionAction,
  onAddSection,
}: {
  locale: string;
  sections: EditorSectionUI[];
  catalog: SectionCatalogEntry[];
  selectedSectionId: string | null;
  dirty: boolean;
  locked: boolean;
  onSelect: (sectionId: string) => void;
  onSectionAction: (action: "up" | "down" | "duplicate" | "delete", sectionId: string) => void;
  onAddSection: (type: string) => void;
}) {
  const t = makeT(locale);
  const fa = locale === "fa";
  const [newType, setNewType] = useState<string>(catalog[0]?.type ?? "");

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* add section — one control, one place */}
      <div className="flex shrink-0 gap-2 border-b border-line px-3 py-2.5">
        <select
          value={newType}
          onChange={(e) => setNewType(e.target.value)}
          className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-2 text-xs text-slate-100 outline-none focus:border-indigo-400/60"
          aria-label={t("sec.pickType")}
        >
          {catalog.map((c) => (
            <option key={c.type} value={c.type} className="bg-slate-900">
              {c.label[fa ? "fa" : "en"]}
            </option>
          ))}
        </select>
        <Button
          type="button"
          size="sm"
          className="h-9 shrink-0"
          onClick={() => onAddSection(newType)}
          disabled={locked}
          title={t("sec.addSection")}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {dirty ? (
        <div className="shrink-0 px-3 pt-2">
          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">{t("sec.dirty")}</span>
        </div>
      ) : null}

      {/* ordered section list with content summaries */}
      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto p-3">
        {sections.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-6 text-center text-xs text-slate-500">{t("sec.empty")}</p>
        ) : (
          <ul className="space-y-1.5">
            {sections.map((s, idx) => {
              const entry = catalog.find((c) => c.type === s.type);
              const isSel = s.id === selectedSectionId;
              return (
                <li key={s.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelect(s.id)}
                    onKeyDown={(e) => e.key === "Enter" && onSelect(s.id)}
                    className={cn(
                      "w-full cursor-pointer rounded-xl border p-2.5 text-start transition-colors",
                      isSel ? "border-indigo-400/60 bg-indigo-500/[0.08]" : "border-line bg-white/[0.02] hover:bg-white/[0.05]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-semibold text-slate-100">
                        {idx + 1}. {entry?.label[fa ? "fa" : "en"] ?? s.type}
                        {s.variant ? <span className="ms-1 text-[10px] font-normal text-slate-400">({s.variant})</span> : null}
                      </span>
                      <span className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          aria-label={t("wg.moveUp")}
                          disabled={idx === 0}
                          onClick={(e) => { e.stopPropagation(); onSectionAction("up", s.id); }}
                          className="rounded p-1 text-slate-400 hover:bg-white/[0.08] disabled:opacity-30"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={t("wg.moveDown")}
                          disabled={idx === sections.length - 1}
                          onClick={(e) => { e.stopPropagation(); onSectionAction("down", s.id); }}
                          className="rounded p-1 text-slate-400 hover:bg-white/[0.08] disabled:opacity-30"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={t("sec.duplicate")}
                          onClick={(e) => { e.stopPropagation(); onSectionAction("duplicate", s.id); }}
                          className="rounded p-1 text-slate-400 hover:bg-white/[0.08]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={t("sec.deleteConfirm")}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm(t("sec.deleteConfirm"))) onSectionAction("delete", s.id);
                          }}
                          className="rounded p-1 text-rose-300 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    </div>
                    <div className="mt-1 truncate text-[11px] text-slate-500">
                      {summarizeSection(s.type as SiteSpecSectionType, s.props, fa ? "fa" : "en") || s.id}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
