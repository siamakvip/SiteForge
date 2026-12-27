"use client";

// Workspace panel (workspace redesign v2 — Stack-based Drill-down Sidebar
// Navigation): "My Sites" is a multi-level stack INSIDE the same sidebar —
// selecting a site pushes the panel to that site's tool level, and a Back
// button pops the stack. No dropdown, no new sidebar, no separate page jump.
//
//   level 1 (sites) → site rows (name · role · status)
//   level 2 (site)  → role-filtered tools for the picked site + Back
//
// Clicking a site NEVER auto-navigates the app (that navigation was the
// source of surprise 404s on non-READY / damaged sites) — the user picks a
// tool and THAT link navigates, so the panel and the page always agree.
//
// Role-aware tool set (collaboration):
//   EDITOR  → editor, content, media, widgets, shell, inbox, versions
//   MANAGER → + analytics, publish (+ preview link)
//   OWNER   → + team management
// Non-READY sites show a status entry (plan / planning / building) instead.

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  FileText,
  Folder,
  Frame,
  History,
  Images,
  Inbox,
  Layers,
  MousePointerClick,
  Plus,
  Puzzle,
  Rocket,
  Users,
} from "lucide-react";
import { makeT, statusKey } from "@/i18n/client";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type WorkspaceSiteUI = {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  status: string;
  role: "OWNER" | "MANAGER" | "EDITOR" | "ADMIN";
};

const ACTIVE_RE = /^\/dashboard\/sites\/([A-Za-z0-9_-]+)/;

function toolList(site: WorkspaceSiteUI, locale: string) {
  const t = makeT(locale);
  const id = site.id;
  const editor = `/editor/${site.ownerId}/${site.slug}`;
  const tools: { href: string; label: string; icon: typeof FileText }[] = [
    { href: editor, label: t("ve.editInEditor"), icon: MousePointerClick },
    { href: `/dashboard/sites/${id}/content`, label: t("cm.title"), icon: FileText },
    { href: `/dashboard/sites/${id}/editor`, label: t("sec.titleStructured"), icon: Layers },
    { href: `/dashboard/sites/${id}/archive`, label: t("med.title"), icon: Images },
    { href: `/dashboard/sites/${id}/widgets`, label: t("wg.title"), icon: Puzzle },
    { href: `/dashboard/sites/${id}/shell`, label: t("sh.title"), icon: Frame },
    { href: `/dashboard/sites/${id}/inbox`, label: t("ib.title"), icon: Inbox },
    { href: `/dashboard/sites/${id}/versions`, label: t("ver.title"), icon: History },
  ];
  if (site.role === "MANAGER" || site.role === "OWNER" || site.role === "ADMIN") {
    tools.push(
      { href: `/dashboard/sites/${id}/analytics`, label: t("an.title"), icon: BarChart3 },
      { href: `/dashboard/sites/${id}/publish`, label: t("sites.publish"), icon: Rocket }
    );
  }
  if (site.role === "OWNER" || site.role === "ADMIN") {
    tools.push({ href: `/dashboard/sites/${id}/team`, label: t("team.title"), icon: Users });
  }
  return tools;
}

