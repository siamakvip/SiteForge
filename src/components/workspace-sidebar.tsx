"use client";

// Workspace sidebar (UX redesign v3 — Stack-based Drill-down Sidebar
// Navigation): "My Sites" is a FIRST-CLASS item in the main menu (right
// after Dashboard). Clicking it pushes the WHOLE sidebar content to the
// sites level; clicking a site pushes to that site's tool level; Back pops
// one level. No extra collapsible block at the bottom, no new sidebar, no
// page jump — the same panel swaps content, exactly like a mobile
// drill-down menu.
//
//   level main  → Dashboard · My Sites · Usage · Billing · Support · Settings
//   level sites → site rows (name · role · status) + All sites / Create site
//   level site  → role-filtered tools for the picked site + Back
//
// Clicking a site NEVER auto-navigates the app (auto-navigation was the
// source of surprise 404s on non-READY / damaged sites) — the user picks a
// tool and THAT link navigates, so the panel and the page always agree.
//
// Role-aware tool set (collaboration):
//   EDITOR  → editor (merged visual editing), content, media, widgets, shell, inbox, versions
//   MANAGER → + analytics, publish (+ preview link)
//   OWNER   → + team management

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  CreditCard,
  FileText,
  Folder,
  Frame,
  History,
  Images,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  MousePointerClick,
  Plus,
  Puzzle,
  Rocket,
  Settings as SettingsIcon,
  Users,
} from "lucide-react";
import { makeT, statusKey } from "@/i18n/client";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/logo";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type WorkspaceSiteUI = {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  status: string;
  role: "OWNER" | "MANAGER" | "EDITOR" | "ADMIN";
};

const SITE_URL_RE = /^\/dashboard\/sites\/([A-Za-z0-9_-]+)/;
const SITES_URL_RE = /^\/dashboard\/sites(\/|$)/;

// Approved dashboard nav item: sky active state with the 3px edge indicator.
const mainItemClass = (active: boolean) =>
  cn(
    "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
    active
      ? "bg-accent/[0.13] font-bold text-accent before:absolute before:inset-y-2 before:-start-3 before:w-[3px] before:rounded-sm before:bg-accent"
      : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
  );

type Drill = "main" | "sites" | string; // string = site id

