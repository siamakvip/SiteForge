import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { AppNav, type NavItem } from "@/components/app-nav";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { SignOutButton } from "@/components/signout-button";
import { SitesPanel } from "@/components/sites-panel";
import { listWorkspaceSites } from "@/modules/identity/site-access";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requirePageUser();
  const { t, locale } = await getT();

  // "My Sites" lives in the workspace panel (SitesPanel) — the dedicated site
  // selector + per-site tools replace the flat sidebar link. The mobile pill
  // nav keeps a plain My Sites entry (the panel is md+ only).
  const items: NavItem[] = [
    { href: "/dashboard", label: t("side.dashboard"), icon: "dashboard" },
    { href: "/dashboard/usage", label: t("side.usage"), icon: "usage" },
    { href: "/dashboard/billing", label: t("side.billing"), icon: "billing" },
    { href: "/dashboard/support", label: t("side.support"), icon: "ticket" },
    { href: "/dashboard/settings", label: t("side.settings"), icon: "settings" },
  ];
  const mobileItems: NavItem[] = [
    { href: "/dashboard", label: t("side.dashboard"), icon: "dashboard" },
    { href: "/dashboard/sites", label: t("side.sites"), icon: "sites" },
    { href: "/dashboard/usage", label: t("side.usage"), icon: "usage" },
    { href: "/dashboard/billing", label: t("side.billing"), icon: "billing" },
    { href: "/dashboard/support", label: t("side.support"), icon: "ticket" },
    { href: "/dashboard/settings", label: t("side.settings"), icon: "settings" },
  ];

  // Workspace sites: owned + shared-with-me (collaboration). Both get the
  // same persistent panel; the tool set inside is role-filtered.
  const sites = await listWorkspaceSites(user);

  return (
    <div className="flex min-h-screen">
      <AppNav
        items={items}
        mobileItems={mobileItems}
        sidebarExtra={<SitesPanel sites={sites} locale={locale} />}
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
    </div>
  );
}
