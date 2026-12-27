"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type ShowcaseRow = {
  id: string;
  title: string;
  slug: string;
  description: string;
  coverGradient: string;
  tags: string;
  locale: string;
  featured: boolean;
  specJson?: unknown;
};

type FormState = Omit<ShowcaseRow, "id" | "specJson">;

const emptyForm: FormState = {
  title: "",
  slug: "",
  description: "",
  coverGradient: "linear-gradient(135deg,#6366F1,#8B5CF6)",
  tags: "",
  locale: "en",
  featured: false,
};

export function AdminShowcasePanel() {
  const [items, setItems] = useState<ShowcaseRow[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [editing, setEditing] = useState<ShowcaseRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [specJsonText, setSpecJsonText] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const res = await fetch("/api/admin/showcase");
      const data = (await res.json().catch(() => null)) as { items: ShowcaseRow[] } | null;
      if (res.ok && data?.items) {
        setItems(data.items);
      } else {
        setLoadError(true);
      }
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setForm(emptyForm);
    setSpecJsonText("");
    setEditing(null);
    setCreating(true);
  }

  function openEdit(row: ShowcaseRow) {
    setForm({
      title: row.title,
      slug: row.slug,
      description: row.description,
      coverGradient: row.coverGradient,
      tags: row.tags,
      locale: row.locale,
      featured: row.featured,
    });
    // Show the current spec (pretty-printed) so admins can edit or inspect it.
    setSpecJsonText(row.specJson ? JSON.stringify(row.specJson, null, 2) : "");
    setEditing(row);
    setCreating(true);
  }

  function close() {
    setCreating(false);
    setEditing(null);
    setFormError(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (form.title.trim().length < 2) return;
    setFormError(null);
    // specJson is optional; when provided it must be valid JSON (the API
    // additionally validates the SiteSpec shape via sanitizeSpec).
    let specJson: unknown = undefined;
    if (specJsonText.trim()) {
      try {
        specJson = JSON.parse(specJsonText);
      } catch {
        setFormError("specJson is not valid JSON.");
        return;
      }
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim() || slugify(form.title),
        description: form.description,
        coverGradient: form.coverGradient,
        tags: form.tags,
        locale: form.locale,
        featured: form.featured,
        ...(specJson !== undefined ? { specJson } : {}),
      };
      const res = await fetch("/api/admin/showcase", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { id: editing.id, ...payload } : payload),
      });
      if (res.ok) {
        close();
        await load();
      } else {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setFormError(data?.error ?? "Save failed.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirmId) return;
    await fetch(`/api/admin/showcase?id=${confirmId}`, { method: "DELETE" });
    setConfirmId(null);
    await load();
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> New entry
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface/60">
        {items === null ? (
          loadError ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-red-300">Could not load showcase entries. Please try again.</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => void load()}>
                Retry
              </Button>
            </div>
          ) : (
            <p className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </p>
          )
        ) : (
          <ul className="divide-y divide-line/60">
            {items.map((it) => (
              <li key={it.id} className="flex items-center gap-4 px-5 py-4">
                <div className="h-12 w-20 shrink-0 rounded-lg border border-line" style={{ background: it.coverGradient }} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-white">{it.title}</p>
                    {it.featured ? <Badge tone="PLANNING">Featured</Badge> : null}
                    <span className="text-xs text-slate-500">/{it.slug} · {it.locale}</span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-400">{it.description}</p>
                  <p className="mt-1 text-xs text-slate-500">{it.tags}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" variant="outline" onClick={() => openEdit(it)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => setConfirmId(it.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
            {items.length === 0 ? (
              <li className="px-5 py-10 text-center text-sm text-slate-500">No showcase entries yet.</li>
            ) : null}
          </ul>
        )}
      </div>

      {/* Create / edit dialog */}
      {creating ? (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 px-4 py-8" role="dialog" aria-modal="true" aria-label={editing ? "Edit showcase entry" : "Create showcase entry"}>
          <form onSubmit={save} className="w-full max-w-lg rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 className="text-base font-semibold text-white">
                {editing ? "Edit entry" : "New showcase entry"}
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="scTitle">Title</Label>
                  <Input id="scTitle" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
                </div>
                <div>
                  <Label htmlFor="scSlug">Slug (auto from title if empty)</Label>
                  <Input id="scSlug" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} placeholder="my-site" />
                </div>
              </div>
              <div>
                <Label htmlFor="scDesc">Description</Label>
                <Input id="scDesc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="scGrad">Cover gradient (CSS)</Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="scGrad"
                    value={form.coverGradient}
                    onChange={(e) => setForm((f) => ({ ...f, coverGradient: e.target.value }))}
                  />
                  <div className="h-11 w-16 shrink-0 rounded-lg border border-line" style={{ background: form.coverGradient }} aria-hidden="true" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="scTags">Tags (comma separated)</Label>
                  <Input id="scTags" value={form.tags} onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))} placeholder="SaaS,Landing" />
                </div>
                <div>
                  <Label htmlFor="scLocale">Locale</Label>
                  <select
                    id="scLocale"
                    value={form.locale}
                    onChange={(e) => setForm((f) => ({ ...f, locale: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-line bg-white/[0.03] px-3 text-sm text-slate-100 focus:outline-none"
                  >
                    <option value="en">en</option>
                    <option value="fa">fa</option>
                  </select>
                </div>
              </div>
              <label className="flex cursor-pointer items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.featured}
                  onClick={() => setForm((f) => ({ ...f, featured: !f.featured }))}
                  className={cn(
                    "relative h-6 w-11 rounded-full transition-colors",
                    form.featured ? "bg-emerald-500/70" : "bg-white/10"
                  )}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                      form.featured ? "start-[22px]" : "start-0.5"
                    }`}
                  />
                </button>
                <span className="text-sm text-slate-300">Featured</span>
              </label>
              <div>
                <Label htmlFor="scSpec">
                  SiteSpec JSON — optional; empty = generated from the title
                </Label>
                <textarea
                  id="scSpec"
                  value={specJsonText}
                  onChange={(e) => setSpecJsonText(e.target.value)}
                  rows={8}
                  spellCheck={false}
                  className="scroll-slim mt-2 w-full rounded-xl border border-line bg-white/[0.03] p-3 font-mono text-xs text-slate-200 focus:outline-none"
                  placeholder='{ "version": 1, "brand": { ... } }'
                />
                {formError ? <p className="mt-2 text-xs text-red-300">{formError}</p> : null}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Delete confirm */}
      {confirmId ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4" role="dialog" aria-modal="true" aria-label="Confirm deletion">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <h2 className="text-base font-semibold text-white">Delete this entry?</h2>
            <p className="mt-2 text-sm text-slate-400">This cannot be undone.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmId(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={remove}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