function toolList(site: WorkspaceSiteUI, locale: string) {
  const t = makeT(locale);
  const id = site.id;
  const editor = `/editor/${site.ownerId}/${site.slug}`;
  const tools: { href: string; label: string; icon: typeof FileText }[] = [
    { href: editor, label: t("ve.editInEditor"), icon: MousePointerClick },
    { href: `/dashboard/sites/${id}/content`, label: t("cm.title"), icon: FileText },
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

export function WorkspaceSidebar({
  items,
  mobileItems,
  sites,
  locale,
  badge,
  footer,
}: {
  /** Main menu items WITHOUT My Sites (the sidebar inserts it after Dashboard). */
  items: { href: string; label: string; icon: string }[];
  mobileItems: { href: string; label: string; icon: string }[];
  sites: WorkspaceSiteUI[];
  locale: string;
  badge?: string;
  footer?: ReactNode;
}) {
  const t = makeT(locale);
  const pathname = usePathname();

  const urlSiteId = useMemo(() => SITE_URL_RE.exec(pathname)?.[1] ?? null, [pathname]);
  const urlOnSites = useMemo(() => SITES_URL_RE.test(pathname), [pathname]);

  // Stack state: once the user drills (or pops), `drill` owns the level until
  // they click a main-menu item again. Deep links (URL under /dashboard/sites)
  // pick the initial level, so opening a site page lands on its tools level.
  const [drill, setDrill] = useState<Drill>(() => (urlSiteId ? urlSiteId : urlOnSites ? "sites" : "main"));

  const level: Drill = drill !== null ? drill : urlSiteId ? urlSiteId : urlOnSites ? "sites" : "main";
  const site = level !== "main" && level !== "sites" ? sites.find((s) => s.id === level) ?? null : null;

  const sitesActive = urlOnSites;
  const roleLabel = (role: WorkspaceSiteUI["role"]) =>
    role === "OWNER" || role === "ADMIN" ? t("team.roleOwner") : role === "MANAGER" ? t("team.roleManager") : t("team.roleEditor");

  // ---- level renderers (stack panels) ----
  function mainMenu() {
    // My Sites is inserted right after the first item (Dashboard) — a menu
    // peer of Usage/Billing, not a bottom attachment.
    const head = items.slice(0, 1);
    const tail = items.slice(1);
    return (
      <nav aria-label="Main navigation" className="flex-1 space-y-1">
        {head.map((it) => (
          <MainLink key={it.href} href={it.href} label={it.label} icon={it.icon} active={pathname === it.href} onNavigate={() => setDrill("main")} />
        ))}
        <button
          type="button"
          onClick={() => setDrill("sites")}
          aria-current={sitesActive ? "page" : undefined}
          className={mainItemClass(sitesActive)}
        >
          <Folder className="h-4 w-4 shrink-0" />
          <span className="truncate">{t("side.sites")}</span>
          <ArrowRight className="ms-auto h-3.5 w-3.5 shrink-0 text-slate-500 rtl:-scale-x-100" />
        </button>
        {tail.map((it) => (
          <MainLink key={it.href} href={it.href} label={it.label} icon={it.icon} active={pathname === it.href || pathname.startsWith(it.href + "/")} onNavigate={() => setDrill("main")} />
        ))}
      </nav>
    );
  }

  function sitesMenu() {
    return (
      <nav aria-label={t("side.sites")} className="flex-1 space-y-1">
        <div className="flex items-center gap-2 pb-1">
          <button
            type="button"
            onClick={() => setDrill("main")}
            aria-label={t("ws.back")}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line text-slate-300 hover:bg-white/[0.06] rtl:-scale-x-100"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <span className="truncate text-sm font-semibold text-white">{t("side.sites")}</span>
        </div>

        {sites.length === 0 ? <p className="px-2 py-1.5 text-xs leading-relaxed text-slate-500">{t("dash.noSites")}</p> : null}
        {sites.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setDrill(s.id)}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors",
              urlSiteId === s.id || drill === s.id ? "bg-accent/[0.13] font-bold text-accent" : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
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
        ))}

        <div className="flex items-center justify-between px-2.5 pt-2">
          <Link
            href="/dashboard/sites"
            onClick={() => setDrill("sites")}
            className={cn("text-[11px] transition-colors", pathname === "/dashboard/sites" ? "text-indigo-200" : "text-slate-500 hover:text-white")}
          >
            {t("ws.allSites")}
          </Link>
          <Link href="/dashboard/new" className="inline-flex items-center gap-1 text-[11px] text-indigo-300 hover:text-indigo-200">
            <Plus className="h-3 w-3" />
            {t("dash.createSite")}
          </Link>
        </div>
      </nav>
    );
  }

  function siteMenu(site: WorkspaceSiteUI) {
    return (
      <nav aria-label={t("ws.siteTools")} className="flex-1 space-y-1">
        <div className="flex items-center gap-2 pb-1">
          <button
            type="button"
            onClick={() => setDrill("sites")}
            aria-label={t("ws.back")}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line text-slate-300 hover:bg-white/[0.06] rtl:-scale-x-100"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <span className="truncate text-sm font-semibold text-white">{site.name}</span>
          {site.role !== "OWNER" ? (
            <span className="ms-auto shrink-0 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[9px] font-semibold text-indigo-200">
              {roleLabel(site.role)}
            </span>
          ) : null}
        </div>

        {site.status === "READY" ? (
          <>
            {toolList(site, locale).map((tool) => {
              const ToolIcon = tool.icon;
              const toolActive =
                pathname === tool.href || (tool.href.startsWith("/dashboard/sites/") && pathname.startsWith(tool.href));
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  aria-current={toolActive ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors",
                    toolActive ? "bg-accent/[0.13] font-bold text-accent" : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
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
          </>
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
          onClick={() => setDrill("sites")}
          className={cn(
            "block rounded-lg px-2.5 py-1.5 text-[11px] transition-colors",
            pathname === "/dashboard/sites" ? "text-indigo-200" : "text-slate-500 hover:text-white"
          )}
        >
          {t("ws.allSites")}
        </Link>
      </nav>
    );
  }

  return (
    <>
      <aside className="scroll-slim sticky top-0 hidden h-screen w-60 shrink-0 flex-col overflow-y-auto border-e border-line bg-charcoal p-4 md:flex">
        <div className="px-1 py-1">
          <BrandLogo variant="chip" />
        </div>
        {badge ? (
          <span className="mx-2 mt-3 rounded-md border border-line bg-white/5 px-2 py-1 text-center text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            {badge}
          </span>
        ) : null}
        <div className="mt-4 flex min-h-0 flex-1 flex-col">
          {level === "main" ? mainMenu() : level === "sites" || site === null ? sitesMenu() : siteMenu(site)}
        </div>
        {footer}
      </aside>

      <nav
        aria-label="Main navigation"
        className="scroll-slim flex gap-2 overflow-x-auto border-b border-line bg-charcoal px-3 py-2 md:hidden"
      >
        {mobileItems.map((it) => {
          const active = pathname === it.href || (it.href !== "/dashboard" && pathname.startsWith(it.href + "/"));
          return (
            <Link
              key={it.href}
              href={it.href}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs transition-colors",
                active ? "bg-accent/[0.15] font-bold text-accent" : "text-slate-400 hover:text-white"
              )}
            >
              {it.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

function MainLink({
  href,
  label,
  icon,
  active,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: string;
  active: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={mainItemClass(active)}>
      <NavGlyph icon={icon} />
      <span className="truncate">{label}</span>
    </Link>
  );
}

// The dashboard items arrive as plain names; map them to the same glyphs the
// shared AppNav uses.
function NavGlyph({ icon }: { icon: string }) {
  const cls = "h-4 w-4 shrink-0";
  if (icon === "dashboard") return <LayoutDashboard className={cls} />;
  if (icon === "usage") return <BarChart3 className={cls} />;
  if (icon === "billing") return <CreditCard className={cls} />;
  if (icon === "ticket") return <LifeBuoy className={cls} />;
  if (icon === "settings") return <SettingsIcon className={cls} />;
  if (icon === "sites") return <Folder className={cls} />;
  return <Folder className={cls} />;
}
