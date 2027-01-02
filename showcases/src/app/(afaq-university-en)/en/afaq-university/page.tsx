import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { calendar, faculties, hero, news, pageMetaMap, statement } from "@/sites/afaq-university/content.en";
import { NewsCard, SiteFooter, SiteNav } from "@/sites/afaq-university/components.en";

export const metadata: Metadata = pageMeta({
  site: "Afaq University",
  ...pageMetaMap.home,
  lang: "en",
});

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container hero">
          <div className="hero-copy">
            <span className="kicker">{hero.kicker}</span>
            <h1>
              {hero.titleLines[0]}
              <br />
              {hero.titleLines[1]}
            </h1>
            <p className="lead">{hero.lead}</p>
            <div className="hero-stats">
              {hero.stats.map((s) => (
                <div key={s.label}>
                  <b>{s.n}</b>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
            <div className="hero-actions">
              <Link href="/en/afaq-university/ghabul/" className="btn btn-solid">
                2025 admissions guide
              </Link>
              <Link href="/en/afaq-university/pardis/" className="btn btn-line">
                Visit the campus
              </Link>
            </div>
          </div>
          <figure className="hero-figure">
            <img
              src={hero.image.src}
              alt={hero.image.alt}
              width={hero.image.width}
              height={hero.image.height}
            />
            <figcaption>{hero.caption}</figcaption>
          </figure>
        </div>

        <nav className="cal" aria-label="Key university dates">
          <div className="u-container">
            <p className="cal-title">{calendar.title}</p>
            <div className="cal-scroll">
              <div className="cal-grid">
                {calendar.items.map((c) => (
                  <div key={c.date + c.label} className="cal-item">
                    <p className="cal-date">{c.date}</p>
                    <p className="cal-label">{c.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </nav>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>Faculties</h2>
              <p>Every faculty has its own lab or studio.</p>
            </div>
            <Link href="/en/afaq-university/faculties/" className="sec-link">
              All faculties
            </Link>
          </div>
          <div className="fgrid">
            {faculties.map((f, i) => (
              <Reveal key={f.id} delay={i * 50}>
                <article className="fcard">
                  <img
                    src={f.image.src}
                    alt={f.image.alt}
                    width={f.image.width}
                    height={f.image.height}
                    loading="lazy"
                  />
                  <div className="fcard-body">
                    <span className="fnum">{f.num}</span>
                    <h3>{f.name}</h3>
                    <p className="fcard-sub">{f.sub}</p>
                    <p className="fcard-fields">{f.fields.map((p) => p.name).join(", ")}</p>
                    {f.href ? (
                      <Link href={f.href} className="fcard-link">
                        Faculty page
                      </Link>
                    ) : (
                      <span className="fcard-link" style={{ textDecoration: "none", color: "var(--muted)" }}>
                        In the 2025 admissions prospectus
                      </span>
                    )}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="statement">
          <div className="u-container">
            <Reveal>
              <blockquote>
                {statement.quote}
                <cite>— {statement.cite}</cite>
              </blockquote>
            </Reveal>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>News and events</h2>
              <p>The university's official news, events and announcements.</p>
            </div>
            <Link href="/en/afaq-university/akhbar/" className="sec-link">
              Full news archive
            </Link>
          </div>
          <div className="news-grid">
            {news.slice(0, 3).map((n) => (
              <NewsCard key={n.id} item={n} />
            ))}
          </div>
        </section>

        <section className="band">
          <div className="u-container band-grid">
            <div>
              <h2>Admissions 2025, step by step</h2>
              <p style={{ color: "var(--muted)", marginTop: 12 }}>
                Undergraduate admission runs through five defined steps, from reading the prospectus
                to selecting first-term courses. The applicant checklist keeps the path transparent
                and saves your progress.
              </p>
              <div className="hero-actions">
                <Link href="/en/afaq-university/ghabul/" className="btn btn-solid">
                  See the admissions checklist
                </Link>
                <Link href="/en/afaq-university/contact/" className="btn btn-line">
                  Ask the admissions office
                </Link>
              </div>
            </div>
            <figure className="figure">
              <img
                src="/img/afaq/graduation.webp"
                alt="Afaq University students at their graduation ceremony in the conference hall"
                width={900}
                height={514}
                loading="lazy"
              />
              <figcaption>Graduation ceremony, conference hall of the main building</figcaption>
            </figure>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
