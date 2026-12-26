import Link from "next/link";
import { Logo } from "@/components/logo";
import { getT } from "@/i18n";

// Branded 404 for the whole app (including preview sites that are not
// accessible / do not exist). Roadmap V7: copy comes from the dictionaries
// and follows the sf_locale cookie — no hardcoded bilingual text.
export default async function NotFound() {
  const { t, dir } = await getT();
  return (
    <main className="grid min-h-screen place-items-center px-4 hero-mesh">
      <div className="glass w-full max-w-md rounded-2xl p-8 text-center" dir={dir}>
        <Logo />
        <p className="mt-6 text-6xl font-extrabold text-grad">404</p>
        <h1 className="mt-3 text-lg font-semibold text-white">{t("nf.title")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">{t("nf.body")}</p>
        <div className="mt-7 flex justify-center gap-3">
          <Link href="/" className="btn-grad inline-flex h-10 items-center rounded-xl px-5 text-sm font-semibold text-white">
            {t("nf.home")}
          </Link>
          <Link href="/dashboard" className="inline-flex h-10 items-center rounded-xl border border-line px-5 text-sm text-slate-300 hover:bg-white/5">
            {t("nf.dashboard")}
          </Link>
        </div>
      </div>
    </main>
  );
}
