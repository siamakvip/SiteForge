import Link from "next/link";
import { getT } from "@/i18n";
import { getSession } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { LocaleSwitcher } from "@/components/locale-switcher";

export async function SiteNav() {
  const { t, locale } = await getT();
  const session = await getSession();

  const links = [
    { href: "/#features", label: t("nav.features") },
    { href: "/#how", label: t("nav.how") },
    { href: "/showcase", label: t("nav.showcase") },
    { href: "/pricing", label: t("nav.pricing") },
  ];

  return (
    <header className="glass sticky top-0 z-50">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-lg px-3 py-2 text-sm text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2.5">
          <LocaleSwitcher locale={locale} />
          {session ? (
            <Link
              href="/dashboard"
              className="btn-grad inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold text-white"
            >
              {t("nav.dashboard")}
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden h-9 items-center rounded-lg px-3 text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white sm:inline-flex"
              >
                {t("nav.signIn")}
              </Link>
              <Link
                href="/register"
                className="btn-grad inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold text-white"
              >
                {t("nav.getStarted")}
              </Link>
            </>
          )}
        </div>
      </nav>
      {/* Mobile links row */}
      <div className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="shrink-0 rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:text-white"
          >
            {l.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
