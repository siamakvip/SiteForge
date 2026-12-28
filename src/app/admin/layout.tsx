import Link from "next/link";
import { requirePageAdmin } from "@/lib/auth";
import { AppNav, type NavItem } from "@/components/app-nav";
import { SignOutButton } from "@/components/signout-button";
import { SessionGuard } from "@/components/session-guard";
import { appVersion, commitUrl, gitCommit } from "@/lib/version";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const admin = await requirePageAdmin();

  const items: NavItem[] = [
    { href: "/admin", label: "Overview", icon: "dashboard" },
    { href: "/admin/users", label: "Users", icon: "users" },
    { href: "/admin/sites", label: "Sites", icon: "globe" },
    { href: "/admin/jobs", label: "Jobs", icon: "activity" },
    { href: "/admin/showcase", label: "Showcase", icon: "template" },
    { href: "/admin/tickets", label: "Tickets", icon: "ticket" },
    { href: "/admin/support-insights", label: "Support insights", icon: "usage" },
    { href: "/admin/knowledge", label: "AI Knowledge", icon: "book" },
    { href: "/admin/reports", label: "Reports", icon: "flag" },
    { href: "/admin/settings", label: "Settings", icon: "settings" },
    { href: "/admin/health", label: "Health", icon: "activity" },
    { href: "/admin/system", label: "Updates", icon: "refresh" },
  ];

  return (
    <div className="flex min-h-screen">
      <SessionGuard userId={admin.id} />
      <AppNav
        items={items}
        badge="Admin"
        footer={
          <div className="border-t border-line px-2 pt-3">
            <p className="truncate text-sm font-medium text-white">{admin.name}</p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{admin.email}</p>
            {/* Build identity: which version/commit this server runs (roadmap V1). */}
            <div className="mt-2 border-t border-line/60 pt-2">
              <p className="text-[11px] font-semibold text-slate-400">
                SiteForge {appVersion()}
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
        <header className="glass sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-x-0 border-t-0 px-4 sm:px-6">
          <span className="text-sm font-semibold text-white">SiteForge Admin</span>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center rounded-lg px-3 text-sm text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
            >
              Back to app
            </Link>
            <SignOutButton />
          </div>
        </header>
        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
