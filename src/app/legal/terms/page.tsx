// Phase 4 (roadmap deliverable "TOS/Privacy"): Terms of Service.
// Static, bilingual (fa/en via the shared dictionaries); linked from the
// platform footer. Content covers the MVP reality: what the service does,
// owner responsibilities for published content, abuse handling, payments.

import { getT } from "@/i18n";

export const metadata = { title: "Terms of Service | SiteForge" };

export default async function TermsPage() {
  const { t, locale } = await getT();
  const sections: { titleKey: Parameters<typeof t>[0]; bodyKey: Parameters<typeof t>[0] }[] = [
    { titleKey: "tos.s1.title", bodyKey: "tos.s1.body" },
    { titleKey: "tos.s2.title", bodyKey: "tos.s2.body" },
    { titleKey: "tos.s3.title", bodyKey: "tos.s3.body" },
    { titleKey: "tos.s4.title", bodyKey: "tos.s4.body" },
    { titleKey: "tos.s5.title", bodyKey: "tos.s5.body" },
    { titleKey: "tos.s6.title", bodyKey: "tos.s6.body" },
    { titleKey: "tos.s7.title", bodyKey: "tos.s7.body" },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6" dir={locale === "fa" ? "rtl" : "ltr"}>
      <h1 className="text-3xl font-bold text-white">{t("tos.title")}</h1>
      <p className="mt-2 text-sm text-slate-400">{t("tos.updated")}</p>
      <div className="mt-8 space-y-8">
        {sections.map((s) => (
          <section key={s.titleKey}>
            <h2 className="text-lg font-semibold text-white">{t(s.titleKey)}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{t(s.bodyKey)}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
