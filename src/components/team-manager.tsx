"use client";

// Team & access manager (workspace redesign): owner-facing UI for per-site
// collaboration — invite by email, EDITOR/MANAGER roles, remove. The list
// lives entirely in the API response so every mutation returns fresh state.

import { useState } from "react";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { makeT, makeTf } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils";

export type TeamMemberUI = {
  id: string;
  userId: string;
  role: string;
  status: string;
  createdAt: string | Date;
  name: string;
  email: string;
  suspended: boolean;
};

export function TeamManager({
  siteId,
  locale,
  initialMembers,
}: {
  siteId: string;
  locale: string;
  initialMembers: TeamMemberUI[];
}) {
  const t = makeT(locale);
  const tf = makeTf(locale);
  const { toast } = useToast();
  const [members, setMembers] = useState<TeamMemberUI[]>(initialMembers);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"EDITOR" | "MANAGER">("EDITOR");
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  function apply(members: TeamMemberUI[]) {
    setMembers(members);
    setConfirmId(null);
  }

  async function invite() {
    if (!email.trim() || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/team`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), role }),
      });
      const data = (await res.json().catch(() => ({}))) as { members?: TeamMemberUI[]; code?: string; error?: string };
      if (res.ok && data.members) {
        apply(data.members);
        setEmail("");
        toast({ title: t("common.success"), description: t("team.invited"), variant: "success" });
      } else if (data.code === "TEAM_USER_NOT_FOUND") {
        toast({ title: t("common.error"), description: t("team.errNotFound"), variant: "error" });
      } else if (data.code === "TEAM_ALREADY_MEMBER" || data.code === "TEAM_IS_OWNER") {
        toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
      } else {
        toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
      }
    } finally {
      setBusy(false);
    }
  }

  async function changeRole(userId: string, nextRole: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/team`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role: nextRole }),
      });
      const data = (await res.json().catch(() => ({}))) as { members?: TeamMemberUI[]; error?: string };
      if (res.ok && data.members) apply(data.members);
      else toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function remove(userId: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/team?userId=${encodeURIComponent(userId)}`, { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { members?: TeamMemberUI[]; error?: string };
      if (res.ok && data.members) {
        apply(data.members);
        toast({ title: t("common.success"), description: t("team.removed"), variant: "success" });
      } else {
        toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Invite */}
      <div className="rounded-2xl border border-line bg-surface/60 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <UserPlus className="h-4 w-4 text-indigo-300" />
          {t("team.inviteTitle")}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{t("team.inviteDesc")}</p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1 space-y-1.5">
            <Label htmlFor="team-email" className="text-xs text-slate-400">{t("team.inviteEmail")}</Label>
            <Input
              id="team-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="team-role" className="text-xs text-slate-400">{t("team.role")}</Label>
            <select
              id="team-role"
              value={role}
              onChange={(e) => setRole(e.target.value === "MANAGER" ? "MANAGER" : "EDITOR")}
              className="h-10 rounded-xl border border-line bg-white/[0.03] px-3 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
            >
              <option value="EDITOR" className="bg-slate-900">{t("team.roleEditor")}</option>
              <option value="MANAGER" className="bg-slate-900">{t("team.roleManager")}</option>
            </select>
          </div>
          <Button onClick={invite} disabled={busy || !email.includes("@")}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            {t("team.invite")}
          </Button>
        </div>
        <div className="mt-4 grid gap-3 text-xs text-slate-400 sm:grid-cols-2">
          <p className="rounded-xl border border-line bg-white/[0.02] p-3 leading-relaxed"><span className="font-semibold text-slate-200">{t("team.roleEditor")}</span> — {t("team.roleEditorDesc")}</p>
          <p className="rounded-xl border border-line bg-white/[0.02] p-3 leading-relaxed"><span className="font-semibold text-slate-200">{t("team.roleManager")}</span> — {t("team.roleManagerDesc")}</p>
        </div>
      </div>

      {/* Members */}
      <div className="rounded-2xl border border-line bg-surface/60">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-sm font-semibold text-white">{t("team.members")}</h2>
        </div>
        {members.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">{t("team.empty")}</p>
        ) : (
          <ul className="divide-y divide-line/60">
            {members.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-sm font-medium text-white">
                    {m.name}
                    {m.suspended ? <Badge tone="FAILED">{t("team.suspended")}</Badge> : null}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500" dir="ltr">{m.email} · {formatDate(new Date(m.createdAt), locale)}</p>
                </div>
                <select
                  value={m.role}
                  onChange={(e) => void changeRole(m.userId, e.target.value)}
                  disabled={busy}
                  aria-label={t("team.role")}
                  className="h-9 rounded-xl border border-line bg-white/[0.03] px-2 text-xs text-slate-100 outline-none focus:border-indigo-400/60"
                >
                  <option value="EDITOR" className="bg-slate-900">{t("team.roleEditor")}</option>
                  <option value="MANAGER" className="bg-slate-900">{t("team.roleManager")}</option>
                </select>
                {confirmId === m.userId ? (
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="danger" disabled={busy} onClick={() => void remove(m.userId)}>
                      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      {t("common.delete")}
                    </Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirmId(null)}>
                      {t("common.cancel")}
                    </Button>
                  </div>
                ) : (
                  <Button size="sm" variant="danger" disabled={busy} onClick={() => setConfirmId(m.userId)} title={t("team.remove")}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className={cn("text-xs leading-relaxed text-slate-500")}>{t("team.ownerNote")}</p>
    </div>
  );
}
