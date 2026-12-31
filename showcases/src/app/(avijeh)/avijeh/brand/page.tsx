import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { toFa } from "@/lib/fa";
import { pageMeta } from "@/lib/seo";
import {
  brand,
  brandPage,
  pageMetaMap,
  productBySlug,
  priceFa,
} from "@/sites/avijeh/content";
import { SiteNav, SiteFooter } from "@/sites/avijeh/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  ...pageMetaMap.brand,
  lang: "fa",
});

export default function BrandPage() {
  const example = productBySlug("palta-pashmi")!;
  const fabricPct = Math.round((example.fabric / example.price) * 100);
  const sewPct = 100 - fabricPct;

  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>{brandPage.head}</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            {brandPage.lead}
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingTop: 0 }}>
          <div className="at-grid">
            <div>
              {brandPage.paragraphs.map((t, i) => (
                <p key={i} style={{ marginBottom: 14 }}>
                  {t}
                </p>
              ))}
            </div>
            <figure className="at-fig">
              <img
                src="/img/avijeh/atelier.webp"
                alt="آتلیهٔ آویژه؛ میز برش، چرخ صنعتی و اتاق پارچه"
                width={900}
                height={514}
                loading="lazy"
              />
              <figcaption style={{ paddingTop: 10, fontSize: 12.5, color: "var(--muted)" }}>
                آتلیهٔ تهران: دو میز برش، دو چرخ صنعتی، و اتاق پارچهٔ کاشان.
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>چهار تصمیم ثابت</h2>
          </div>
          <div className="pr-grid">
            {brandPage.principles.map((pr, i) => (
              <Reveal key={pr.num} delay={i * 60}>
                <div className="pr-item">
                  <span className="num">{pr.num}</span>
                  <h3>{pr.title}</h3>
                  <p>{pr.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="tp-grid">
            <div>
              <h2>{brandPage.priceTable.head}</h2>
              <div className="bk" style={{ marginTop: 20 }}>
                <div className="bk-row">
                  <span>پارچه</span>
                  <span className="bk-track">
                    <span className="bk-fill" style={{ width: `${fabricPct}%`, background: "var(--accent)" }} />
                  </span>
                  <span className="amt">{priceFa(brandPage.priceTable.rows[0][1])}</span>
                </div>
                <div className="bk-row">
                  <span>دوخت</span>
                  <span className="bk-track">
                    <span className="bk-fill" style={{ width: `${sewPct}%`, background: "var(--ink)" }} />
                  </span>
                  <span className="amt">{priceFa(brandPage.priceTable.rows[1][1])}</span>
                </div>
                <div className="bk-total">
                  <span>
                    جمع — {toFa(fabricPct)}٪ پارچه، {toFa(sewPct)}٪ دوخت
                  </span>
                  <b>{priceFa(example.price)}</b>
                </div>
              </div>
              <p className="table-note" style={{ marginTop: 12 }}>
                {brandPage.priceTable.note}
              </p>
              <Link
                href="/avijeh/shop/palta-pashmi/"
                className="btn-quiet"
                style={{ marginTop: 16, display: "inline-block" }}
              >
                برگ محصول همین پالتو
              </Link>
            </div>
            <figure className="tp-fig">
              <img
                src="/img/avijeh/fabric-detail.webp"
                alt="نزدیک‌نمایی بافت پشم کاشان با حاشیهٔ گره‌ای"
                width={900}
                height={675}
                loading="lazy"
              />
              <figcaption>
                سهم پارچه همان فاکتور کارگاه کاشان است؛ ما فقط آن را شفاف می‌نویسیم.
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>فصل‌های سپری‌شده</h2>
          </div>
          <div className="season-list">
            {brandPage.seasons.map((s) => (
              <div className="season-row" key={s.name}>
                <b>{s.name}</b>
                <span>{s.note}</span>
              </div>
            ))}
          </div>
          <div className="quote-block" style={{ marginTop: "clamp(36px, 6vw, 64px)" }}>
            <Reveal>
              <blockquote>
                {brandPage.quote.text}
                <cite>— {brandPage.quote.cite}</cite>
              </blockquote>
            </Reveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
