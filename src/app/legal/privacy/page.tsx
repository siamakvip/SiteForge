// Phase 4 (roadmap deliverable "TOS/Privacy"): Privacy Policy.
// Reflects what the code actually does: session cookie, first-party pageview
// analytics (referrer reduced to host, no IP storage), AI processing of the
// user's brief by the configured provider, Zarinpal for payments.

import { getT } from "@/i18n";
import { PubShell } from "@/components/pub-shell";

export const metadata = { title: "Privacy Policy | SiteForge" };

export default async function PrivacyPage() {
  const { t, locale } = await getT();
  const sections: { titleKey: Parameters<typeof t>[0]; bodyKey: Parameters<typeof t>[0] }[] = [
    { titleKey: "priv.s1.title", bodyKey: "priv.s1.body" },
    { titleKey: "priv.s2.title", bodyKey: "priv.s2.body" },
    { titleKey: "priv.s3.title", bodyKey: "priv.s3.body" },
    { titleKey: "priv.s4.title", bodyKey: "priv.s4.body" },
    { titleKey: "priv.s5.title", bodyKey: "priv.s5.body" },
    { titleKey: "priv.s6.title", bodyKey: "priv.s6.body" },
  ];

  return (
    <PubShell>
      <div className="legal-prose" dir={locale === "fa" ? "rtl" : "ltr"}>
      <h1>{t("priv.title")}</h1>
      <p style={{ color: "#6F727A", fontSize: 13 }}>{t("priv.updated")}</p>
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
