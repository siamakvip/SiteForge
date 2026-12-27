"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Loader2, RefreshCcw, Save, Search, ShieldOff, ShieldCheck, Star, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  suspended: boolean;
  createdAt: string;
  _count: { sites: number };
};

export type UserLimits = {
  sitesLimit: number;
  tokenQuota: number;
  planName: string;
  sitesLimitSource: "plan" | "override";
  tokenQuotaSource: "plan" | "override";
  activeSites: number;
};

export type UserDetail = {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    suspended: boolean;
    locale: string;
    createdAt: string;
    sitesLimitOverride: number | null;
    tokenQuotaOverride: number | null;
    supportQuotaOverride: number | null;
    supportTokenQuotaOverride: number | null;
    sites: { id: string; name: string; status: string; published: boolean; createdAt: string }[];
  };
  usage: { tokens: number; calls: number; monthTokens?: number; overdraftTokens?: number; overdraftCalls?: number };
  limits: UserLimits;
  supportLimits?: {
    messagesQuota: number | null;
    tokensQuota: number;
    messagesSource: "plan" | "override" | "default";
  };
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
              <div className="rounded-xl border border-line bg-white/[0.03] p-4">
                <p className="text-xs text-slate-400">This month (real)</p>
                <p className="mt-1.5 text-xl font-bold text-white">{(detail.usage.monthTokens ?? 0).toLocaleString("en-US")}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  quota: {detail.limits.tokenQuota.toLocaleString("en-US")}
                </p>
              </div>
              <div className="rounded-xl border border-sky-400/25 bg-sky-500/[0.05] p-4">
                <p className="text-xs text-sky-300">Over-quota tokens (grace)</p>
                <p className="mt-1.5 text-xl font-bold text-white">{(detail.usage.overdraftTokens ?? 0).toLocaleString("en-US")}</p>
                <p className="mt-1 text-[11px] text-sky-300/80">
                  {(detail.usage.overdraftCalls ?? 0)} call(s) ran past the quota —
                  size tokenQuotaOverride from this number.
                </p>
              </div>
            </div>

            <h3 className="mt-6 text-sm font-semibold text-white">Sites ({detail.limits.activeSites} active)</h3>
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

            {/* Management essentials: per-user limits (free sites + AI credit). */}
            <UserLimitsEditor
              detail={detail}
              onSaved={(d) => setDetail(d)}
            />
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

/**
 * Per-user limits editor (management essentials): the admin can override the
 * number of free sites and the monthly AI token (credit) allowance for THIS
 * user. Empty field = no override (follow the plan). Saved via
 * PATCH /api/admin/users { action: "setLimits", sitesLimit, tokenQuota } —
 * the server is the source of truth and re-derives the effective values.
 */
