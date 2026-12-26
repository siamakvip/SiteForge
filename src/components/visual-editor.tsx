"use client";

// Visual Editor (roadmap V6) — section-level site editing with a LIVE
// preview. The preview renders the page through the platform's OWN section
// renderers (runtime-engine) inside this client component, so every keystroke
// re-renders the real output — no rebuild, no tokens.
//
// Save  → PUT /api/sites/[id]/sections (MANUAL ledger version, zero tokens).
// Apply → POST /api/sites/[id]/build (REVISION) — only needed for bundle
//         engines, whose live site serves built HTML; the UI states this.

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  Globe,
  Loader2,
  Monitor,
  MousePointerClick,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";import { makeT } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  FieldEditor,
  MediaPicker,
  defaultProps,
  type CatalogFieldUI,
} from "@/components/schema-fields";
import { summarizeSection, type SectionCatalogEntry } from "@/sections/schema";
import { SectionRenderer } from "@/modules/runtime-engine/sections";
import { SiteFooter, SiteNav } from "@/modules/runtime-engine/site-chrome";
import { motionClass, themeVars } from "@/modules/runtime-engine/helpers";
import type { SiteSpec, SiteSpecSection, SiteSpecSectionType } from "@/modules/ai-gateway/spec";

type SectionUI = { id: string; type: string; variant?: string; props: Record<string, unknown> };
type PageUI = { path: string; title: string; sections: SectionUI[] };

export type VisualEditorProps = {
  siteId: string;
  locale: string;
  pages: PageUI[];
  catalog: SectionCatalogEntry[];
  spec: SiteSpec;
  hasBundle: boolean;
  engine: string;
  locked?: boolean;
};

