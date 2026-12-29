import Link from "next/link";
import { getT } from "@/i18n";
import { getSession } from "@/lib/auth";
import { BrandLogo } from "@/components/logo";
import { LocaleSwitcher } from "@/components/locale-switcher";

/**
 * Public-site navigation (approved v6 "floating nav"): it sits on the cream
 * canvas above the charcoal hero frame on the landing page, and at the top
 * of every other public page.
 */
export async function PubNav({ floating = false }: { floating?: boolean }) {
  const { t, locale } = await getT();
  const session = await getSession();

  const links = [
    { href: "/#how", label: t("nav.how") },
    { href: "/#features", label: t("nav.features") },
    { href: "/showcase", label: t("nav.showcase") },
    { href: "/pricing", label: t("nav.pricing") },
  ];

  return (
    <nav className="nav" aria-label={t("nav.aria")} style={floating ? undefined : { marginBottom: 8 }}>
      <BrandLogo variant="float" />
      <div className="nav-menu">
        {links.map((l) => (
          <Link key={l.href} href={l.href}>
            <span>{l.label}</span>
          </Link>
        ))}
      </div>
      <LocaleSwitcher locale={locale} tone="pub" />
      <div className="nav-actions">
        {session ? (
          <Link href="/dashboard" className="btn btn-white">
            <span>{t("nav.dashboard")}</span>
          </Link>
        ) : (
          <>
            <Link href="/login" className="btn btn-ghost">
              <span>{t("nav.signIn")}</span>
            </Link>
            <Link href="/register" className="btn btn-white">
              <span>{t("nav.getStarted")}</span>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
