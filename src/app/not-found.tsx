import Link from "next/link";
import { Logo } from "@/components/logo";
import { getT } from "@/i18n";
import { localeUrl } from "@/i18n/url";

// Branded 404 for the whole app (including preview sites that are not
// accessible / do not exist). Roadmap V7: copy comes from the dictionaries.
// 0.19.0: the locale follows the URL header (/{locale}/…) when present and
// the sf_locale cookie elsewhere; the home link returns to the same locale.
export default async function NotFound() {
  const { t, dir, locale } = await getT();
  return (
    <main className="pub grid min-h-screen place-items-center px-4">
      <div
        className="w-full max-w-md rounded-2xl border border-rule bg-paper p-8 text-center shadow-[0_18px_60px_rgba(36,29,23,.10)]"
        dir={dir}
      >
        <div className="flex justify-center">
          <Logo />
        </div>
        <p className="mt-6 text-6xl font-extrabold" style={{ color: "#83C5F2" }}>
          404
        </p>
        <h1 className="mt-3 text-lg font-bold text-ink">{t("nf.title")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("nf.body")}</p>
        <div className="mt-7 flex justify-center gap-3">
          <Link href={localeUrl(locale, "")} className="btn btn-sky inline-flex items-center px-5 py-2.5 text-sm">
            <span>{t("nf.home")}</span>
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-full border px-5 py-2.5 text-sm transition-colors hover:bg-soft"
            style={{ borderColor: "#D8D0C4", color: "#292725" }}
          >
            {t("nf.dashboard")}
          </Link>
        </div>
      </div>
    </main>
  );
}
