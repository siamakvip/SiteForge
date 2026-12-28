import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { WorkspaceSidebar } from "@/components/workspace-sidebar";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { SignOutButton } from "@/components/signout-button";
import { SessionGuard } from "@/components/session-guard";
import { SupportWidget } from "@/components/support-widget";
import { getSupportSettings, isSupportUsable } from "@/modules/support/config";
import { listWorkspaceSites } from "@/modules/identity/site-access";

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
    { href: "/dashboard/billing", label: t("side.billing"), icon: "billing" },
    { href: "/dashboard/support", label: t("side.support"), icon: "ticket" },
    { href: "/dashboard/settings", label: t("side.settings"), icon: "settings" },
  ];
  const mobileItems = [
    { href: "/dashboard", label: t("side.dashboard"), icon: "dashboard" },
    { href: "/dashboard/sites", label: t("side.sites"), icon: "sites" },
    { href: "/dashboard/usage", label: t("side.usage"), icon: "usage" },
    { href: "/dashboard/billing", label: t("side.billing"), icon: "billing" },
    { href: "/dashboard/support", label: t("side.support"), icon: "ticket" },
    { href: "/dashboard/settings", label: t("side.settings"), icon: "settings" },
  ];

  // Workspace sites: owned + shared-with-me (collaboration). Both get the
  // same drill-down menu; the tool set inside is role-filtered.
  const sites = await listWorkspaceSites(user);

  // The floating support widget is rendered only when the admin enabled the
  // support agent (enabled + model + provider configured) — the client then
  // hides itself on the support page where the full-size chat lives.
  const supportUsable = isSupportUsable(await getSupportSettings());

  return (
    <div className="flex min-h-screen">
      {/* Stale-tab guard: another tab may have signed out / signed in as a
          different user — see src/components/session-guard.tsx. */}
      <SessionGuard userId={user.id} />
      <WorkspaceSidebar
        items={items}
        mobileItems={mobileItems}
        sites={sites}
        locale={locale}
        footer={
          <div className="border-t border-line px-2 pt-3">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{user.email}</p>
          </div>
        }
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-x-0 border-t-0 px-4 sm:px-6">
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
