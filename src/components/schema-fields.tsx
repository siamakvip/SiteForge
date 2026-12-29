"use client";

// Shared schema-driven field-editing engine (roadmap V4 + V6).
//
// Extracted from widgets-manager.tsx in V6 so the Visual Editor (sections)
// and the Widgets dashboard render their forms from ONE generic engine:
// add a field type here and both surfaces get it. The field shapes mirror
// WidgetFieldSchema (serializable across the server/client boundary).

import { useCallback, useState } from "react";
import { ChevronDown, ChevronUp, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { makeT } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type CatalogFieldUI = {
  key: string;
  type: "string" | "text" | "bool" | "int" | "media" | "list" | "stringlist";
  label: { en: string; fa: string };
  maxLength?: number;
  min?: number;
  max?: number;
  defaultValue?: boolean | number;
  required?: boolean;
  itemFields?: CatalogFieldUI[];
  itemKeep?: "any" | "all-required";
  maxItems?: number;
  /** stringlist: max entries (default 12). */
  maxEntries?: number;
  /** Fixed choice list — renders a select instead of free text. */
  options?: { value: string; label: string }[];
};

export function defaultForField(f: CatalogFieldUI): unknown {
  switch (f.type) {
    case "bool":
      return f.defaultValue === true;
    case "int":
      return f.defaultValue ?? f.min ?? 0;
    case "list":
    case "stringlist":
      return [];
    default:
      return "";
  }
}

export function defaultProps(fields: CatalogFieldUI[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) out[f.key] = defaultForField(f);
  return out;
}

export function FieldEditor({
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

  // stringlist — one entry per line (V6). Stored back as string[].
  if (field.type === "stringlist") {
    const list = Array.isArray(value) ? (value as unknown[]).map((v) => String(v ?? "")) : [];
    return (
      <div className="space-y-1.5">
        <Label className="text-xs text-slate-400">
          {label} ({list.length}/{field.maxEntries ?? 12})
        </Label>
        <textarea
          rows={4}
          value={list.join("\n")}
          onChange={(e) => onChange(e.target.value.split(/\r?\n/).slice(0, field.maxEntries ?? 12))}
          className="w-full rounded-xl border border-line bg-white/[0.03] px-3 py-2 text-sm leading-relaxed text-slate-100 outline-none focus:border-indigo-400/60"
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
                aria-label={t("wg.moveUp")}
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
                aria-label={t("wg.moveDown")}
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
                aria-label={t("wg.removeItem")}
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

  // string — a select when the schema carries fixed options, free text otherwise.
  if (field.options && field.options.length > 0) {
    const current = typeof value === "string" && field.options.some((o) => o.value === value) ? value : "";
    return (
      <div className="space-y-1.5">
        <Label className="text-xs text-slate-400">{label}</Label>
        <select
          value={current}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
        >
          <option value="">—</option>
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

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

type MediaItem = { id: string; url: string; alt: string };

// ---- Media archive picker (zero-token reuse surface, roadmap V2 endpoint) ----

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
