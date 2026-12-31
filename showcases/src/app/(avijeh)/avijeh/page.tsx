import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { toFa } from "@/lib/fa";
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
} from "@/sites/avijeh/content";
import { SiteNav, SiteFooter, NewsletterForm } from "@/sites/avijeh/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.home,
  lang: "fa",
  ogImage: hero.image.src,
});

function BreakdownBox({ p }: { p: Product }) {
  const fabricPct = Math.round((p.fabric / p.price) * 100);
  const sewPct = 100 - fabricPct;
  return (
    <div className="bk" style={{ marginTop: 22 }}>
      <div className="bk-head">
        <b>{p.name}</b>
        <span className="note-line">پاییز ۱۴۰۴</span>
      </div>
      <div className="bk-row">
        <span>پارچه</span>
        <span className="bk-track">
          <span className="bk-fill" style={{ width: `${fabricPct}%`, background: "var(--accent)" }} />
        </span>
        <span className="amt">{priceFa(p.fabric)}</span>
      </div>
      <div className="bk-row">
        <span>دوخت</span>
        <span className="bk-track">
          <span className="bk-fill" style={{ width: `${sewPct}%`, background: "var(--ink)" }} />
        </span>
        <span className="amt">{priceFa(p.sew)}</span>
      </div>
      <div className="bk-total">
        <span>قیمت نهایی — {toFa(fabricPct)}٪ پارچه، {toFa(sewPct)}٪ دوخت</span>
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
              <Link href="/avijeh/shop/" className="btn btn-solid">
                دیدن فروشگاه
              </Link>
              <Link href="/avijeh/brand/" className="btn btn-line">
                رویکرد قیمت‌گذاری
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
            <Link href="/avijeh/shop/" style={{ color: "var(--accent)", fontSize: 14, textDecoration: "none" }}>
              همهٔ طرح‌ها
            </Link>
          </div>
          <div className="lb-grid">
            <Reveal className="lb-a">
              <figure className="lb-item">
                <img src="/img/avijeh/look-palta.webp" alt="پالتو پشمی اناری، نمای کامل روی مدل" width={900} height={675} />
                <span className="lb-num">۰۱ — پالتو</span>
                <figcaption className="lb-cap">
                  <b>پالتو پشمی دو‌جیب</b>
                  <span>{priceFa(2480000)}</span>
                  <Link href="/avijeh/shop/palta-pashmi/">جزئیات طرح</Link>
                </figcaption>
              </figure>
            </Reveal>
            <div className="lb-aside">
              <h3>{lookbook.asideTitle}</h3>
              <p className="lead" style={{ marginTop: 10 }}>
                {lookbook.asideText}
              </p>
              <Link href="/avijeh/shop/" className="btn btn-line" style={{ marginTop: 22 }}>
                فروشگاه پاییز
              </Link>
            </div>
            <Reveal className="lb-b">
              <figure className="lb-item">
                <img src="/img/avijeh/look-pirahan.webp" alt="پیراهن کتان استخوانی با یقهٔ باز روی مدل" width={900} height={675} loading="lazy" />
                <span className="lb-num">۰۲ — پیراهن</span>
                <figcaption className="lb-cap">
                  <b>پیراهن کتان یقه‌باز</b>
                  <span>{priceFa(890000)}</span>
                  <Link href="/avijeh/shop/pirahan-katan/">جزئیات طرح</Link>
                </figcaption>
              </figure>
            </Reveal>
            <Reveal className="lb-c">
              <figure className="lb-item">
                <img src="/img/avijeh/look-shalvar.webp" alt="شلوار ابری گشاد با چین جلو روی مدل" width={900} height={675} loading="lazy" />
                <span className="lb-num">۰۳ — شلوار</span>
                <figcaption className="lb-cap">
                  <b>شلوار ابری پُردرز</b>
                  <span>{priceFa(1150000)}</span>
                  <Link href="/avijeh/shop/">در فروشگاه</Link>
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
              <Link href="/avijeh/brand/" className="btn-quiet" style={{ marginTop: 18, display: "inline-block" }}>
                {transparency.link}
              </Link>
            </div>
            <figure className="tp-fig">
              <img
                src="/img/avijeh/fabric-detail.webp"
                alt="بافت نزدیک پارچهٔ پشمی کاشان پیش از برش"
                width={900}
                height={675}
                loading="lazy"
              />
              <figcaption>پشم مرینوی کاشان پیش از برش؛ هر بوم شمارهٔ طرح خودش را دارد.</figcaption>
            </figure>
          </div>
        </section>

        <section className="u-container">
          <div className="at-grid">
            <figure className="at-fig">
              <img
                src="/img/avijeh/atelier.webp"
                alt="میز برش و چرخ صنعتی در آتلیهٔ آویژه"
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
              <Link href="/avijeh/contact/" className="btn btn-line" style={{ marginTop: 22 }}>
                نشانی و ساعت آتلیه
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
