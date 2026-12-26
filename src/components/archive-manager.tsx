"use client";

// Advanced media archive (roadmap V7) — zero-token dashboard island:
// grid + search + kind/tag filters + stats, per-asset detail with alt/tags
// editing and a usage-tracked, gated delete. Metadata edits never touch the
// spec (no ledger version, no PENDING-plan lock) — see media/service.ts.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Search, Tag, Trash2, Upload, X } from "lucide-react";
import { makeT } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";

type ArchiveItem = {
  id: string;
  url: string;
  alt: string;
  kind: string;
  mime: string;
  size: number;
  slotType: string;
  pageSlug: string;
  provider: string;
  tags: string[];
  width: number;
  height: number;
  createdAt: string;
};

type Stats = { ready: number; failed: number; generated: number; uploaded: number; bytes: number };

type Usage = {
  asset: ArchiveItem;
  specPaths: string[];
  blueprintPaths: string[];
  bundleHit: boolean;
  used: boolean;
};

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function providerKey(provider: string): "archive" | "upload" | "generated" {
  if (provider.includes("archive")) return "archive";
  if (provider.includes("user-upload")) return "upload";
  return "generated";
}

/** Localized provider badge label — typed keys, no dynamic t() casts. */
function providerLabel(provider: string, t: ReturnType<typeof makeT>): string {
  const k = providerKey(provider);
  return k === "archive" ? t("med.provider.archive") : k === "upload" ? t("med.provider.upload") : t("med.provider.generated");
}