/** The live preview: platform renderers + click-to-select per section. */
function EditorPreview({
  spec,
  activeSlug,
  selectedId,
  onSelect,
}: {
  spec: SiteSpec;
  activeSlug: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const page = spec.pages.find((p) => p.slug === activeSlug) ?? spec.pages[0];
  return (
    <div
      dir={spec.locale === "fa" ? "rtl" : "ltr"}
      lang={spec.locale}
      style={themeVars(spec)}
      className={`min-h-screen ${motionClass(spec)}`}
    >
      <SiteNav spec={spec} activeSlug={page.slug} />
      <main>
        {page.sections.map((section) => {
          const selected = section.id === selectedId;
          return (
            <div
              key={section.id}
              onClick={() => onSelect(section.id)}
              className={`relative cursor-pointer transition-shadow ${
                selected
                  ? "z-10 outline outline-2 outline-indigo-400"
                  : "hover:outline hover:outline-1 hover:outline-indigo-300/40"
              }`}
            >
              {selected ? (
                <span className="absolute end-2 top-2 z-20 inline-flex items-center gap-1 rounded-full bg-indigo-500 px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                  <MousePointerClick className="h-3 w-3" />
                </span>
              ) : null}
              <SectionRenderer section={section as SiteSpecSection} spec={spec} />
            </div>
          );
        })}
      </main>
      <SiteFooter spec={spec} />
    </div>
  );
}

export function VisualEditor({
  siteId,
  locale,
  pages,
  catalog,
  spec,
  hasBundle,
  engine,
  locked = false,
}: VisualEditorProps) {
  const t = makeT(locale);
  const router = useRouter();
  const { toast } = useToast();
  const fa = locale === "fa";

  const [pagesState, setPagesState] = useState<PageUI[]>(pages);
  const [activePath, setActivePath] = useState(pages[0]?.path ?? "");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [applying, setApplying] = useState(false);
  const [width, setWidth] = useState<"desktop" | "mobile">("desktop");
  const [newType, setNewType] = useState<string>(catalog[0]?.type ?? "");
  const [pickerSet, setPickerSet] = useState<((v: string) => void) | null>(null);
  const [lastVersion, setLastVersion] = useState<number | null>(null);

  const activePage = pagesState.find((p) => p.path === activePath) ?? pagesState[0];
  const selected = activePage?.sections.find((s) => s.id === selectedId) ?? null;
  const selectedCatalog: SectionCatalogEntry | undefined = selected
    ? catalog.find((c) => c.type === selected.type)
    : undefined;

  const previewSpec = useMemo(() => {
    const clone = JSON.parse(JSON.stringify(spec)) as SiteSpec;
    const page = clone.pages.find((p) => p.slug === activePath) ?? clone.pages[0];
    if (page && activePage) {
      page.sections = activePage.sections.map((s) => ({
        id: s.id,
        type: s.type,
        props: s.props,
        ...(s.variant ? { variant: s.variant } : {}),
      })) as SiteSpecSection[];
    }
    return clone;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec, activePath, activePage?.sections]);

  function markDirty(path: string) {
    setDirty((prev) => ({ ...prev, [path]: true }));
  }

  function mutateSections(path: string, next: SectionUI[]) {
    setPagesState((prev) => prev.map((p) => (p.path === path ? { ...p, sections: next } : p)));
    markDirty(path);
  }

  function mutateProps(sectionId: string, key: string, value: unknown) {
    if (!activePage) return;
    mutateSections(
      activePage.path,
      activePage.sections.map((s) => (s.id === sectionId ? { ...s, props: { ...s.props, [key]: value } } : s))
    );
  }

  function move(idx: number, dir: -1 | 1) {
    if (!activePage) return;
    const next = [...activePage.sections];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    mutateSections(activePage.path, next);
  }

  function duplicate(idx: number) {
    if (!activePage) return;
    if (activePage.sections.length >= 20) {
      toast({ title: t("common.error"), description: t("sec.maxSections").replace("{n}", "20"), variant: "error" });
      return;
    }
    const src = activePage.sections[idx];
    const copy: SectionUI = {
      ...src,
      id: `sec-${Math.random().toString(36).slice(2, 10)}`,
      props: JSON.parse(JSON.stringify(src.props)) as Record<string, unknown>,
    };
    const next = [...activePage.sections];
    next.splice(idx + 1, 0, copy);
    mutateSections(activePage.path, next);
    setSelectedId(copy.id);
  }

  function remove(idx: number) {
    if (!activePage) return;
    mutateSections(activePage.path, activePage.sections.filter((_, i) => i !== idx));
    if (selectedId === activePage.sections[idx]?.id) setSelectedId(null);
  }

  function addSection() {
    if (!activePage) return;
    if (locked) {
      toast({ title: t("common.error"), description: t("cm.lock.banner"), variant: "error" });
      return;
    }
    if (activePage.sections.length >= 20) {
      toast({ title: t("common.error"), description: t("sec.maxSections").replace("{n}", "20"), variant: "error" });
      return;
    }
    const entry = catalog.find((c) => c.type === newType);
    if (!entry) return;
    const entryFields = entry.fields as CatalogFieldUI[];
    const section: SectionUI = {
      id: `sec-${Math.random().toString(36).slice(2, 10)}`,
      type: entry.type,
      props: defaultProps(entryFields),
    };
    // A content-list with no choice made yet: preselect the first option.
    for (const field of entryFields) {
      if (field.options && field.options.length > 0 && !section.props[field.key]) {
        section.props[field.key] = field.options[0].value;
      }
    }
    mutateSections(activePage.path, [...activePage.sections, section]);
    setSelectedId(section.id);
  }

  function switchPage(path: string) {
    if (path === activePath) return;
    if (dirty[activePath] && !window.confirm(t("sec.unsavedAlert"))) return;
    setActivePath(path);
    setSelectedId(null);
  }

  // The archive picker speaks "/api/media/<id>"; the SPEC stores "sf-media:<id>".
  const onPickMedia = (set: (v: string) => void) =>
    setPickerSet(() => (ref: string) => {
      const m = /^\/api\/media\/([A-Za-z0-9]{10,64})$/.exec(ref);
      set(m ? `sf-media:${m[1]}` : ref);
    });

  async function save() {
    if (!activePage) return;
    if (locked) {
      toast({ title: t("common.error"), description: t("cm.lock.banner"), variant: "error" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/sections`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pagePath: activePage.path, sections: activePage.sections }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        sections?: SectionUI[];
        versionNo?: number;
      };
      if (res.ok && data.sections) {
        setPagesState((prev) => prev.map((p) => (p.path === activePage.path ? { ...p, sections: data.sections! } : p)));
        setDirty((prev) => ({ ...prev, [activePage.path]: false }));
        setLastVersion(data.versionNo ?? null);
        toast({ title: t("common.success"), description: t("sec.saved").replace("{n}", String(data.versionNo ?? "")), variant: "success" });
        router.refresh();
      } else if (data.code === "PENDING_PLAN_LOCK") {
        toast({ title: t("common.error"), description: t("cm.lock.banner"), variant: "error" });
      } else {
        toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
      }
    } finally {
      setSaving(false);
    }
  }

  async function applyToLive() {
    setApplying(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/build`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string; jobId?: string };
      if (res.ok && data.jobId) {
        toast({ title: t("common.success"), description: t("sec.applied"), variant: "success" });
      } else if (data.code === "BUILD_IN_PROGRESS" || data.error === "BUILD_IN_PROGRESS") {
        toast({ title: t("common.error"), description: t("sec.buildRunning"), variant: "error" });
      } else {
        toast({ title: t("common.error"), description: t("sec.applyFailed"), variant: "error" });
      }
    } catch {
      toast({ title: t("common.error"), description: t("sec.applyFailed"), variant: "error" });
    } finally {
      setApplying(false);
    }
  }

  const anyDirty = Object.values(dirty).some(Boolean);
  const widthClass = width === "mobile" ? "max-w-[390px]" : "max-w-full";

  return (
    <div className="space-y-4">
      {/* top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface/60 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">{t("sec.page")}:</span>
          {pagesState.map((p) => (
            <button
              key={p.path}
              type="button"
              onClick={() => switchPage(p.path)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                p.path === activePath
                  ? "bg-indigo-500/15 text-indigo-200 ring-1 ring-indigo-400/40"
                  : "text-slate-300 hover:bg-white/[0.06]"
              }`}
            >
              {p.title}
              {dirty[p.path] ? <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-label={t("sec.dirty")} /> : null}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-line">
            <button
              type="button"
              onClick={() => setWidth("desktop")}
              className={`inline-flex h-8 items-center gap-1 px-2.5 text-xs ${width === "desktop" ? "bg-white/[0.08] text-white" : "text-slate-400"}`}
              aria-label={t("sec.widthDesktop")}
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setWidth("mobile")}
              className={`inline-flex h-8 items-center gap-1 px-2.5 text-xs ${width === "mobile" ? "bg-white/[0.08] text-white" : "text-slate-400"}`}
              aria-label={t("sec.widthMobile")}
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
          </div>
          {hasBundle ? (
            <Button type="button" variant="outline" size="sm" className="h-9 border-line" onClick={applyToLive} disabled={applying}>
              {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
              {applying ? t("sec.applying") : t("sec.apply")}
            </Button>
          ) : null}
          <Button type="button" size="sm" className="h-9 rounded-xl px-4" onClick={save} disabled={saving || locked || !dirty[activePath]}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {saving ? t("sec.saving") : t("sec.save")}
          </Button>
        </div>
      </div>

      {locked ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 text-sm text-amber-200">
          {t("sec.lockNote")} — {t("cm.lock.banner")}
        </div>
      ) : null}

      {!locked && lastVersion !== null ? (
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.05] px-4 py-2.5 text-xs text-emerald-200">
          {t("sec.saved").replace("{n}", String(lastVersion))}{" "}
          {hasBundle ? t("sec.bundleNote") : t("sec.specNote")}
        </div>
      ) : null}

      {!locked && lastVersion === null ? (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface/60 px-4 py-2.5 text-xs text-slate-400">
          <Eye className="h-3.5 w-3.5 text-indigo-300" />
          {t("sec.previewHint")}
          <span className="mx-1 text-slate-600">·</span>
          {hasBundle ? t("sec.bundleNote") : t("sec.specNote")}
        </div>
      ) : null}

      {/* main 3-pane layout */}
      <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)_330px]">
        {/* left — section list */}
        <div className="space-y-3 rounded-2xl border border-line bg-surface/60 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-200">{t("sec.sections")}</h2>
            {dirty[activePath] ? (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">{t("sec.dirty")}</span>
            ) : null}
          </div>
          <div className="flex gap-2">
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
            <Button type="button" size="sm" className="h-9 shrink-0" onClick={addSection} disabled={locked}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {!activePage || activePage.sections.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-6 text-center text-xs text-slate-500">{t("sec.empty")}</p>
          ) : (
            <ul className="space-y-1.5">
              {activePage.sections.map((s, idx) => {
                const entry = catalog.find((c) => c.type === s.type);
                const isSel = s.id === selectedId;
                return (
                  <li key={s.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedId(s.id)}
                      onKeyDown={(e) => e.key === "Enter" && setSelectedId(s.id)}
                      className={`w-full rounded-xl border p-2.5 text-start transition-colors ${
                        isSel ? "border-indigo-400/60 bg-indigo-500/[0.08]" : "border-line bg-white/[0.02] hover:bg-white/[0.05]"
                      }`}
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
                            onClick={(e) => { e.stopPropagation(); move(idx, -1); }}
                            className="rounded p-1 text-slate-400 hover:bg-white/[0.08] disabled:opacity-30"
                          >
                            <ChevronUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={t("wg.moveDown")}
                            disabled={idx === activePage.sections.length - 1}
                            onClick={(e) => { e.stopPropagation(); move(idx, 1); }}
                            className="rounded p-1 text-slate-400 hover:bg-white/[0.08] disabled:opacity-30"
                          >
                            <ChevronDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={t("sec.duplicate")}
                            onClick={(e) => { e.stopPropagation(); duplicate(idx); }}
                            className="rounded p-1 text-slate-400 hover:bg-white/[0.08]"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={t("sec.deleteConfirm")}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm(t("sec.deleteConfirm"))) remove(idx);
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

        {/* center — live preview */}
        <div className="order-first xl:order-none">
          <div className="overflow-hidden rounded-2xl border border-line bg-white/[0.02]">
            <div className="max-h-[72vh] overflow-y-auto [&_a]:pointer-events-none [&_button]:pointer-events-none">
              <div className={`mx-auto transition-[max-width] ${widthClass}`}>
                {activePage ? (
                  <EditorPreview
                    spec={previewSpec}
                    activeSlug={activePage.path}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* right — settings */}
        <div className="space-y-3 rounded-2xl border border-line bg-surface/60 p-4">
          <h2 className="text-sm font-semibold text-slate-200">{t("sec.settings")}</h2>
          {!selected || !selectedCatalog ? (
            <p className="rounded-xl border border-dashed border-line p-6 text-center text-xs text-slate-500">
              {t("sec.previewHint")}
            </p>
          ) : (
            <>
              {selectedCatalog.variants.length > 0 ? (
                <div className="space-y-1.5">
                  <Label className="text-xs text-slate-400">{t("sec.variant")}</Label>
                  <select
                    value={selected.variant ?? ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (!activePage) return;
                      mutateSections(
                        activePage.path,
                        activePage.sections.map((s) => {
                          if (s.id !== selected.id) return s;
                          const next = { ...s };
                          if (v) next.variant = v;
                          else delete next.variant;
                          return next;
                        })
                      );
                    }}
                    className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                  >
                    <option value="">—</option>
                    {selectedCatalog.variants.map((v) => (
                      <option key={v.value} value={v.value} className="bg-slate-900">
                        {v.label[fa ? "fa" : "en"]}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              {selectedCatalog.fields.map((field) => (
                <FieldEditor
                  key={field.key}
                  field={field as CatalogFieldUI}
                  value={selected.props[field.key]}
                  locale={locale}
                  onPickMedia={onPickMedia}
                  onChange={(v) => mutateProps(selected.id, field.key, v)}
                />
              ))}
            </>
          )}
        </div>
      </div>

      {pickerSet ? <MediaPicker siteId={siteId} locale={locale} onClose={() => setPickerSet(null)} onPick={(ref) => { pickerSet(ref); setPickerSet(null); }} /> : null}
    </div>
  );
}

// re-export for type stability in tools that inspect the module.
export type { SectionUI, PageUI };
