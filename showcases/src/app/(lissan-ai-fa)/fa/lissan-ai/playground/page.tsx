import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { chat, pageMetaMap, playgroundPage } from "@/sites/lissan-ai/content.fa";
import { ChatConsole, SiteFooter, SiteNav } from "@/sites/lissan-ai/components.fa";

export const metadata: Metadata = pageMeta({
  site: "Lissan AI",
  ...pageMetaMap.playground,
  lang: "fa",
});

export default function PlaygroundFaPage() {
  return (
    <>
      <SiteNav active="playground" />
      <main>
        <header className="u-container" style={{ paddingTop: "clamp(40px, 6vw, 72px)" }}>
          <h1>پلی‌گراند</h1>
          <p className="lead" style={{ marginTop: 14 }}>
            {playgroundPage.lead}
          </p>
          <div className="demo-banner" role="note" style={{ marginTop: 18, maxWidth: 560 }}>
            <span
              aria-hidden="true"
              style={{ width: 8, height: 8, borderRadius: 2, background: "var(--accent)", flexShrink: 0 }}
            />
            <span>{chat.demoLabel}</span>
          </div>
        </header>

        <section className="u-container first">
          <ChatConsole variant="full" />
        </section>

        <section className="u-container">
          <div className="dd-grid">
            <div>
              <h3>{playgroundPage.doesTitle}</h3>
              <ul className="limits-list">
                {playgroundPage.does.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>{playgroundPage.doesNotTitle}</h3>
              <ul className="limits-list">
                {playgroundPage.doesNot.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