export function ArchiveManager({ siteId, locale }: { siteId: string; locale: string }) {
  const t = makeT(locale);
  const { toast } = useToast();

  const [items, setItems] = useState<ArchiveItem[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | "GENERATED" | "UPLOADED">("all");
  const [tag, setTag] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [detail, setDetail] = useState<Usage | null>(null);
  const [altDraft, setAltDraft] = useState("");
  const [tagDraft, setTagDraft] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [busyDel, setBusyDel] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ query });
      if (kind !== "all") params.set("kind", kind);
      if (tag) params.set("tag", tag);
      const res = await fetch(`/api/sites/${siteId}/media?${params.toString()}`);
      const data = (await res.json().catch(() => ({}))) as { items?: ArchiveItem[]; stats?: Stats };
      setItems(data.items ?? []);
      if (data.stats) setStats(data.stats);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [siteId, query, kind, tag]);

  // Debounced reload on filter changes (search typing stays snappy).
  useEffect(() => {
    const id = setTimeout(load, query ? 350 : 0);
    return () => clearTimeout(id);
  }, [load, query]);

  // Top tags across the CURRENT list — the filter chips the user can click.
  const topTags = useMemo(() => {
    const freq = new Map<string, number>();
    for (const item of items ?? []) {
      for (const tg of item.tags) freq.set(tg, (freq.get(tg) ?? 0) + 1);
    }
    return [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([tg]) => tg);
  }, [items]);

  async function openDetail(assetId: string) {
    setConfirmDel(false);
    try {
      const res = await fetch(`/api/sites/${siteId}/media/${assetId}`);
      const data = (await res.json().catch(() => ({}))) as Usage & { error?: string };
      if (!res.ok || !data.asset) {
        toast({ title: t("common.error"), description: t("med.err"), variant: "error" });
        return;
      }
      setDetail(data);
      setAltDraft(data.asset.alt);
      setTagDraft([...data.asset.tags]);
    } catch {
      toast({ title: t("common.error"), description: t("med.err"), variant: "error" });
    }
  }

  async function saveMeta() {
    if (!detail || saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/media/${detail.asset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alt: altDraft, tags: tagDraft }),
      });
      if (res.ok) {
        toast({ title: t("common.success"), description: t("med.saved"), variant: "success" });
        setDetail(null);
        load();
      } else {
        toast({ title: t("common.error"), description: t("med.err"), variant: "error" });
      }
    } finally {
      setSaving(false);
    }
  }

  async function removeAsset() {
    if (!detail || busyDel) return;
    setBusyDel(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/media/${detail.asset.id}`, { method: "DELETE" });
      if (res.ok) {
        toast({ title: t("common.success"), description: t("med.deleted.toast"), variant: "success" });
        setDetail(null);
        load();
      } else {
        const data = (await res.json().catch(() => ({}))) as { code?: string };
        toast({
          title: t("common.error"),
          description: data.code === "MEDIA_IN_USE" ? t("med.deleteBlocked") : t("med.err"),
          variant: "error",
        });
        setConfirmDel(false);
      }
    } finally {
      setBusyDel(false);
    }
  }

  async function upload(file: File) {
    if (uploading) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const res = await fetch(`/api/sites/${siteId}/media`, { method: "POST", body: form });
      if (res.ok) {
        toast({ title: t("common.success"), description: t("med.uploaded.toast"), variant: "success" });
        load();
      } else {
        toast({ title: t("common.error"), description: t("med.err"), variant: "error" });
      }
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const kindBtn = (value: "all" | "GENERATED" | "UPLOADED", label: string) => (
    <button
      key={value}
      type="button"
      onClick={() => setKind(value)}
      className={`h-9 rounded-lg px-3 text-xs font-medium transition ${
        kind === value ? "bg-indigo-500/25 text-indigo-100" : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-200"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-5">
      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: t("med.stats.assets"), value: stats ? String(stats.ready) : "…" },
          { label: t("med.stats.storage"), value: stats ? formatBytes(stats.bytes) : "…" },
          { label: t("med.stats.generated"), value: stats ? String(stats.generated) : "…" },
          { label: t("med.stats.uploaded"), value: stats ? String(stats.uploaded) : "…" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-white/[0.02] p-3">
            <p className="text-xs text-slate-500">{s.label}</p>
            <p className="mt-0.5 text-lg font-bold text-white">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar: search + kind filter + upload */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("med.search")}
            className="h-10 bg-white/[0.03] pl-9"
          />
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-line bg-white/[0.02] p-1">
          {kindBtn("all", t("med.kind.all"))}
          {kindBtn("GENERATED", t("med.kind.generated"))}
          {kindBtn("UPLOADED", t("med.kind.uploaded"))}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
          }}
        />
        <Button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {uploading ? t("med.uploading") : t("med.upload")}
        </Button>
      </div>

      {/* Tag filter chips */}
      {topTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Tag className="h-3 w-3" />
            {t("med.tags.filter")}:
          </span>
          {topTags.map((tg) => (
            <button
              key={tg}
              type="button"
              onClick={() => setTag(tag === tg ? null : tg)}
              className={`rounded-full px-2.5 py-1 text-xs transition ${
                tag === tg
                  ? "bg-indigo-500/30 text-indigo-100"
                  : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.09]"
              }`}
            >
              #{tg}
            </button>
          ))}
          {tag && (
            <button type="button" onClick={() => setTag(null)} className="text-xs text-slate-500 hover:text-slate-300">
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {/* Grid */}
      {items === null ? (
        <div className="grid place-items-center py-12 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-line bg-white/[0.02] py-12 text-center">
          <p className="text-sm font-medium text-slate-300">{query || tag || kind !== "all" ? t("med.noResults") : t("med.empty")}</p>
          <p className="mt-1 text-xs text-slate-500">{query || tag || kind !== "all" ? "" : t("med.emptyHint")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => openDetail(m.id)}
              className="group overflow-hidden rounded-xl border border-line bg-white/[0.02] text-left transition hover:border-indigo-400/60"
              title={m.alt}
            >
              <div className="aspect-video w-full overflow-hidden bg-black/30">
                <img src={m.url} alt={m.alt} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-[1.03]" />
              </div>
              <div className="space-y-1 p-2.5">
                <p className="truncate text-xs font-medium text-slate-200">{m.alt || "—"}</p>
                <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="rounded bg-white/[0.06] px-1.5 py-0.5">{providerLabel(m.provider, t)}</span>
                  <span>{m.width > 0 ? `${m.width}×${m.height}` : formatBytes(m.size)}</span>
                  <span>·</span>
                  <span>{formatDate(new Date(m.createdAt), locale)}</span>
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Detail drawer */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setDetail(null)}>
          <div
            className="max-h-[85vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-line bg-surface p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">{t("med.detail.title")}</h3>
              <button onClick={() => setDetail(null)} className="rounded p-1 text-slate-400 hover:bg-white/[0.06]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-line bg-black/30">
              <img src={detail.asset.url} alt={detail.asset.alt} className="max-h-64 w-full object-contain" />
            </div>
            <p className="text-xs text-slate-500">
              {detail.asset.width > 0 ? `${detail.asset.width}×${detail.asset.height} · ` : ""}
              {formatBytes(detail.asset.size)} · {detail.asset.mime} ·{" "}
              {providerLabel(detail.asset.provider, t)} · {formatDate(new Date(detail.asset.createdAt), locale)}
            </p>

            {/* Usage tracking */}
            <div className="rounded-xl border border-line bg-white/[0.02] p-3">
              <p className="text-xs font-medium text-slate-300">{t("med.usedIn")}</p>
              {detail.used ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {detail.specPaths.length > 0 && (
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-200">
                      {t("med.usage.spec")} · {detail.specPaths.length}
                    </span>
                  )}
                  {detail.blueprintPaths.length > 0 && (
                    <span className="rounded-full bg-sky-500/15 px-2.5 py-1 text-xs text-sky-200">
                      {t("med.usage.blueprint")} · {detail.blueprintPaths.length}
                    </span>
                  )}
                  {detail.bundleHit && (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs text-amber-200">
                      {t("med.usage.bundle")}
                    </span>
                  )}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500">{t("med.unused")}</p>
              )}
            </div>

            {/* Alt text */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">{t("med.alt")}</label>
              <Input value={altDraft} onChange={(e) => setAltDraft(e.target.value)} placeholder={t("med.altPlaceholder")} className="bg-white/[0.03]" />
            </div>

            {/* Tags editor */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">{t("med.tags")}</label>
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-white/[0.02] p-2">
                {tagDraft.map((tg) => (
                  <span key={tg} className="flex items-center gap-1 rounded-full bg-white/[0.07] px-2 py-0.5 text-xs text-slate-200">
                    #{tg}
                    <button type="button" onClick={() => setTagDraft(tagDraft.filter((x) => x !== tg))} className="text-slate-500 hover:text-slate-200">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && tagInput.trim()) {
                      e.preventDefault();
                      setTagDraft([...tagDraft, tagInput.trim()]);
                      setTagInput("");
                    }
                  }}
                  placeholder={t("med.tagsPlaceholder")}
                  className="min-w-[120px] flex-1 bg-transparent text-xs text-slate-200 outline-none"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between gap-2 pt-1">
              {detail.used ? (
                <span className="text-xs text-slate-500">{t("med.deleteBlocked")}</span>
              ) : confirmDel ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-300">{t("med.confirmDelete")}</span>
                  <Button type="button" size="sm" variant="danger" onClick={removeAsset} disabled={busyDel}>
                    {busyDel ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  </Button>
                </div>
              ) : (
                <Button type="button" size="sm" variant="danger" onClick={() => setConfirmDel(true)}>
                  <Trash2 className="h-4 w-4" />
                  {t("med.delete")}
                </Button>
              )}
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" onClick={saveMeta} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {saving ? t("med.saving") : t("med.save")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
