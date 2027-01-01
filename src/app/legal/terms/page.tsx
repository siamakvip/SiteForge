// Phase 4 (roadmap deliverable "TOS/Privacy"): Terms of Service.
// Static, bilingual (fa/en via the shared dictionaries); linked from the
// platform footer. Content covers the MVP reality: what the service does,
// owner responsibilities for published content, abuse handling, payments.
//
// 0.19.0: served under /{locale}/legal/terms; the bare /legal/terms is a
// legacy URL → permanent redirect to the default locale.

import { getT } from "@/i18n";
import { requireLocalePrefix, publicPageMetadata } from "@/i18n/public-page";
import { PubShell } from "@/components/pub-shell";

export default async function TermsPage() {
  await requireLocalePrefix("legal/terms");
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
    <PubShell>
      <div className="legal-prose" dir={locale === "fa" ? "rtl" : "ltr"}>
      <h1>{t("tos.title")}</h1>
      <p style={{ color: "#6F727A", fontSize: 13 }}>{t("tos.updated")}</p>
      <div className="mt-8 space-y-8">
        {sections.map((s) => (
          <section key={s.titleKey}>
            <h2>{t(s.titleKey)}</h2>
            <p className="mt-2 text-sm leading-relaxed">{t(s.bodyKey)}</p>
          </section>
        ))}
      </div>
      </div>
    </PubShell>
  );
}

export async function generateMetadata(): Promise<ReturnType<typeof publicPageMetadata>> {
  const { t, locale } = await getT();
  return publicPageMetadata({
    locale,
    path: "legal/terms",
    title: `${t("tos.title")} | SiteForge`,
    description: t("foot.tag"),
  });
}
