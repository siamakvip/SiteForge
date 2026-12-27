"use client";

// Workspace panel (workspace redesign — My Sites as a persistent panel):
// the sidebar hosts a site selector; picking a site swaps the panel's tools
// AND navigates the workspace to that site, so the user never bounces back to
// the My Sites list to perform a different operation on the same site.
//
// Role-aware tool set (collaboration):
//   EDITOR  → editor, content, media, widgets, shell, inbox, versions
//   MANAGER → + analytics, publish (+ preview link)
//   OWNER   → + team management
// Non-READY sites show a status entry (plan / planning / building) instead.

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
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
  const router = useRouter();

  const activeId = useMemo(() => ACTIVE_RE.exec(pathname)?.[1] ?? null, [pathname]);
  const [open, setOpen] = useState(!!activeId);
  // The panel always follows the URL's site; `pickedId` only bridges the
  // instant between selecting a site in the dropdown and the navigation
  // landing (no effect needed — derived during render).
  const [pickedId, setPickedId] = useState<string | null>(null);
  const panelSelected = activeId ?? (pickedId && sites.some((s) => s.id === pickedId) ? pickedId : null) ?? sites[0]?.id ?? null;
  const site = sites.find((s) => s.id === panelSelected) ?? null;

  function pick(id: string) {
    setPickedId(id);
    const target = sites.find((s) => s.id === id);
    if (!target) return;
    if (target.status === "READY") router.push(`/dashboard/sites/${id}/content`);
    else router.push(`/dashboard/sites/${id}`);
  }

  return (
    <div className="border-t border-line pt-3 mt-3">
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
        <div className="mt-2 space-y-2 px-1">
          {/* Site selector */}
          <select
            value={panelSelected ?? ""}
            onChange={(e) => pick(e.target.value)}
            aria-label={t("ws.selectSite")}
            className="h-9 w-full rounded-xl border border-line bg-white/[0.03] px-2 text-xs text-slate-100 outline-none focus:border-indigo-400/60"
          >
            {sites.length === 0 ? <option value="" className="bg-slate-900">{t("dash.noSites")}</option> : null}
            {sites.map((s) => (
              <option key={s.id} value={s.id} className="bg-slate-900">
                {s.name}
                {s.role !== "OWNER" ? ` · ${s.role === "MANAGER" ? t("team.roleManager") : t("team.roleEditor")}` : ""}
              </option>
            ))}
          </select>

          {/* Tools for the selected site */}
          {site ? (
            site.status === "READY" ? (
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
                    href={`/dashboard/sites/${site.id}${site.status === "PLANNING" ? "/planning" : site.status === "BUILDING" || site.status === "FAILED" ? "/building" : ""}`}
                    className="block text-xs text-indigo-200 hover:underline"
                  >
                    {t("sites.progress")}
                  </Link>
                ) : null}
              </div>
            )
          ) : (
            <p className="px-2 py-1.5 text-[11px] leading-relaxed text-slate-500">{t("ws.selectHint")}</p>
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
      ) : null}
    </div>
  );
}
