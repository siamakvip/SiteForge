"use client";

// Widget instances dashboard (roadmap V4 — Schema Dashboard).
// The panel engine is GENERIC: the form for each widget's settings is rendered
// from the declarative prop schema (catalog.fields) — not hand-coded per
// widget. Adding a widget to the registry + schema automatically makes it
// manageable here (the Slider/FAQ pilot rides on this same engine).
// Zero-token: every action is a plain REST call against the blueprint.

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { makeT } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { summarizeProps } from "@/widgets/schema";
import type { BlueprintWidgetName } from "@/modules/ai-gateway/blueprint";

// ---- UI shapes (serializable across the server/client boundary) ----

export type CatalogFieldUI = {
  key: string;
  type: "string" | "text" | "bool" | "int" | "media" | "list";
  label: { en: string; fa: string };
  maxLength?: number;
  min?: number;
  max?: number;
  defaultValue?: boolean | number;
  required?: boolean;
  itemFields?: CatalogFieldUI[];
  itemKeep?: "any" | "all-required";
  maxItems?: number;
};

export type CatalogEntryUI = {
  name: string;
  label: { en: string; fa: string };
  planHint: { en: string; fa: string };
  fields: CatalogFieldUI[];
};

export type WidgetInstanceUI = {
  id: string;
  widget: string;
  pagePath: string;
  props: Record<string, unknown> | null;
};

export type WidgetsManagerProps = {
  siteId: string;
  locale: string;
  pages: { path: string; title: string }[];
  instances: WidgetInstanceUI[];
  catalog: CatalogEntryUI[];
  locked?: boolean;
};

type MediaItem = { id: string; url: string; alt: string };

// ---- Schema-driven field editor (the generic panel engine) ----

function defaultForField(f: CatalogFieldUI): unknown {
  switch (f.type) {
    case "bool":
      return f.defaultValue === true;
    case "int":
      return f.defaultValue ?? f.min ?? 0;
    case "list":
      return [];
    default:
      return "";
  }
}

function defaultProps(fields: CatalogFieldUI[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) out[f.key] = defaultForField(f);
  return out;
}

