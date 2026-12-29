import Link from "next/link";
import { getT } from "@/i18n";
import { BrandLogo } from "@/components/logo";

/**
 * Public footer — approved v5 redesign: quieter layout, clear hierarchy,
 * the original animated logo, and the giant brand word as a deliberate,
 * low-contrast watermark on the bottom edge (no longer a busy background).
 * Scoped under .pub (light area) — the app shell keeps its own chrome.
 */
export async function SiteFooter() {
  const { t } = await getT();
  return (
    <footer>
      <div className="container">
        <div className="foot">
          <div className="brand">
            <BrandLogo variant="float" className="logo-foot" />
            <p>{t("foot.tag")}</p>
          </div>
          <div>
            <h4>
              <span>{t("footer.product")}</span>
            </h4>
            <ul>
              <li>
                <Link href="/#how">
                  <span>{t("nav.how")}</span>
                </Link>
              </li>
              <li>
                <Link href="/#features">
                  <span>{t("nav.features")}</span>
                </Link>
              </li>
              <li>
                <Link href="/pricing">
                  <span>{t("nav.pricing")}</span>
                </Link>
              </li>
              <li>
                <Link href="/showcase">
                  <span>{t("nav.showcase")}</span>
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4>
              <span>{t("foot.res")}</span>
            </h4>
            <ul>
              <li>
                <Link href="/register">
                  <span>{t("foot.getting")}</span>
                </Link>
              </li>
              <li>
                <Link href="/#film">
                  <span>{t("film.kicker")}</span>
                </Link>
              </li>
              <li>
                <Link href="/dashboard/support">
                  <span>{t("side.support")}</span>
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4>
              <span>{t("footer.company")}</span>
            </h4>
            <ul>
              <li>
                <Link href="/legal/terms">
                  <span>{t("footer.terms")}</span>
                </Link>
              </li>
              <li>
                <Link href="/legal/privacy">
                  <span>{t("footer.privacy")}</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="foot-meta">
          <span>
            © {new Date().getFullYear()} SiteForge — {t("footer.rights")}
          </span>
          <span dir="ltr">burya.ir</span>
        </div>
      </div>
      <div className="foot-mark" aria-hidden="true">
        <span>{t("giant")}</span>
      </div>
    </footer>
  );
}
