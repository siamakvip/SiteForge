import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { faqs, pageMetaMap } from "@/sites/ravand-academy/content.en";
import { FaqSearch, SiteFooter, SiteNav } from "@/sites/ravand-academy/components.en";

export const metadata: Metadata = pageMeta({
  site: "Ravand Academy",
  ...pageMetaMap.faq,
  lang: "en",
});

export default function FaqPage() {
  return (
    <>
      <SiteNav />
      <main>
        <header className="u-container page-head">
          <p className="kicker">
            Straight answers to <b>{faqs.length}</b> questions
          </p>
          <h1>Frequently asked questions</h1>
          <p className="lead">
            On fees, installments, feedback and refunds, we have written things here the way we
            would say them to a student. If your answer isn't here, ask on the track advising page.
          </p>
        </header>

        <section style={{ paddingBottom: "clamp(40px, 7vw, 84px)" }}>
          <div className="u-container">
            <FaqSearch />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