function FieldEditor({
  field,
  value,
  onChange,
  locale,
  onPickMedia,
}: {
  field: CatalogFieldUI;
  value: unknown;
  onChange: (v: unknown) => void;
  locale: string;
  onPickMedia: (set: (v: string) => void) => void;
}) {
  const t = makeT(locale);
  const label = field.label[locale === "fa" ? "fa" : "en"];

  if (field.type === "bool") {
    return (
      <label className="flex items-center gap-2 text-sm text-slate-200">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 rounded border-line accent-indigo-500"
        />
        {label}
      </label>
    );
  }

  if (field.type === "int") {
    return (
      <div className="space-y-1.5">
        <Label className="text-xs text-slate-400">{label}</Label>
        <Input
          type="number"
          min={field.min}
          max={field.max}
          value={typeof value === "number" ? String(value) : ""}
          onChange={(e) => {
            const n = Number.parseInt(e.target.value, 10);
            onChange(Number.isFinite(n) ? n : field.defaultValue ?? field.min ?? 0);
          }}
          className="h-9 bg-white/[0.03]"
        />
      </div>
    );
  }

  if (field.type === "text") {
    return (
      <div className="space-y-1.5">
        <Label className="text-xs text-slate-400">{label}</Label>
        <textarea
          rows={3}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-line bg-white/[0.03] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
        />
      </div>
    );
  }

  if (field.type === "media") {
    return (
      <div className="space-y-1.5">
        <Label className="text-xs text-slate-400">{label}</Label>
        <div className="flex items-center gap-2">
          <Input
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/api/media/…"
            className="h-9 bg-white/[0.03] font-mono text-xs"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 border-line"
            onClick={() => onPickMedia((v) => onChange(v))}
          >
            <ImagePlus className="h-4 w-4" />
            {t("wg.mediaPicker")}
          </Button>
        </div>
      </div>
    );
  }

  if (field.type === "list") {
    const items = Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
    const itemFields = field.itemFields ?? [];
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-slate-400">
            {label} {field.maxItems ? `(${items.length}/${field.maxItems})` : `(${items.length})`}
          </Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={field.maxItems !== undefined && items.length >= field.maxItems}
            className="h-7 border-line text-xs"
            onClick={() => {
              const next = [...items];
              const item: Record<string, unknown> = {};
              for (const it of itemFields) item[it.key] = defaultForField(it);
              next.push(item);
              onChange(next);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            {t("wg.addItem")}
          </Button>
        </div>
        {items.map((item, idx) => (
          <div key={idx} className="space-y-2 rounded-xl border border-line bg-white/[0.02] p-3">
            <div className="flex items-center justify-end gap-1">
              <button
                type="button"
                aria-label="up"
                disabled={idx === 0}
                onClick={() => {
                  const next = [...items];
                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                  onChange(next);
                }}
                className="rounded p-1 text-slate-400 hover:bg-white/[0.06] disabled:opacity-30"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="down"
                disabled={idx === items.length - 1}
                onClick={() => {
                  const next = [...items];
                  [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                  onChange(next);
                }}
                className="rounded p-1 text-slate-400 hover:bg-white/[0.06] disabled:opacity-30"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                className="rounded p-1 text-rose-300 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            {itemFields.map((it) => (
              <FieldEditor
                key={it.key}
                field={it}
                value={item[it.key]}
                locale={locale}
                onPickMedia={onPickMedia}
                onChange={(v) => {
                  const next = items.map((row, i) => (i === idx ? { ...row, [it.key]: v } : row));
                  onChange(next);
                }}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  // string
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-slate-400">{label}</Label>
      <Input
        value={typeof value === "string" ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 bg-white/[0.03]"
      />
    </div>
  );
}

// ---- Media archive picker (zero-token reuse surface, roadmap V2 endpoint) ----
// Exported for reuse (shell editor, roadmap V1) — same archive endpoint.

export function MediaPicker({
  siteId,
  locale,
  onClose,
  onPick,
}: {
  siteId: string;
  locale: string;
  onClose: () => void;
  onPick: (ref: string) => void;
}) {
  const t = makeT(locale);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [loading, setLoading] = useState(false);

  const search = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/media?query=${encodeURIComponent(q)}`);
      const data = (await res.json().catch(() => ({}))) as { items?: MediaItem[] };
      setItems(data.items ?? []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [siteId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="max-h-[80vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl border border-line bg-surface p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100">{t("wg.mediaPicker")}</h3>
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-white/[0.06]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("wg.mediaSearch")}
            className="h-9 bg-white/[0.03]"
            onKeyDown={(e) => e.key === "Enter" && search(query)}
          />
          <Button type="button" size="sm" onClick={() => search(query)} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("common.search")}
          </Button>
        </div>
        {items === null ? (
          <p className="py-6 text-center text-xs text-slate-500">{t("wg.mediaSearch")}</p>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">{t("wg.mediaNone")}</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {items.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onPick(`/api/media/${m.id}`);
                  onClose();
                }}
                className="group overflow-hidden rounded-lg border border-line hover:border-indigo-400/70"
                title={m.alt}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={m.alt} className="aspect-video w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---- Main manager ----

export function WidgetsManager({ siteId, locale, pages, instances, catalog, locked = false }: WidgetsManagerProps) {
  const t = makeT(locale);
  const router = useRouter();
  const { toast } = useToast();

  const [list, setList] = useState<WidgetInstanceUI[]>(instances);
  const [adding, setAdding] = useState(false);
  const [newWidget, setNewWidget] = useState<string>(catalog[0]?.name ?? "");
  const [newPage, setNewPage] = useState<string>(pages[0]?.path ?? "");
  const [newProps, setNewProps] = useState<Record<string, unknown>>(() =>
    catalog[0] ? defaultProps(catalog[0].fields) : {}
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editProps, setEditProps] = useState<Record<string, unknown>>({});
  const [editPage, setEditPage] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [pickerSet, setPickerSet] = useState<((v: string) => void) | null>(null);

  const byPage = useMemo(() => {
    const map = new Map<string, WidgetInstanceUI[]>();
    for (const w of list) {
      const arr = map.get(w.pagePath) ?? [];
      arr.push(w);
      map.set(w.pagePath, arr);
    }
    return map;
  }, [list]);

  const editCatalog = catalog.find((c) => c.name === list.find((w) => w.id === editingId)?.widget);
  const newCatalog = catalog.find((c) => c.name === newWidget);

  function guard(): boolean {
    if (locked) {
      toast({ title: t("common.error"), description: t("cm.lock.banner"), variant: "error" });
      return false;
    }
    return true;
  }

  async function call(url: string, method: string, body?: unknown) {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
      instance?: WidgetInstanceUI;
      versionNo?: number;
    };
    return { ok: res.ok, data };
  }

  function openAdd() {
    if (!guard()) return;
    setNewProps(catalog.find((c) => c.name === newWidget) ? defaultProps(catalog.find((c) => c.name === newWidget)!.fields) : {});
    setAdding(true);
  }

  function openEdit(w: WidgetInstanceUI) {
    if (!guard()) return;
    setEditingId(w.id);
    setEditPage(w.pagePath);
    const cat = catalog.find((c) => c.name === w.widget);
    const base = cat ? defaultProps(cat.fields) : {};
    setEditProps({ ...base, ...(w.props ?? {}) });
  }

  async function saveAdd() {
    if (!guard()) return;
    setSaving(true);
    try {
      const { ok, data } = await call(`/api/sites/${siteId}/widgets`, "POST", {
        widget: newWidget,
        pagePath: newPage,
        props: newProps,
      });
      if (ok && data.instance) {
        setList((prev) => [...prev, data.instance!]);
        toast({
          title: t("common.success"),
          description: t("wg.added").replace("{n}", String(data.versionNo ?? "")),
          variant: "success",
        });
        setAdding(false);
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

  async function saveEdit() {
    if (!guard() || !editingId) return;
    setSaving(true);
    try {
      const { ok, data } = await call(`/api/sites/${siteId}/widgets/${editingId}`, "PATCH", {
        pagePath: editPage,
        props: editProps,
      });
      if (ok && data.instance) {
        setList((prev) => prev.map((w) => (w.id === editingId ? data.instance! : w)));
        toast({
          title: t("common.success"),
          description: t("wg.updated").replace("{n}", String(data.versionNo ?? "")),
          variant: "success",
        });
        setEditingId(null);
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

  async function remove(id: string) {
    if (!guard()) return;
    setSaving(true);
    try {
      const { ok, data } = await call(`/api/sites/${siteId}/widgets/${id}`, "DELETE");
      if (ok) {
        setList((prev) => prev.filter((w) => w.id !== id));
        toast({ title: t("common.success"), description: t("wg.removed"), variant: "success" });
        setConfirmId(null);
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

  const onPickMedia = (set: (v: string) => void) => setPickerSet(() => set);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface/60 p-4">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Layers className="h-4 w-4 text-indigo-300" />
          {t("wg.zeroToken")} — {t("wg.liveNote")}
        </div>
        <Button onClick={openAdd} disabled={saving} size="sm" className="h-9 rounded-xl px-4">
          <Plus className="h-4 w-4" />
          {t("wg.add")}
        </Button>
      </div>

      {locked && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 text-sm text-amber-200">
          {t("cm.lock.locked")}
        </div>
      )}

      {list.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface/60 p-10 text-center text-sm text-slate-400">
          {t("wg.empty")}
        </div>
      ) : (
        pages
          .filter((p) => (byPage.get(p.path) ?? []).length > 0)
          .map((p) => (
            <div key={p.path} className="space-y-2 rounded-2xl border border-line bg-surface/60 p-4">
              <h3 className="text-sm font-semibold text-slate-200">
                {t("wg.instanceOf")} «{p.title}» <span className="font-mono text-xs text-slate-500">/{p.path}</span>
              </h3>
              {(byPage.get(p.path) ?? []).map((w) => {
                const cat = catalog.find((c) => c.name === w.widget);
                return (
                  <div key={w.id} className="rounded-xl border border-line bg-white/[0.02] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-100">
                          {cat?.label[locale === "fa" ? "fa" : "en"] ?? w.widget}
                        </div>
                        <div className="truncate text-xs text-slate-500">
                          {summarizeProps(w.widget as BlueprintWidgetName, w.props ?? {}, locale === "fa" ? "fa" : "en") || w.id}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button variant="outline" size="sm" className="h-8 border-line text-xs" onClick={() => openEdit(w)}>
                          <Pencil className="h-3.5 w-3.5" />
                          {t("wg.editProps")}
                        </Button>
                        {confirmId === w.id ? (
                          <>
                            <Button variant="danger" size="sm" className="h-8 text-xs" onClick={() => remove(w.id)} disabled={saving}>
                              {t("common.confirm")}
                            </Button>
                            <Button variant="outline" size="sm" className="h-8 border-line text-xs" onClick={() => setConfirmId(null)}>
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 border-line text-xs text-rose-300"
                            onClick={() => setConfirmId(w.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {editingId === w.id && editCatalog && (
                      <div className="mt-3 space-y-3 border-t border-line pt-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-slate-400">{t("wg.movePage")}</Label>
                          <select
                            value={editPage}
                            onChange={(e) => setEditPage(e.target.value)}
                            className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-3 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                          >
                            {pages.map((pg) => (
                              <option key={pg.path} value={pg.path} className="bg-slate-900">
                                {pg.title} (/{pg.path})
                              </option>
                            ))}
                          </select>
                        </div>
                        {editCatalog.fields.map((f) => (
                          <FieldEditor
                            key={f.key}
                            field={f}
                            value={editProps[f.key]}
                            locale={locale}
                            onPickMedia={onPickMedia}
                            onChange={(v) => setEditProps((prev) => ({ ...prev, [f.key]: v }))}
                          />
                        ))}
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" className="border-line" onClick={() => setEditingId(null)}>
                            {t("common.cancel")}
                          </Button>
                          <Button onClick={saveEdit} disabled={saving} size="sm" className="rounded-xl px-4">
                            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : t("common.save")}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))
      )}

      {adding && (
        <div className="space-y-3 rounded-2xl border border-indigo-400/30 bg-indigo-500/[0.04] p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">{t("wg.addWidget")}</h3>
            <button onClick={() => setAdding(false)} className="rounded p-1 text-slate-400 hover:bg-white/[0.06]">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">{t("wg.pickWidget")}</Label>
              <select
                value={newWidget}
                onChange={(e) => {
                  const name = e.target.value;
                  setNewWidget(name);
                  const cat = catalog.find((c) => c.name === name);
                  if (cat) setNewProps(defaultProps(cat.fields));
                }}
                className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-3 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
              >
                {catalog.map((c) => (
                  <option key={c.name} value={c.name} className="bg-slate-900">
                    {c.label[locale === "fa" ? "fa" : "en"]}
                  </option>
                ))}
              </select>
              {newCatalog && (
                <p className="text-xs text-slate-500">{newCatalog.planHint[locale === "fa" ? "fa" : "en"]}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">{t("wg.pickPage")}</Label>
              <select
                value={newPage}
                onChange={(e) => setNewPage(e.target.value)}
                className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-3 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
              >
                {pages.map((pg) => (
                  <option key={pg.path} value={pg.path} className="bg-slate-900">
                    {pg.title} (/{pg.path})
                  </option>
                ))}
              </select>
            </div>
          </div>
          {newCatalog?.fields.map((f) => (
            <FieldEditor
              key={f.key}
              field={f}
              value={newProps[f.key]}
              locale={locale}
              onPickMedia={onPickMedia}
              onChange={(v) => setNewProps((prev) => ({ ...prev, [f.key]: v }))}
            />
          ))}
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" className="border-line" onClick={() => setAdding(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={saveAdd} disabled={saving || !newPage} size="sm" className="rounded-xl px-4">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : t("wg.add")}
            </Button>
          </div>
        </div>
      )}

      {pickerSet && <MediaPicker siteId={siteId} locale={locale} onClose={() => setPickerSet(null)} onPick={(v) => pickerSet(v)} />}
    </div>
  );
}
