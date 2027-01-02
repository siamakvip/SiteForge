import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { brand, pageMetaMap, storyGenerations, storyImages, storyQuote } from "@/sites/mehr-namak/content.en";
import { SiteFooter, SiteNav } from "@/sites/mehr-namak/components.en";

export const metadata: Metadata = pageMeta({
  site: brand.short,
  ...pageMetaMap.story,
  lang: "en",
});

export default function StoryPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(36px, 6vw, 72px) 0 clamp(10px, 2vw, 24px)" }}>
          <h1>A Three-Generation Story</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            From a notebook of crossed-out office forms to two tables on two sides of the city; no generation made the
            menu longer — they simply carried it on.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingTop: "clamp(16px, 3vw, 32px)" }}>
          {storyGenerations.map((g) => (
            <div className="gen" key={g.num}>
              <div className="gen-era">
                <span className="gen-num">{g.num}</span>
                {g.era}
              </div>
              <div className="gen-body">
                <h3>{g.title}</h3>
                <p>{g.text}</p>
              </div>
            </div>
          ))}

          <div className="story-figs">
            {storyImages.map((im) => (
              <figure key={im.src}>
                <img src={im.src} alt={im.alt} width={900} height={675} loading="lazy" />
                <figcaption>{im.caption}</figcaption>
              </figure>
            ))}
          </div>

          <div className="quote">
            <blockquote>
              {storyQuote.text}
              <cite>— {storyQuote.cite}</cite>
            </blockquote>
          </div>
        </section>

        <section className="u-container" style={{ paddingBottom: "clamp(48px, 8vw, 96px)" }}>
          <div className="cta-strip">
            <div>
              <h2>The menu is still the notebook</h2>
              <p>Eighteen dishes, four categories and one Saturday dish; all searchable with the spicy and nuts badges.</p>
            </div>
            <Link href="/en/mehr-namak/menu/" className="btn btn-solid">
              See the menu
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
