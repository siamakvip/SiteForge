import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { calendar, faculties, hero, news, pageMetaMap, statement } from "@/sites/afaq-university/content";
import { NewsCard, SiteFooter, SiteNav } from "@/sites/afaq-university/components";

export const metadata: Metadata = pageMeta({
  site: "دانشگاه آفاق",
  ...pageMetaMap.home,
  lang: "fa",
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
              <Link href="/afaq-university/ghabul/" className="btn btn-solid">
                راهنمای پذیرش ۱۴۰۴
              </Link>
              <Link href="/afaq-university/pardis/" className="btn btn-line">
                بازدید از پردیس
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

        <nav className="cal" aria-label="تقویم کلیدی دانشگاه">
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
              <h2>دانشکده‌ها</h2>
              <p>هر دانشکده، آزمایشگاه یا استودیوی مخصوص خودش را دارد.</p>
            </div>
            <Link href="/afaq-university/faculties/" className="sec-link">
              فهرست کامل دانشکده‌ها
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
                    <p className="fcard-fields">{f.fields.map((p) => p.name).join("، ")}</p>
                    {f.href ? (
                      <Link href={f.href} className="fcard-link">
                        صفحهٔ دانشکده
                      </Link>
                    ) : (
                      <span className="fcard-link" style={{ textDecoration: "none", color: "var(--muted)" }}>
                        در دفترچهٔ پذیرش ۱۴۰۴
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
              <h2>اخبار و رویدادها</h2>
              <p>خبرها، رویدادها و اطلاعیه‌های رسمی دانشگاه.</p>
            </div>
            <Link href="/afaq-university/akhbar/" className="sec-link">
              آرشیو کامل اخبار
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
              <h2>پذیرش ۱۴۰۴، مرحله به مرحله</h2>
              <p style={{ color: "var(--muted)", marginTop: 12 }}>
                پذیرش کارشناسی در پنج مرحلهٔ مشخص انجام می‌شود: از خواندن دفترچه تا انتخاب واحد ترم اول.
                چک‌لیست داوطلب، مسیر را شفاف نگه می‌دارد و پیشرفت شما را ذخیره می‌کند.
              </p>
              <div className="hero-actions">
                <Link href="/afaq-university/ghabul/" className="btn btn-solid">
                  دیدن چک‌لیست پذیرش
                </Link>
                <Link href="/afaq-university/contact/" className="btn btn-line">
                  پرسش از دفتر پذیرش
                </Link>
              </div>
            </div>
            <figure className="figure">
              <img
                src="/img/afaq/graduation.webp"
                alt="مراسم فارغ‌التحصیلی دانشجویان دانشگاه آفاق در سالن همایش"
                width={900}
                height={514}
                loading="lazy"
              />
              <figcaption>مراسم فارغ‌التحصیلی، سالن همایش ساختمان مرکزی</figcaption>
            </figure>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
