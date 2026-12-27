import Link from "next/link";
import { getT } from "@/i18n";
import { Logo } from "@/components/logo";

export async function SiteFooter() {
  const { t } = await getT();
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
            {t("footer.tagline")}
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">{t("footer.product")}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li><Link className="hover:text-white" href="/#features">{t("nav.features")}</Link></li>
            <li><Link className="hover:text-white" href="/showcase">{t("nav.showcase")}</Link></li>
            <li><Link className="hover:text-white" href="/pricing">{t("nav.pricing")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">{t("footer.company")}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li><span className="cursor-default text-slate-500">{t("footer.contact")} — coming soon</span></li>
            <li><Link className="hover:text-white" href="/legal/terms">{t("footer.terms")}</Link></li>
            <li><Link className="hover:text-white" href="/legal/privacy">{t("footer.privacy")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">{t("footer.resources")}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li><span className="cursor-default text-slate-500">{t("footer.docs")} — coming soon</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} SiteForge. {t("footer.rights")}
      </div>
    </footer>
  );
}
