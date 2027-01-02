import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import {
  brand,
  hero,
  stats,
  intro,
  lookbook,
  transparency,
  atelierBlock,
  newsletter,
  pageMetaMap,
  productBySlug,
  priceFa,
  type Product,
} from "@/sites/avijeh/content.en";
import { SiteNav, SiteFooter, NewsletterForm } from "@/sites/avijeh/components.en";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.home,
  lang: "en",
  ogImage: hero.image.src,
});

function BreakdownBox({ p }: { p: Product }) {
  const fabricPct = Math.round((p.fabric / p.price) * 100);
  const sewPct = 100 - fabricPct;
  return (
    <div className="bk" style={{ marginTop: 22 }}>
      <div className="bk-head">
        <b>{p.name}</b>
        <span className="note-line">Autumn 2025</span>
      </div>
      <div className="bk-row">
        <span>Fabric</span>
        <span className="bk-track">
          <span className="bk-fill" style={{ width: `${fabricPct}%`, background: "var(--accent)" }} />
        </span>
        <span className="amt">{priceFa(p.fabric)}</span>
      </div>
      <div className="bk-row">
        <span>Stitching</span>
        <span className="bk-track">
          <span className="bk-fill" style={{ width: `${sewPct}%`, background: "var(--ink)" }} />
        </span>
        <span className="amt">{priceFa(p.sew)}</span>
      </div>
      <div className="bk-total">
        <span>{`Final price — ${fabricPct}% fabric, ${sewPct}% stitching`}</span>
        <b>{priceFa(p.price)}</b>
      </div>
    </div>
  );
}

export default function HomePage() {
  const example = productBySlug(transparency.exampleSlug)!;

  return (
    <>
      <SiteNav />
      <main>
        <section className="hero-camp" aria-label={hero.kicker}>
          <img
            className="hero-camp-img"
            src={hero.image.src}
            alt={hero.image.alt}
            width={hero.image.width}
            height={hero.image.height}
          />
          <div className="hero-panel">
            <span className="kicker">{hero.kicker}</span>
            <h1 className="mega">
              {hero.mega1}
              <br />
              {hero.mega2}
            </h1>
            <p className="lead">{hero.lead}</p>
            <div className="hero-cta">
              <Link href="/en/avijeh/shop/" className="btn btn-solid">
                Browse the shop
              </Link>
              <Link href="/en/avijeh/brand/" className="btn btn-line">
                How pricing works
              </Link>
            </div>
            <div className="hero-meta">
              {hero.meta.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
          </div>
        </section>

        <section className="u-container">
          <h2>{intro.title}</h2>
          <p className="lead" style={{ marginTop: 12 }}>
            {intro.text}
          </p>
          <div className="stats" style={{ marginTop: "clamp(28px, 4vw, 48px)" }}>
            {stats.map((s) => (
              <div className="stat" key={s.label}>
                <b>{s.num}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>{lookbook.head}</h2>
            <Link href="/en/avijeh/shop/" style={{ color: "var(--accent)", fontSize: 14, textDecoration: "none" }}>
              All designs
            </Link>
          </div>
          <div className="lb-grid">
            <Reveal className="lb-a">
              <figure className="lb-item">
                <img src="/img/avijeh/look-palta.webp" alt="Pomegranate wool coat, full view on a model" width={900} height={675} />
                <span className="lb-num">01 — Coat</span>
                <figcaption className="lb-cap">
                  <b>Two-Pocket Wool Coat</b>
                  <span>{priceFa(2480000)}</span>
                  <Link href="/en/avijeh/shop/palta-pashmi/">View the design</Link>
                </figcaption>
              </figure>
            </Reveal>
            <div className="lb-aside">
              <h3>{lookbook.asideTitle}</h3>
              <p className="lead" style={{ marginTop: 10 }}>
                {lookbook.asideText}
              </p>
              <Link href="/en/avijeh/shop/" className="btn btn-line" style={{ marginTop: 22 }}>
                The autumn shop
              </Link>
            </div>
            <Reveal className="lb-b">
              <figure className="lb-item">
                <img src="/img/avijeh/look-pirahan.webp" alt="Bone open-collar linen shirt on a model" width={900} height={675} loading="lazy" />
                <span className="lb-num">02 — Shirt</span>
                <figcaption className="lb-cap">
                  <b>Open-Collar Linen Shirt</b>
                  <span>{priceFa(890000)}</span>
                  <Link href="/en/avijeh/shop/pirahan-katan/">View the design</Link>
                </figcaption>
              </figure>
            </Reveal>
            <Reveal className="lb-c">
              <figure className="lb-item">
                <img src="/img/avijeh/look-shalvar.webp" alt="Wide pleated cloud-weave trousers on a model" width={900} height={675} loading="lazy" />
                <span className="lb-num">03 — Trousers</span>
                <figcaption className="lb-cap">
                  <b>Pleated Cloud-Weave Trousers</b>
                  <span>{priceFa(1150000)}</span>
                  <Link href="/en/avijeh/shop/">In the shop</Link>
                </figcaption>
              </figure>
            </Reveal>
          </div>
        </section>

        <section className="u-container">
          <div className="tp-grid">
            <div>
              <h2>{transparency.head}</h2>
              <p className="lead" style={{ marginTop: 12 }}>
                {transparency.text}
              </p>
              <BreakdownBox p={example} />
              <Link href="/en/avijeh/brand/" className="btn-quiet" style={{ marginTop: 18, display: "inline-block" }}>
                {transparency.link}
              </Link>
            </div>
            <figure className="tp-fig">
              <img
                src="/img/avijeh/fabric-detail.webp"
                alt="Close-up of Kashan wool cloth before cutting"
                width={900}
                height={675}
                loading="lazy"
              />
              <figcaption>Kashan merino before the cut; every bolt carries its own design number.</figcaption>
            </figure>
          </div>
        </section>

        <section className="u-container">
          <div className="at-grid">
            <figure className="at-fig">
              <img
                src="/img/avijeh/atelier.webp"
                alt="Cutting table and industrial machine inside the Avijeh atelier"
                width={900}
                height={514}
                loading="lazy"
              />
            </figure>
            <div>
              <h2>{atelierBlock.head}</h2>
              <p className="lead" style={{ marginTop: 12 }}>
                {atelierBlock.text}
              </p>
              <p className="at-note">{atelierBlock.fabricNote}</p>
              <Link href="/en/avijeh/contact/" className="btn btn-line" style={{ marginTop: 22 }}>
                Atelier address & hours
              </Link>
            </div>
          </div>
        </section>

        <section className="nl">
          <div className="u-container nl-grid">
            <div>
              <h2>{newsletter.head}</h2>
              <p className="lead" style={{ marginTop: 10 }}>
                {newsletter.text}
              </p>
            </div>
            <NewsletterForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