export function SitesPanel({ sites, locale }: { sites: WorkspaceSiteUI[]; locale: string }) {
  const t = makeT(locale);
  const pathname = usePathname();

  const activeId = useMemo(() => ACTIVE_RE.exec(pathname)?.[1] ?? null, [pathname]);
  const [open, setOpen] = useState(!!activeId);
  // Stack navigation WITHOUT effects (React-compiler safe): the URL decides
  // the default level (deep links land on the tools level); drilling in sets
  // `drilledId`; Back pops the stack. `poppedUrl` lets Back win over the URL
  // once, until the user navigates to another site's page again.
  const [drilledId, setDrilledId] = useState<string | null>(null);
  const [poppedUrl, setPoppedUrl] = useState(false);
  const prevUrlRef = useRef<string | null>(null);
  if (prevUrlRef.current !== activeId) {
    prevUrlRef.current = activeId;
    if (activeId) setPoppedUrl(false);
  }
  const pickedId = activeId && !poppedUrl ? activeId : drilledId;
  const level: "sites" | "site" = pickedId ? "site" : "sites";
  const site = pickedId ? sites.find((s) => s.id === pickedId) ?? null : null;

  function pickSite(id: string) {
    setDrilledId(id);
    setPoppedUrl(false);
  }

  function popStack() {
    if (activeId) setPoppedUrl(true);
    setDrilledId(null);
  }

  const roleLabel = (role: WorkspaceSiteUI["role"]) =>
    role === "OWNER" || role === "ADMIN" ? t("team.roleOwner") : role === "MANAGER" ? t("team.roleManager") : t("team.roleEditor");

  return (
    <div className="mt-3 border-t border-line pt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
          activeId || open ? "bg-white/[0.06] font-medium text-white" : "text-slate-400 hover:bg-white/[0.03] hover:text-white"
        )}
      >
        <Folder className="h-4 w-4 shrink-0" />
        <span className="truncate">{t("side.sites")}</span>
        <ChevronDown className={cn("ms-auto h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
      </button>

      {open ? (
        <div className="mt-2 px-1">
          {level === "site" && site ? (
            <div className="space-y-2">
              {/* level 2 — this site's tools (Back pops the stack) */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={popStack}
                  aria-label={t("ws.back")}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line text-slate-300 hover:bg-white/[0.06] rtl:-scale-x-100"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <span className="truncate text-xs font-semibold text-white">{site.name}</span>
                {site.role !== "OWNER" ? (
                  <span className="ms-auto shrink-0 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[9px] font-semibold text-indigo-200">
                    {roleLabel(site.role)}
                  </span>
                ) : null}
              </div>

              {site.status === "READY" ? (
                <nav aria-label={t("ws.siteTools")} className="space-y-0.5">
                  {toolList(site, locale).map((tool) => {
                    const ToolIcon = tool.icon;
                    const toolActive =
                      pathname === tool.href ||
                      (tool.href.startsWith("/dashboard/sites/") && pathname.startsWith(tool.href));
                    return (
                      <Link
                        key={tool.href}
                        href={tool.href}
                        aria-current={toolActive ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors",
                          toolActive ? "bg-indigo-500/15 font-medium text-indigo-100" : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                        )}
                      >
                        <ToolIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{tool.label}</span>
                      </Link>
                    );
                  })}
                  <a
                    href={`/preview/${site.ownerId}/${site.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-slate-400 transition-colors hover:bg-white/[0.04] hover:text-white"
                  >
                    <Rocket className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t("sites.preview")}</span>
                  </a>
                </nav>
              ) : (
                <div className="space-y-2 rounded-xl border border-line bg-white/[0.02] p-3">
                  <Badge tone={site.status as never}>{t(statusKey(site.status))}</Badge>
                  {site.role === "OWNER" || site.role === "ADMIN" || site.role === "MANAGER" ? (
                    <Link
                      href={`/dashboard/sites/${site.id}${site.status === "PLANNING" ? "/planning" : site.status === "BUILDING" || site.status === "FAILED" ? "/building" : "/planning"}`}
                      className="block text-xs text-indigo-200 hover:underline"
                    >
                      {t("sites.progress")}
                    </Link>
                  ) : null}
                </div>
              )}

              <Link
                href="/dashboard/sites"
                className={cn(
                  "block rounded-lg px-2.5 py-1.5 text-[11px] transition-colors",
                  pathname === "/dashboard/sites" ? "text-indigo-200" : "text-slate-500 hover:text-white"
                )}
              >
                {t("ws.allSites")}
              </Link>
            </div>
          ) : (
            <div className="space-y-0.5">
              {/* level 1 — the site list (drill into any row) */}
              {sites.length === 0 ? (
                <p className="px-2 py-1.5 text-[11px] leading-relaxed text-slate-500">{t("dash.noSites")}</p>
              ) : (
                sites.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => pickSite(s.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors",
                      pickedId === s.id ? "bg-indigo-500/10 text-indigo-100" : "text-slate-300 hover:bg-white/[0.04] hover:text-white"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-full",
                        s.status === "READY" ? "bg-emerald-400" : s.status === "FAILED" ? "bg-rose-400" : "bg-amber-400"
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate text-start">{s.name}</span>
                    {s.role !== "OWNER" ? (
                      <span className="shrink-0 rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-slate-400">{roleLabel(s.role)}</span>
                    ) : null}
                    <ArrowRight className="h-3 w-3 shrink-0 text-slate-500 rtl:-scale-x-100" />
                  </button>
                ))
              )}

              <div className="flex items-center justify-between px-2.5 pt-1.5">
                <Link
                  href="/dashboard/sites"
                  className={cn(
                    "text-[11px] transition-colors",
                    pathname === "/dashboard/sites" ? "text-indigo-200" : "text-slate-500 hover:text-white"
                  )}
                >
                  {t("ws.allSites")}
                </Link>
                <Link
                  href="/dashboard/new"
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-300 hover:text-indigo-200"
                >
                  <Plus className="h-3 w-3" />
                  {t("dash.createSite")}
                </Link>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
