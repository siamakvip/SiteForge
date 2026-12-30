import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { getUserMonthUsage } from "@/modules/analytics/usage";
import { WorkspaceSidebar } from "@/components/workspace-sidebar";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { SignOutButton } from "@/components/signout-button";
import { SessionGuard } from "@/components/session-guard";
import { SupportWidget } from "@/components/support-widget";
import { getSupportSettings, isSupportUsable } from "@/modules/support/config";
import { listWorkspaceSites } from "@/modules/identity/site-access";
import { formatNumber } from "@/lib/utils";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requirePageUser();
  const { t, locale } = await getT();

  // "My Sites" is a first-class sidebar item inserted right after Dashboard
  // by WorkspaceSidebar (stack drill-down: menu → sites → site tools, with a
  // Back button per level). The desktop menu below omits it deliberately.
  const items = [
    { href: "/dashboard", label: t("side.dashboard"), icon: "dashboard" },
    { href: "/dashboard/usage", label: t("side.usage"), icon: "usage" },
    { href: "/dashboard/domains", label: t("side.domains"), icon: "globe" },
    { href: "/dashboard/billing", label: t("side.billing"), icon: "billing" },
    { href: "/dashboard/support", label: t("side.support"), icon: "ticket" },
    { href: "/dashboard/settings", label: t("side.settings"), icon: "settings" },
  ];
  const mobileItems = [
    { href: "/dashboard", label: t("side.dashboard"), icon: "dashboard" },
    { href: "/dashboard/sites", label: t("side.sites"), icon: "sites" },
    { href: "/dashboard/usage", label: t("side.usage"), icon: "usage" },
    { href: "/dashboard/domains", label: t("side.domains"), icon: "globe" },
    { href: "/dashboard/billing", label: t("side.billing"), icon: "billing" },
    { href: "/dashboard/support", label: t("side.support"), icon: "ticket" },
    { href: "/dashboard/settings", label: t("side.settings"), icon: "settings" },
  ];

  // Workspace sites: owned + shared-with-me (collaboration). Both get the
  // same drill-down menu; the tool set inside is role-filtered.
  const sites = await listWorkspaceSites(user);

  // Approved dashboard sidebar footer: plan box (real quota usage) + user chip.
  const usage = await getUserMonthUsage(user.id).catch(() => null);
  const pct = usage && usage.quota > 0 ? Math.min(100, Math.round((usage.totalTokens / usage.quota) * 100)) : 0;
  const numLocale = locale === "fa" ? "fa-IR" : "en-US";

  // The floating support widget is rendered only when the admin enabled the
  // support agent (enabled + model + provider configured) — the client then
  // hides itself on the support page where the full-size chat lives.
  const supportUsable = isSupportUsable(await getSupportSettings());

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Stale-tab guard: another tab may have signed out / signed in as a
          different user — see src/components/session-guard.tsx. */}
      <SessionGuard userId={user.id} />
      <WorkspaceSidebar
        items={items}
        mobileItems={mobileItems}
        sites={sites}
        locale={locale}
        footer={
          <div className="mt-auto space-y-2.5">
            {usage ? (
              <div className="rounded-2xl border border-line bg-graphite p-3.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>{usage.planName}</span>
                </div>
                <div className="mt-2.5 h-[7px] overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full ${pct >= 90 ? "bg-warn" : "bg-accent"}`}
                    style={{ width: `${Math.max(pct, 2)}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  {formatNumber(usage.totalTokens, numLocale)} {t("usage.of")}{" "}
                  {formatNumber(usage.quota, numLocale)}
                </p>
                <a href="/dashboard/billing" className="mt-2 inline-block text-[11.5px] font-bold text-accent">
                  {t("bill.changePlan")} ←
                </a>
              </div>
            ) : null}
            <div className="flex items-center gap-2.5 rounded-2xl border border-line px-3 py-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-accent-2 text-[13px] font-extrabold text-charcoal">
                {(user.name || user.email).trim().charAt(0)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-bold leading-snug text-white">{user.name}</span>
                <span className="block truncate text-[10.5px] text-slate-500" dir="ltr">
                  {user.email}
                </span>
              </span>
            </div>
          </div>
        }
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-40 flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <span className="text-sm font-semibold text-white md:hidden">SiteForge</span>
          <span className="hidden text-sm text-slate-400 md:block">{t("dash.welcomeSub")}</span>
          <div className="flex items-center gap-2">
            <LocaleSwitcher locale={locale} />
            <SignOutButton label={t("nav.signOut")} />
          </div>
        </header>
        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
      {supportUsable ? <SupportWidget locale={locale} /> : null}
    </div>
  );
}
