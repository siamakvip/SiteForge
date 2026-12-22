"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Loader2, Search, ShieldOff, ShieldCheck, Star, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  suspended: boolean;
  createdAt: string;
  _count: { sites: number };
};

type UserDetail = {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    suspended: boolean;
    locale: string;
    createdAt: string;
    sites: { id: string; name: string; status: string; published: boolean; createdAt: string }[];
  };
  usage: { tokens: number; calls: number };
};

export function AdminUsersPanel({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<AdminUserRow[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(false);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const res = await fetch("/api/admin/users");
      const data = (await res.json().catch(() => null)) as { users: AdminUserRow[] } | null;
      if (res.ok && data?.users) {
        setUsers(data.users);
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

  async function action(userId: string, act: string) {
    setBusyId(userId);
    try {
      await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: act }),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function openDetail(userId: string) {
    setDetailLoading(true);
    setDetailError(false);
    try {
      const res = await fetch(`/api/admin/users?id=${userId}`);
      const data = (await res.json().catch(() => null)) as UserDetail | null;
      if (res.ok && data?.user) {
        setDetail(data);
      } else {
        setDetailError(true);
      }
    } catch {
      setDetailError(true);
    } finally {
      setDetailLoading(false);
    }
  }

  const filtered = (users ?? []).filter(
    (u) =>
      !q ||
      u.name.toLowerCase().includes(q.toLowerCase()) ||
      u.email.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search users…"
          className="ps-9"
          aria-label="Search users"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface/60">
        {users === null ? (
          loadError ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-red-300">Could not load users. Please try again.</p>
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
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5 text-start font-medium">Name</th>
                  <th className="px-5 py-3.5 text-start font-medium">Email</th>
                  <th className="px-5 py-3.5 text-start font-medium">Role</th>
                  <th className="px-5 py-3.5 text-start font-medium">Sites</th>
                  <th className="px-5 py-3.5 text-start font-medium">Joined</th>
                  <th className="px-5 py-3.5 text-end font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} className="border-b border-line/60 transition-colors last:border-0 hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => openDetail(u.id)}
                        className="inline-flex items-center gap-2 font-medium text-white hover:text-indigo-300"
                        title="View details"
                      >
                        <Eye className="h-3.5 w-3.5 text-slate-500" />
                        {u.name}
                        {u.suspended ? <Badge tone="FAILED">Suspended</Badge> : null}
                        {u.id === currentUserId ? (
                          <Badge
                            tone="READY"
                            className="ms-1 shrink-0 border-emerald-400/25 bg-emerald-500/10 text-emerald-300"
                          >
                            This is you
                          </Badge>
                        ) : null}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{u.email}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={u.role}>{u.role}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">{u._count.sites}</td>
                    <td className="px-5 py-3.5 text-slate-400">{formatDate(new Date(u.createdAt), "en")}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {u.id === currentUserId ? (
                          <span className="text-xs text-slate-500">
                            Self-actions are blocked server-side
                          </span>
                        ) : busyId === u.id ? (
                          <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant={u.suspended ? "subtle" : "outline"}
                              onClick={() => action(u.id, u.suspended ? "unsuspend" : "suspend")}
                            >
                              {u.suspended ? (
                                <>
                                  <ShieldCheck className="h-3.5 w-3.5" /> Unsuspend
                                </>
                              ) : (
                                <>
                                  <ShieldOff className="h-3.5 w-3.5" /> Suspend
                                </>
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => action(u.id, u.role === "ADMIN" ? "demote" : "promote")}
                              title={u.role === "ADMIN" ? "Demote to USER" : "Promote to ADMIN"}
                            >
                              <Star className="h-3.5 w-3.5" />
                              {u.role === "ADMIN" ? "Demote" : "Promote"}
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                      No users match “{q}”.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail side panel */}
      {detail ? (
        <>
          <div className="fixed inset-0 z-40 bg-black/50" onClick={() => setDetail(null)} />
          <aside
            role="dialog"
            aria-label="User details"
            className="fixed inset-y-0 end-0 z-50 flex w-full max-w-md flex-col overflow-y-auto border-s border-line bg-surface p-6 scroll-slim"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">{detail.user.name}</h2>
                <p className="mt-0.5 text-sm text-slate-400">{detail.user.email}</p>
                <div className="mt-2 flex gap-2">
                  <Badge tone={detail.user.role}>{detail.user.role}</Badge>
                  {detail.user.suspended ? <Badge tone="FAILED">Suspended</Badge> : null}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-line bg-white/[0.03] p-4">
                <p className="text-xs text-slate-400">Total AI tokens</p>
                <p className="mt-1.5 text-xl font-bold text-white">{detail.usage.tokens.toLocaleString("en-US")}</p>
              </div>
              <div className="rounded-xl border border-line bg-white/[0.03] p-4">
                <p className="text-xs text-slate-400">AI calls</p>
                <p className="mt-1.5 text-xl font-bold text-white">{detail.usage.calls.toLocaleString("en-US")}</p>
              </div>
            </div>

            <h3 className="mt-6 text-sm font-semibold text-white">Sites ({detail.user.sites.length})</h3>
            <ul className="mt-3 space-y-2">
              {detail.user.sites.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white/[0.02] px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{s.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {s.published ? "Published" : "Unpublished"} · {formatDate(new Date(s.createdAt), "en")}
                    </p>
                  </div>
                  <Badge tone={s.status}>{s.status}</Badge>
                </li>
              ))}
              {detail.user.sites.length === 0 ? (
                <li className="rounded-xl border border-line px-4 py-6 text-center text-xs text-slate-500">
                  No sites yet.
                </li>
              ) : null}
            </ul>
          </aside>
        </>
      ) : null}
      {detailLoading ? (
        <div className="fixed bottom-6 end-6 z-[60]">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        </div>
      ) : detailError && !detail ? (
        <div className="fixed bottom-6 end-6 z-[60] rounded-xl border border-red-500/25 bg-surface px-4 py-3 text-xs text-red-300 shadow-xl">
          Could not load user details. Please try again.
        </div>
      ) : null}
    </div>
  );
}