function UserLimitsEditor({ detail, onSaved }: { detail: UserDetail; onSaved: (d: UserDetail) => void }) {
  const l = detail.limits;
  const sl = detail.supportLimits;
  const [sites, setSites] = useState(detail.user.sitesLimitOverride?.toString() ?? "");
  const [quota, setQuota] = useState(detail.user.tokenQuotaOverride?.toString() ?? "");
  const [supportQuota, setSupportQuota] = useState(detail.user.supportQuotaOverride?.toString() ?? "");
  const [supportTokens, setSupportTokens] = useState(detail.user.supportTokenQuotaOverride?.toString() ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  // Re-sync the inputs whenever another user's detail is opened.
  useEffect(() => {
    setSites(detail.user.sitesLimitOverride?.toString() ?? "");
    setQuota(detail.user.tokenQuotaOverride?.toString() ?? "");
    setSupportQuota(detail.user.supportQuotaOverride?.toString() ?? "");
    setSupportTokens(detail.user.supportTokenQuotaOverride?.toString() ?? "");
    setMsg(null);
  }, [
    detail.user.id,
    detail.user.sitesLimitOverride,
    detail.user.tokenQuotaOverride,
    detail.user.supportQuotaOverride,
    detail.user.supportTokenQuotaOverride,
  ]);

  async function save(clear: boolean) {
    setBusy(true);
    setMsg(null);
    try {
      const body: Record<string, unknown> = { userId: detail.user.id, action: "setLimits" };
      if (clear) {
        body.sitesLimit = null;
        body.tokenQuota = null;
        body.supportQuota = null;
        body.supportTokenQuota = null;
      } else {
        const parsedSites = sites.trim() === "" ? null : Number(sites);
        const parsedQuota = quota.trim() === "" ? null : Number(quota);
        const parsedSupport = supportQuota.trim() === "" ? null : Number(supportQuota);
        const parsedSupportTokens = supportTokens.trim() === "" ? null : Number(supportTokens);
        if ((parsedSites !== null && (!Number.isInteger(parsedSites) || parsedSites < 0)) ||
            (parsedQuota !== null && (!Number.isInteger(parsedQuota) || parsedQuota < 0)) ||
            (parsedSupport !== null && (!Number.isInteger(parsedSupport) || parsedSupport < 0)) ||
            (parsedSupportTokens !== null && (!Number.isInteger(parsedSupportTokens) || parsedSupportTokens < 0))) {
          setMsg({ tone: "err", text: "Values must be whole numbers ≥ 0 (or empty)." });
          setBusy(false);
          return;
        }
        body.sitesLimit = parsedSites;
        body.tokenQuota = parsedQuota;
        body.supportQuota = parsedSupport;
        body.supportTokenQuota = parsedSupportTokens;
      }
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        setMsg({ tone: "err", text: data?.message ?? "Save failed. Please try again." });
        setBusy(false);
        return;
      }
      const fresh = await fetch(`/api/admin/users?id=${detail.user.id}`);
      const data = (await fresh.json().catch(() => null)) as UserDetail | null;
      if (fresh.ok && data?.user) {
        onSaved(data);
        setMsg({ tone: "ok", text: "Saved." });
      } else {
        setMsg({ tone: "ok", text: "Saved — reopen the panel to see fresh values." });
      }
    } catch {
      setMsg({ tone: "err", text: "Save failed. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 rounded-xl border border-line bg-white/[0.03] p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white">Limits &amp; credits</h3>
        <span className="text-[11px] text-slate-500">plan: {l.planName}</span>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        Empty = follow the plan. A value here wins for this user only.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[11px] font-medium text-slate-400">
            Free sites{" "}
            <span className={l.sitesLimitSource === "override" ? "text-amber-300" : "text-slate-500"}>
              (eff. {l.sitesLimit}{l.sitesLimitSource === "override" ? " · override" : ""})
            </span>
          </span>
          <Input
            type="number"
            min={0}
            step={1}
            value={sites}
            onChange={(e) => setSites(e.target.value)}
            placeholder={`${l.sitesLimit} (plan)`}
            className="mt-1.5"
            aria-label="Sites limit override"
          />
        </label>
        <label className="block">
          <span className="text-[11px] font-medium text-slate-400">
            AI tokens / month{" "}
            <span className={l.tokenQuotaSource === "override" ? "text-amber-300" : "text-slate-500"}>
              (eff. {l.tokenQuota.toLocaleString("en-US")}{l.tokenQuotaSource === "override" ? " · override" : ""})
            </span>
          </span>
          <Input
            type="number"
            min={0}
            step={1000}
            value={quota}
            onChange={(e) => setQuota(e.target.value)}
            placeholder={`${l.tokenQuota.toLocaleString("en-US")} (plan)`}
            className="mt-1.5"
            aria-label="Token quota override"
          />
        </label>
        <label className="block">
          <span className="text-[11px] font-medium text-slate-400">
            Support msgs / month{" "}
            {sl ? (
              <span className={sl.messagesSource === "override" ? "text-amber-300" : "text-slate-500"}>
                (eff. {sl.messagesQuota === null ? "disabled" : sl.messagesQuota}
                {sl.messagesSource === "override" ? " · override" : ""})
              </span>
            ) : null}
          </span>
          <Input
            type="number"
            min={0}
            step={1}
            value={supportQuota}
            onChange={(e) => setSupportQuota(e.target.value)}
            placeholder={sl?.messagesQuota === null ? "disabled (plan)" : sl ? `${sl.messagesQuota} (plan)` : "plan"}
            className="mt-1.5"
            aria-label="Support messages override"
          />
        </label>
        <label className="block">
          <span className="text-[11px] font-medium text-slate-400">Support tokens / month</span>
          <Input
            type="number"
            min={0}
            step={1000}
            value={supportTokens}
            onChange={(e) => setSupportTokens(e.target.value)}
            placeholder={sl ? `${sl.tokensQuota.toLocaleString("en-US")} (eff.)` : "default"}
            className="mt-1.5"
            aria-label="Support token quota override"
          />
        </label>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <Button
          size="sm"
          variant="subtle"
          onClick={() => save(true)}
          disabled={busy || (detail.user.sitesLimitOverride === null && detail.user.tokenQuotaOverride === null && detail.user.supportQuotaOverride === null && detail.user.supportTokenQuotaOverride === null)}
          title="Clear both overrides — back to plan values"
        >
          <RefreshCcw className="h-3.5 w-3.5" /> Use plan
        </Button>
        <Button size="sm" variant="outline" onClick={() => save(false)} disabled={busy}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Save limits
        </Button>
      </div>

      {msg ? (
        <p className={`mt-3 text-xs ${msg.tone === "ok" ? "text-emerald-300" : "text-red-300"}`} role="status">
          {msg.text}
        </p>
      ) : null}

      <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-slate-500">
        Active sites: {l.activeSites} of {l.sitesLimit}. Deleted sites don&apos;t count. The token
        allowance resets monthly; granting more here takes effect immediately.
      </p>
    </div>
  );
}
