import Link from "next/link";
import { requirePageAdmin } from "@/lib/auth";
import { getT } from "@/i18n";
import { AppNav, type NavItem } from "@/components/app-nav";
import { SignOutButton } from "@/components/signout-button";
import { SessionGuard } from "@/components/session-guard";
import { appVersion, commitUrl, gitCommit } from "@/lib/version";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const admin = await requirePageAdmin();
  const { t } = await getT();

  const items: NavItem[] = [
    { href: "/admin", label: t("adm.nav.overview"), icon: "dashboard" },
    { href: "/admin/users", label: t("adm.nav.users"), icon: "users" },
    { href: "/admin/sites", label: t("adm.nav.sites"), icon: "globe" },
    { href: "/admin/domains", label: t("adm.nav.domains"), icon: "globe" },
    { href: "/admin/finance", label: t("adm.nav.finance"), icon: "billing" },
    { href: "/admin/jobs", label: t("adm.nav.jobs"), icon: "activity" },
    { href: "/admin/showcase", label: t("adm.nav.showcase"), icon: "template" },
    { href: "/admin/tickets", label: t("adm.nav.tickets"), icon: "ticket" },
    { href: "/admin/support-insights", label: t("adm.nav.supportInsights"), icon: "usage" },
    { href: "/admin/knowledge", label: t("adm.nav.knowledge"), icon: "book" },
    { href: "/admin/reports", label: t("adm.nav.reports"), icon: "flag" },
    { href: "/admin/settings", label: t("adm.nav.settings"), icon: "settings" },
    { href: "/admin/health", label: t("adm.nav.health"), icon: "activity" },
    { href: "/admin/system", label: t("adm.nav.updates"), icon: "refresh" },
  ];

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <SessionGuard userId={admin.id} />
      <AppNav
        items={items}
        badge={t("adm.badge")}
        footer={
          <div className="mt-auto border-t border-line px-2 pt-3">
            <p className="truncate text-sm font-medium text-white">{admin.name}</p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{admin.email}</p>
            {/* Build identity: which version/commit this server runs (roadmap V1). */}
            <div className="mt-2 border-t border-line/60 pt-2">
              <p className="text-[11px] font-semibold text-slate-400">
                SiteForge{appVersion() ? ` ${appVersion()}` : ""}
                {gitCommit() ? (
                  <>
                    {" · "}
                    <a
                      href={commitUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-slate-500 underline decoration-dotted underline-offset-2 hover:text-slate-300"
                      title="View this commit on GitHub"
                    >
                      {gitCommit()}
                    </a>
                  </>
                ) : null}
              </p>
            </div>
          </div>
        }
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-40 flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <span className="text-sm font-semibold text-white">SiteForge Admin</span>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center rounded-full border border-line-strong px-4 text-[12.5px] font-bold text-slate-300 transition-colors hover:text-white"
            >
              {t("adm.backToApp")}
            </Link>
            <SignOutButton />
          </div>
        </header>
        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
