import type { Metadata } from "next";
import Link from "next/link";
import { toFa } from "@/lib/fa";
import { Reveal } from "@/lib/ui";
import {
  ayatHome,
  maqalat,
  pageMetaMap,
  vokala,
} from "@/sites/raahedad/content";
import { HozehBlocks, Hero, SiteFooter, SiteNav } from "@/sites/raahedad/components";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <Hero />

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">۰۱</span>
              <h2>دو حوزهٔ تمرکز اصلی</h2>
              <Link href="/raahedad/hozh-ha/" className="sec-side text-link">
                همهٔ شش حوزه
              </Link>
            </div>
            <HozehBlocks />
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">۰۲</span>
              <h2>ماده‌ای که کار ما از آن آغاز می‌شود</h2>
            </div>
            <Reveal>
              <figure className="ayat ayat-single">
                <blockquote>{ayatHome.text}</blockquote>
                <cite>— {ayatHome.cite}</cite>
                <p className="ayat-note">{ayatHome.note}</p>
              </figure>
            </Reveal>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">۰۳</span>
              <h2>وکلای مؤسسه</h2>
              <Link href="/raahedad/vokala/" className="sec-side text-link">
                فهرست کامل با شمارهٔ پروانه
              </Link>
            </div>
            <p className="lead" style={{ marginBottom: 22 }}>
              {toFa(vokala.length)} وکیل در {toFa(6)} حوزه؛ سه وکیلِ با سابقه‌تر، از این قرارند:
            </p>
            {[...vokala]
              .sort((a, b) => b.exp - a.exp)
              .slice(0, 3)
              .map((v) => (
                <div key={v.name} className="mini-row">
                  <span className="mr-name">{v.name}</span>
                  <span className="mr-field">{v.field}</span>
                  <span className="mr-exp">{toFa(v.exp)} سال سابقه</span>
                </div>
              ))}
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">۰۴</span>
              <h2>تازه‌ترین یادداشت‌ها</h2>
              <Link href="/raahedad/maqalat/" className="sec-side text-link">
                همهٔ یادداشت‌ها
              </Link>
            </div>
            {maqalat.slice(0, 2).map((m) =>
              m.href ? (
                <Link key={m.id} href={m.href} className="art-row">
                  <span className="art-date">{m.date}</span>
                  <span className="art-body">
                    <span className="art-title">{m.title}</span>
                    <span className="art-sum">{m.summary}</span>
                  </span>
                  <span className="art-tag">{m.hozeh}</span>
                </Link>
              ) : (
                <div key={m.id} className="art-row">
                  <span className="art-date">{m.date}</span>
                  <span className="art-body">
                    <span className="art-title">{m.title}</span>
                    <span className="art-sum">{m.summary}</span>
                  </span>
                  <span className="art-tag">{m.hozeh}</span>
                </div>
              ),
            )}
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>برای شروع، یک جلسهٔ نخست رزرو کنید</h2>
              <p>چهل‌وپنج دقیقه، با برآورد مکتوب هزینهٔ بستهٔ دعوی؛ پیش از هر تصمیم.</p>
            </div>
            <Link href="/raahedad/moshavere/" className="btn btn-solid">
              رزرو جلسهٔ نخست
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
