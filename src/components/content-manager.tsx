"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { makeT } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export type ContentFieldType = "text" | "textarea" | "number" | "image" | "date" | "boolean";
export type ContentField = { name: string; label: string; type: ContentFieldType };
export type ContentTypeUI = { name: string; label: string; fields: ContentField[]; items: Record<string, unknown>[] };

export function ContentManager({ siteId, locale, contentTypes }: { siteId: string; locale: string; contentTypes: ContentTypeUI[] }) {
  const t = makeT(locale);
  const router = useRouter();
  const { toast } = useToast();

  const [types, setTypes] = useState<ContentTypeUI[]>(contentTypes);
  const [activeName, setActiveName] = useState(contentTypes[0]?.name ?? null);
  const [editing, setEditing] = useState<{ index: number; item: Record<string, unknown> } | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [confirmIndex, setConfirmIndex] = useState<number | null>(null);

  const active = types.find((ct) => ct.name === activeName) ?? types[0];

  if (!active) {
    return (
      <div className="rounded-2xl border border-line bg-surface/60 p-10 text-center text-sm text-slate-400">
        {t("cm.noTypes")}
      </div>
    );
  }

  async function persist(nextItems: Record<string, unknown>[]) {
    setSaving(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/content`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ typeName: active.name, items: nextItems }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.ok) {
        setTypes((prev) => prev.map((ct) => (ct.name === active.name ? { ...ct, items: nextItems } : ct)));
        toast({ title: t("common.success"), description: t("common.saved"), variant: "success" });
        setEditing(null);
        setCreating(false);
        router.refresh();
      } else {
        toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
      }
    } finally {
      setSaving(false);
    }
  }

  function openCreate() {
    const item: Record<string, unknown> = {};
    for (const f of active.fields) item[f.name] = f.type === "boolean" ? false : f.type === "number" ? 0 : "";
    setDraft(item);
    setCreating(true);
  }

  function openEdit(index: number) {
    setDraft({ ...active.items[index] });
    setEditing({ index, item: active.items[index] });
  }

  async function save() {
    const next = [...active.items];
    if (creating) next.push(draft);
    else if (editing) next[editing.index] = draft;
    await persist(next);
  }

  async function removeItem(index: number) {
    const next = active.items.filter((_, i) => i !== index);
    setConfirmIndex(null);
    await persist(next);
  }

  return (
    <div className="space-y-5">
      {/* Type tabs */}
      <div className="flex flex-wrap gap-2">
        {types.map((ct) => (
          <button
            key={ct.name}
            type="button"
            onClick={() => setActiveName(ct.name)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-xs font-medium transition-colors",
              ct.name === active.name
                ? "border-accent/60 bg-accent/15 text-indigo-200"
                : "border-line bg-white/[0.03] text-slate-400 hover:text-white"
            )}
          >
            {ct.label} ({ct.items.length})
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-line bg-surface/60">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-sm font-semibold text-white">{active.label}</h2>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> {t("cm.newItem")}
          </Button>
        </div>
        {active.items.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">{t("cm.empty")}</p>
        ) : (
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-slate-500">
                  {active.fields.slice(0, 4).map((f) => (
                    <th key={f.name} className="px-5 py-3 text-start font-medium">{f.label}</th>
                  ))}
                  <th className="px-5 py-3 text-end font-medium">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {active.items.map((item, i) => (
                  <tr key={i} className="border-b border-line/60 last:border-0 hover:bg-white/[0.02]">
                    {active.fields.slice(0, 4).map((f) => (
                      <td key={f.name} className="max-w-[200px] truncate px-5 py-3 text-slate-300">
                        {renderCell(item[f.name], f.type)}
                      </td>
                    ))}
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(i)}>{t("cm.edit")}</Button>
                        <Button size="sm" variant="danger" onClick={() => setConfirmIndex(i)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / edit modal */}
      {creating || editing ? (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 px-4 py-8" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 className="text-base font-semibold text-white">{creating ? t("cm.newItem") : t("cm.editItem")}</h2>
              <button type="button" onClick={() => { setCreating(false); setEditing(null); }} aria-label={t("common.close")}
                className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 space-y-4">
              {active.fields.map((f) => (
                <FieldInput key={f.name} field={f} value={draft[f.name]} onChange={(v) => setDraft((d) => ({ ...d, [f.name]: v }))} locale={locale} />
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setCreating(false); setEditing(null); }} disabled={saving}>
                {t("common.cancel")}
              </Button>
              <Button onClick={save} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {t("common.save")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Delete confirm */}
      {confirmIndex !== null ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <h2 className="text-base font-semibold text-white">{t("cm.confirmDelete")}</h2>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmIndex(null)}>{t("common.cancel")}</Button>
              <Button variant="danger" onClick={() => removeItem(confirmIndex)} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                {t("common.delete")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function renderCell(value: unknown, type: ContentFieldType): string {
  switch (type) {
    case "boolean": return value === true ? "✓" : value === false ? "—" : String(value);
    case "image": return typeof value === "string" ? `[${value}]` : "—";
    default: return value === null || value === undefined ? "—" : String(value);
  }
}

function FieldInput({ field, value, onChange, locale }: { field: ContentField; value: unknown; onChange: (v: unknown) => void; locale: string }) {
  const t = makeT(locale);
  const label = `${field.label} (${field.type})`;
  if (field.type === "boolean") {
    return (
      <label className="flex cursor-pointer items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={value === true}
          onClick={() => onChange(!(value === true))}
          className={cn("relative h-6 w-11 rounded-full transition-colors", value === true ? "bg-emerald-500/70" : "bg-white/10")}
        >
          <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all", value === true ? "start-[22px]" : "start-0.5")} />
        </button>
        <span className="text-sm text-slate-300">{field.label}</span>
      </label>
    );
  }
  if (field.type === "textarea") {
    return (
      <div>
        <Label>{label}</Label>
        <textarea
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className="w-full rounded-xl border border-line bg-white/[0.03] p-3.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/25"
        />
      </div>
    );
  }
  return (
    <div>
      <Label>{label}</Label>
      {field.type === "image" ? (
        <div className="flex items-center gap-3">
          <Input value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value)} placeholder={t("cm.imageHint")} />
          <span className="grid h-11 w-14 shrink-0 place-items-center rounded-xl border border-line text-lg font-bold text-white btn-grad">
            {typeof value === "string" && value ? value.slice(0, 1) : "•"}
          </span>
        </div>
      ) : (
        <Input
          type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
          value={value === null || value === undefined ? "" : String(value)}
          onChange={(e) => onChange(field.type === "number" ? Number(e.target.value) : e.target.value)}
        />
      )}
    </div>
  );
}
