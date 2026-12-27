"use client";

// Inspector rail (roadmap V8): DIRECT visual editing without AI. The selected
// element's schema-driven fields (text/image/link/settings) edit the client
// state and auto-save through the zero-token sections API. Shared nav/footer
// fields save straight into the blueprint shell definition (original
// definition, not the current page).

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Copy, ChevronDown, ChevronUp, ExternalLink, Save, Trash2 } from "lucide-react";
import { makeT, makeTf } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { FieldEditor, type CatalogFieldUI } from "@/components/schema-fields";
import { cn } from "@/lib/utils";
import type { SectionCatalogEntry } from "@/sections/schema";
import type { BlueprintShell } from "@/modules/ai-gateway/blueprint";
import type { SfRef } from "@/modules/editor/refs";
import type { EditorSectionUI } from "./spec-canvas";

export function EditorInspector({
  siteId,
  locale,
  selection,
  section,
  catalogEntry,
  shell,
  shellPages,
  widgetLink,
  focusProp,
  onPickMedia,
  onSectionProps,
  onSectionVariant,
  onSectionAction,
  onShellSaved,
  locked,
}: {
  siteId: string;
  locale: string;
  selection: SfRef | null;
  section: EditorSectionUI | null;
  catalogEntry: SectionCatalogEntry | undefined;
  shell: BlueprintShell | null;
  shellPages: { path: string; title: string }[];
  widgetLink: string;
  /** Top-level prop field to scroll to + highlight (double-click in the
   *  manual edit mode opens the rail on the owning field). */
  focusProp?: string | null;
  onPickMedia: (set: (v: string) => void) => void;
  onSectionProps: (sectionId: string, key: string, value: unknown) => void;
  onSectionVariant: (sectionId: string, variant: string) => void;
  onSectionAction: (action: "up" | "down" | "duplicate" | "delete", sectionId: string) => void;
  onShellSaved: () => void;
  locked: boolean;
}) {
  const t = makeT(locale);
  const tf = makeTf(locale);
  const { toast } = useToast();
  const [shellDraft, setShellDraft] = useState<BlueprintShell | null>(shell);
  const [savingShell, setSavingShell] = useState(false);
  const fieldsRef = useRef<HTMLDivElement>(null);
  const [highlightKey, setHighlightKey] = useState<string | null>(null);
  const fa = locale === "fa";

  // Double-click on the canvas → the owning field scrolls into view and
  // pulses, so the user SEES which field the clicked text maps to.
  useEffect(() => {
    if (!focusProp) return;
    const node = fieldsRef.current?.querySelector<HTMLElement>(`[data-field-key="${CSS.escape(focusProp)}"]`);
    if (!node) return;
    node.scrollIntoView({ block: "center", behavior: "smooth" });
    setHighlightKey(focusProp);
    const timer = setTimeout(() => setHighlightKey(null), 2400);
    return () => clearTimeout(timer);
  }, [focusProp, section?.id]);

  useEffect(() => {
    setShellDraft(shell);
  }, [shell]);

  async function saveShell() {
    if (!shellDraft || savingShell) return;
    setSavingShell(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/shell`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(shellDraft),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.ok) {
        toast({ title: t("common.success"), description: t("common.saved"), variant: "success" });
        onShellSaved();
      } else {
        toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
      }
    } finally {
      setSavingShell(false);
    }
  }

  const navText = shellDraft ? shellDraft.nav.map((n) => `${n.label} = /${n.pagePath}`).join("\n") : "";
  const footerText = shellDraft
    ? shellDraft.footer.columns.map((c) => `${c.title} :: ${c.links.map((l) => `${l.label} = ${l.href}`).join(", ")}`).join("\n")
    : "";

  function parseNavText(text: string): BlueprintShell["nav"] {
    const pagePaths = new Set(shellPages.map((p) => p.path));
    const out: BlueprintShell["nav"] = [];
    for (const line of text.split("\n")) {
      const m = /^\s*(.+?)\s*=\s*\/?(.+?)\s*$/.exec(line);
      if (!m) continue;
      const path = m[2].trim();
      if (pagePaths.has(path)) out.push({ label: m[1].trim().slice(0, 60), pagePath: path });
    }
    return out.length > 0 ? out : shellDraft?.nav ?? [];
  }

  if (!selection) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="text-xs leading-relaxed text-slate-500">{t("ve.selectHint")}</p>
        <p className="text-[11px] text-slate-600">{t("ve.inlineEditHint")}</p>
      </div>
    );
  }

  if (selection.kind === "region") {
    return (
      <div className="space-y-3 p-4">
        <p className="text-xs font-semibold text-slate-200">{selection.label}</p>
        <p className="text-[11px] leading-relaxed text-slate-400">{t("ve.regionManualNote")}</p>
      </div>
    );
  }

  if (selection.kind === "widget") {
    return (
      <div className="space-y-3 p-4">
        <p className="text-xs font-semibold text-slate-200">{selection.label}</p>
        <p className="text-[11px] leading-relaxed text-slate-400">{t("ve.widgetNote")}</p>
        <Link href={widgetLink} className="inline-flex h-9 items-center gap-2 rounded-xl border border-line px-3 text-xs text-slate-200 hover:bg-white/[0.06]">
          <ExternalLink className="h-3.5 w-3.5" />
          {t("wg.title")}
        </Link>
      </div>
    );
  }

  // Shared chrome — the ORIGINAL definition (blueprint shell).
  if ((selection.kind === "nav" || selection.kind === "footer") && shell && shellDraft) {
    return (
      <div className="space-y-3 p-4">
        <div>
          <p className="text-xs font-semibold text-slate-200">{t("ve.shellSection")}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{t("ve.shellNote")}</p>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-400">{t("ve.brandText")}</Label>
          <input
            value={shellDraft.brandText}
            onChange={(e) => setShellDraft({ ...shellDraft, brandText: e.target.value.slice(0, 60) })}
            className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-400">{t("ve.ctaLabel")}</Label>
          <input
            value={shellDraft.ctaLabel ?? ""}
            onChange={(e) => setShellDraft({ ...shellDraft, ctaLabel: e.target.value.slice(0, 40) || undefined })}
            className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-400">{t("ve.ctaPagePath")}</Label>
          <select
            value={shellDraft.ctaPagePath ?? ""}
            onChange={(e) => setShellDraft({ ...shellDraft, ctaPagePath: e.target.value || undefined })}
            className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
          >
            <option value="" className="bg-slate-900">—</option>
            {shellPages.map((p) => (
              <option key={p.path} value={p.path} className="bg-slate-900">
                {p.title}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-400">{t("ve.navLinks")}</Label>
          <textarea
            value={navText}
            rows={4}
            onChange={(e) => setShellDraft({ ...shellDraft, nav: parseNavText(e.target.value) })}
            className="w-full rounded-xl border border-line bg-white/[0.03] p-2.5 text-xs leading-relaxed text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/30"
            dir="ltr"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-400">{t("ve.footerCopyright")}</Label>
          <input
            value={shellDraft.footer.copyright}
            onChange={(e) => setShellDraft({ ...shellDraft, footer: { ...shellDraft.footer, copyright: e.target.value.slice(0, 160) } })}
            className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-400">{t("ve.footerColumns")}</Label>
          <textarea
            value={footerText}
            rows={4}
            onChange={(e) => {
              const columns = e.target.value.split("\n").slice(0, 4).map((line) => {
                const [title, links] = line.split("::");
                const parsedLinks = (links ?? "")
                  .split(",")
                  .map((l) => {
                    const lm = /^\s*(.+?)\s*=\s*(.+?)\s*$/.exec(l);
                    return lm ? { label: lm[1].slice(0, 60), href: lm[2].slice(0, 300) } : null;
                  })
                  .filter((l): l is { label: string; href: string } => !!l);
                return { title: (title ?? "").trim().slice(0, 60), links: parsedLinks };
              });
              setShellDraft({ ...shellDraft, footer: { ...shellDraft.footer, columns } });
            }}
            className="w-full rounded-xl border border-line bg-white/[0.03] p-2.5 text-xs leading-relaxed text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/30"
            dir="auto"
          />
        </div>
        <Button type="button" size="sm" className="h-9 w-full" onClick={saveShell} disabled={savingShell || locked}>
          {savingShell ? <Save className="h-4 w-4 animate-pulse" /> : <Save className="h-4 w-4" />}
          {t("common.save")}
        </Button>
      </div>
    );
  }

  if ((selection.kind === "nav" || selection.kind === "footer") && !shell) {
    return <p className="p-4 text-[11px] leading-relaxed text-slate-500">{t("ve.chatHint")}</p>;
  }

  // Section — schema-driven direct editing.
  if (!section || !catalogEntry) {
    return <p className="p-4 text-xs text-slate-500">{t("sec.previewHint")}</p>;
  }

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-semibold text-slate-200">
          #{selection.num} · {catalogEntry.label[fa ? "fa" : "en"]}
        </p>
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" aria-label={t("wg.moveUp")} onClick={() => onSectionAction("up", section.id)} className="rounded p-1 text-slate-400 hover:bg-white/[0.08]">
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button type="button" aria-label={t("wg.moveDown")} onClick={() => onSectionAction("down", section.id)} className="rounded p-1 text-slate-400 hover:bg-white/[0.08]">
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          <button type="button" aria-label={t("sec.duplicate")} onClick={() => onSectionAction("duplicate", section.id)} className="rounded p-1 text-slate-400 hover:bg-white/[0.08]">
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button type="button" aria-label={t("sec.deleteConfirm")} onClick={() => onSectionAction("delete", section.id)} className="rounded p-1 text-rose-300 hover:bg-rose-500/10">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      {locked ? <p className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-3 py-2 text-[11px] text-amber-200">{t("ve.pendingPlanNotice")}</p> : null}

      {catalogEntry.variants.length > 0 ? (
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-400">{t("sec.variant")}</Label>
          <select
            value={section.variant ?? ""}
            onChange={(e) => onSectionVariant(section.id, e.target.value)}
            className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
          >
            <option value="" className="bg-slate-900">—</option>
            {catalogEntry.variants.map((v) => (
              <option key={v.value} value={v.value} className="bg-slate-900">
                {v.label[fa ? "fa" : "en"]}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div ref={fieldsRef} className="space-y-3">
        {catalogEntry.fields.map((field) => (
          <div
            key={field.key}
            data-field-key={field.key}
            className={cn(
              "rounded-xl transition-shadow duration-300",
              highlightKey === field.key ? "ring-2 ring-indigo-400 ring-offset-2 ring-offset-[#0b0f19]" : ""
            )}
          >
            <FieldEditor
              field={field as CatalogFieldUI}
              value={section.props[field.key]}
              locale={locale}
              onPickMedia={onPickMedia}
              onChange={(v) => onSectionProps(section.id, field.key, v)}
            />
          </div>
        ))}
      </div>
      <p className="text-[10px] text-slate-600">{tf("ve.pageChip", { page: selection.pagePath })}</p>
    </div>
  );
}
