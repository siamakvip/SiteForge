import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { toFa } from "@/lib/fa";
import {
  branches,
  brand,
  dishes,
  faPrice,
  hero,
  homePreviewIds,
  pageMetaMap,
  reserveTeaser,
  saturdayDish,
  storyTeaser,
} from "@/sites/mehr-namak/content";
import { BranchStatus, SaturdayBand, SiteFooter, SiteNav } from "@/sites/mehr-namak/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.home,
  lang: "fa",
  ogImage: hero.image.src,
});

export default function MehrNamakHomePage() {
  const preview = homePreviewIds
    .map((id) => dishes.find((d) => d.id === id))
    .filter((d): d is (typeof dishes)[number] => Boolean(d));

  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container hero">
          <div className="hero-copy">
            <h1>
              {hero.title[0]}
              <br />
              {hero.title[1]}
            </h1>
            <p className="lead">{hero.lead}</p>
            <div className="hero-meta">
              {hero.meta.map((m) => (
                <span key={m}>{toFa(m)}</span>
              ))}
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 30, flexWrap: "wrap" }}>
              {hero.buttons.map((b) => (
                <Link key={b.href} href={b.href} className={b.kind === "solid" ? "btn btn-solid" : "btn btn-line"}>
                  {b.label}
                </Link>
              ))}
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

        <div className="u-container" style={{ paddingBottom: 26 }}>
          <span className="hero-note">{hero.note}</span>
        </div>

        <SaturdayBand />

        <section className="u-container">
          <div className="sec-head">
            <h2>منوی کوتاه</h2>
            <Link href="/mehr-namak/menu/" className="sec-link">
              منوی کامل و جست‌وجو — {toFa(18)} غذا
            </Link>
          </div>
          <div className="menu-cols">
            {preview.map((d) => (
              <div className="mi" key={d.id}>
                <div className="mi-line">
                  <span className="mi-name">
                    {d.href ? <Link href={d.href}>{d.name}</Link> : d.name}
                  </span>
                  <span className="mi-dots" aria-hidden="true" />
                  <span className="mi-price">{faPrice(d.price)}</span>
                </div>
                <div className="mi-sub">
                  <span className="mi-desc">{d.desc}</span>
                  {d.badge ? (
                    <span className={d.badge === "تند" ? "badge badge-hot" : "badge badge-nut"}>{d.badge}</span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="teaser">
            <figure>
              <img
                src={storyTeaser.image.src}
                alt={storyTeaser.image.alt}
                width={storyTeaser.image.width}
                height={storyTeaser.image.height}
                loading="lazy"
              />
            </figure>
            <div>
              <h2>{storyTeaser.title}</h2>
              <p className="lead" style={{ marginTop: 12 }}>
                {storyTeaser.text}
              </p>
              <Link href={storyTeaser.href} className="btn btn-line" style={{ marginTop: 22 }}>
                قصهٔ سه نسل
              </Link>
            </div>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>دو شعبه، یک آشپزخانه</h2>
            <Link href="/mehr-namak/branches/" className="sec-link">
              ساعت کاری و ظرفیت
            </Link>
          </div>
          <div className="branch-cards">
            {branches.map((b) => (
              <div className="b-card" key={b.id}>
                <h3>{b.name}</h3>
                <p className="b-blurb">{b.blurb}</p>
                <BranchStatus b={b} />
                <p className="b-addr">
                  <span className="b-label">نشانی</span>
                  {b.address}
                </p>
                <p className="b-hours-line">
                  {b.hours.map((r) => `${r.label} ${r.span}`).join("؛ ")}
                </p>
                <p className="b-hours-line">
                  تلفن: <a href={`tel:${b.phoneTel}`} dir="ltr">{b.phoneDisplay}</a>
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container" style={{ paddingBottom: "clamp(48px, 8vw, 96px)" }}>
          <div className="cta-strip">
            <div>
              <h2>{reserveTeaser.title}</h2>
              <p>{reserveTeaser.text}</p>
            </div>
            <Link href={reserveTeaser.href} className="btn btn-solid">
              {reserveTeaser.cta}
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
