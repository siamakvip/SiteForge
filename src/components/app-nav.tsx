"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  CreditCard,
  Folder,
  Globe,
  LayoutDashboard,
  LayoutTemplate,
  LifeBuoy,
  RefreshCw,
  Settings,
  Users,
  Flag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/logo";
import type { ReactNode } from "react";

const icons = {
  dashboard: LayoutDashboard,
  sites: Folder,
  usage: BarChart3,
  billing: CreditCard,
  settings: Settings,
  users: Users,
  globe: Globe,
  template: LayoutTemplate,
  activity: Activity,
  refresh: RefreshCw,
  ticket: LifeBuoy,
  flag: Flag,
  book: BookOpen,
} as const;

export type NavItem = { href: string; label: string; icon: keyof typeof icons };

function isActive(pathname: string, href: string) {
  if (href === "/dashboard" || href === "/admin") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

/**
 * Shared app-shell navigation for the dashboard and the admin panel.
 * Renders a fixed sidebar on md+ and a horizontally scrollable pill nav on
 * mobile (place it above <main>).
 */
export function AppNav({
  items,
  mobileItems,
  badge,
  footer,
  /** Workspace slot between the nav items and the footer (e.g. the My Sites
   *  panel — client component, gets the active path from usePathname). */
  sidebarExtra,
}: {
  items: NavItem[];
  /** Mobile pill-nav items — defaults to `items`. The workspace panel lives
   *  in the md+ sidebar only, so mobile keeps a flat My Sites link. */
  mobileItems?: NavItem[];
  /** Small uppercase badge under the logo, e.g. "ADMIN" */
  badge?: string;
  /** Bottom of the sidebar (user card) — rendered on the server and passed down */
  footer?: ReactNode;
  sidebarExtra?: ReactNode;
}) {
  const pathname = usePathname();
  const pills = mobileItems ?? items;

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-e border-line bg-surface/40 p-4 md:flex">
        <div className="px-2 py-1">
          <Logo />
        </div>
        {badge ? (
          <span className="mx-2 mt-3 rounded-md border border-line bg-white/5 px-2 py-1 text-center text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            {badge}
          </span>
        ) : null}
        <nav aria-label="Main navigation" className="mt-4 flex-1 space-y-1">
          {items.map((it) => {
            const Icon = icons[it.icon];
            const active = isActive(pathname, it.href);
            return (
              <Link
                key={it.href}
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-white/[0.06] font-medium text-white"
                    : "text-slate-400 hover:bg-white/[0.03] hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{it.label}</span>
              </Link>
            );
          })}
        </nav>
        {sidebarExtra}
        {footer}
      </aside>

      <nav
        aria-label="Main navigation"
        className="glass scroll-slim flex gap-2 overflow-x-auto border-b border-line px-3 py-2 md:hidden"
      >
        {pills.map((it) => {
          const Icon = icons[it.icon];
          const active = isActive(pathname, it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs transition-colors",
                active ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {it.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
