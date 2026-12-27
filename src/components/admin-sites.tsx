"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

type AdminSiteRow = {
  id: string;
  name: string;
  status: string;
  published: boolean;
  deletedAt: string | null;
  createdAt: string;
  ownerId: string;
  slug: string;
  ownerEmail: string;
};

export function AdminSitesPanel() {
  const [sites, setSites] = useState<AdminSiteRow[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [showDeleted, setShowDeleted] = useState(true);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const res = await fetch("/api/admin/sites");
      const data = (await res.json().catch(() => null)) as { sites: AdminSiteRow[] } | null;
      if (res.ok && data?.sites) {
        setSites(data.sites);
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

  async function togglePublished(site: AdminSiteRow) {
    await fetch("/api/admin/sites", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ siteId: site.id, published: !site.published }),
    });
    await load();
  }

  async function remove() {
    if (!confirmId) return;
    setDeleting(true);
    try {
      await fetch(`/api/admin/sites?siteId=${confirmId}`, { method: "DELETE" });
      setConfirmId(null);
      await load();
    } finally {
      setDeleting(false);
    }
  }

  // Management essentials: undo a soft delete — the site returns to READY
  // (or DRAFT if it never finished planning), still unpublished.
  async function restore(siteId: string) {
    setRestoringId(siteId);
    try {
      await fetch("/api/admin/sites", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, action: "restore" }),
      });
      await load();
    } finally {
      setRestoringId(null);
    }
  }

  const visible = (sites ?? []).filter((s) => showDeleted || s.status !== "DELETED");

  return (
    <>
      <div className="flex items-center justify-between pb-4">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={showDeleted}
            onChange={(e) => setShowDeleted(e.target.checked)}
            className="h-4 w-4 rounded border-line bg-white/5 accent-indigo-500"
          />
          Show deleted sites ({(sites ?? []).filter((s) => s.status === "DELETED").length})
        </label>
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-surface/60">
        {sites === null ? (
          loadError ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-red-300">Could not load sites. Please try again.</p>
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
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5 text-start font-medium">Name</th>
                  <th className="px-5 py-3.5 text-start font-medium">Owner</th>
                  <th className="px-5 py-3.5 text-start font-medium">Status</th>
                  <th className="px-5 py-3.5 text-start font-medium">Published</th>
                  <th className="px-5 py-3.5 text-start font-medium">Created</th>
                  <th className="px-5 py-3.5 text-end font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((s) => (
                  <tr key={s.id} className="border-b border-line/60 transition-colors last:border-0 hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium text-white">
                      {s.name}
                      {s.status === "DELETED" && s.deletedAt ? (
                        <span className="ms-2 text-xs font-normal text-slate-500">
                          deleted {formatDate(new Date(s.deletedAt), "en")}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{s.ownerEmail}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={s.status}>{s.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={s.published}
                        aria-label={`Toggle published for ${s.name}`}
                        onClick={() => togglePublished(s)}
                        className={`relative h-6 w-11 rounded-full transition-colors ${
                          s.published ? "bg-emerald-500/70" : "bg-white/10"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                            s.published ? "start-[22px]" : "start-0.5"
                          }`}
                        />
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{formatDate(new Date(s.createdAt), "en")}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {s.status === "READY" ? (
                          <a
                            href={`/preview/${s.ownerId}/${s.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-3 text-xs text-slate-200 hover:bg-white/[0.06]"
                          >
                            View
                          </a>
                        ) : null}
                        {s.status === "DELETED" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => restore(s.id)}
                            disabled={restoringId === s.id}
                          >
                            {restoringId === s.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : null}
                            Restore
                          </Button>
                        ) : (
                          <>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={s.published}
                              aria-label={`Toggle published for ${s.name}`}
                              onClick={() => togglePublished(s)}
                              className={`relative h-6 w-11 rounded-full transition-colors ${
                                s.published ? "bg-emerald-500/70" : "bg-white/10"
                              }`}
                            >
                              <span
                                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                                  s.published ? "start-[22px]" : "start-0.5"
                                }`}
                              />
                            </button>
                            <Button size="sm" variant="danger" onClick={() => setConfirmId(s.id)}>
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {visible.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                      No sites yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirm delete */}
      {confirmId ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4" role="dialog" aria-modal="true" aria-label="Confirm deletion">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 className="text-base font-semibold text-white">Delete this site?</h2>
              <button
                type="button"
                onClick={() => setConfirmId(null)}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-400">
              The site is soft-deleted: it disappears from its owner's dashboard, stops counting
              toward their plan limit, and its data is kept. You can restore it from this panel at
              any time.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmId(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={remove} disabled={deleting}>
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Delete
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
