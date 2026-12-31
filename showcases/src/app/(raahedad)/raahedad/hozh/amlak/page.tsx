import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { ayatAmlak, checklist, pageMetaMap, rodd } from "@/sites/raahedad/content";
import { SiteFooter, SiteNav } from "@/sites/raahedad/components";

export const metadata: Metadata = pageMetaMap.amlak;

export default function AmlakPage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>حوزهٔ ۰۱</b>
            <span>تمرکز اصلی مؤسسه</span>
          </p>
          <h1>املاک و ثبت اسناد</h1>
          <p className="lead">
            از بازبینی سند پیش از معامله تا اجرای رأی؛ در این حوزه بیشتر پرونده‌ها با یک جلسهٔ
            بازبینی سند آغاز می‌شود، نه با طرح دعوا.
          </p>
        </div>

        <section style={{ borderTop: 0, paddingTop: "clamp(20px,3vw,36px)" }}>
          <div className="u-container">
            <Reveal>
              <article className="hblock">
                <figure className="hb-media">
                  <img
                    src="/img/raahedad/city-mlk.webp"
                    alt="نمای شهری بلوک‌های مسکونی تهران در یک روز روشن"
                    width={900}
                    height={514}
                    loading="lazy"
                  />
                  <figcaption>املاک مسکونی تهران، محدودهٔ پرونده‌های جاری حوزهٔ املاک</figcaption>
                </figure>
                <div>
                  <p>
                    اختلاف ملکی معمولاً دیر شروع می‌شود و دیر تمام می‌شود؛ سند را نمی‌شود عوض کرد،
                    اما می‌شود پیش از امضا دانست چه چیزی در آن هست. به همین دلیل بخش بزرگی از کار
                    این حوزه، بازبینی سند و قیود ثبتی است: ابراء، رهن، متعلقات و کاربری.
                  </p>
                  <p>
                    اگر اختلاف شکل گرفته باشد، مسیر را با برآورد مکتوب پیش می‌بریم: از دادخواست
                    خلع ید تا اختلاف وجوه مشترک یا مشارکت در ساخت. در هر مرحله می‌دانید کجای
                    مسیر هستید و چه هزینه‌ای در پیش است.
                  </p>
                  <ul className="hb-services">
                    <li>
                      <span>۱</span>
                      <span>بازبینی سند و قیود ثبتی پیش از معامله</span>
                    </li>
                    <li>
                      <span>۲</span>
                      <span>تنظیم مبایعه‌نامه و قرارداد مشارکت در ساخت</span>
                    </li>
                    <li>
                      <span>۳</span>
                      <span>دعاوی خلع ید و اختلاف در وجوه مشترک</span>
                    </li>
                    <li>
                      <span>۴</span>
                      <span>سرقفلی و اجارهٔ محل کسب</span>
                    </li>
                  </ul>
                  <div style={{ marginTop: 18 }}>
                    <Link href="/raahedad/moshavere/" className="btn btn-line">
                      بازبینی سند پیش از معامله
                    </Link>
                  </div>
                </div>
              </article>
            </Reveal>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">۰۱</span>
              <h2>مواد مرتبط</h2>
            </div>
            <div className="ayat-wrap">
              {ayatAmlak.map((a) => (
                <figure key={a.cite} className="ayat">
                  <blockquote>{a.text}</blockquote>
                  <cite>— {a.cite}</cite>
                  <p className="ayat-note">{a.note}</p>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">۰۲</span>
              <h2>روند پرونده در راهِ داد</h2>
            </div>
            <ol className="rodd">
              {rodd.map((s) => (
                <li key={s.num}>
                  <span className="step-num">{s.num}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">۰۳</span>
              <h2>{checklist.amlak.title}</h2>
            </div>
            <ul className="checklist">
              {checklist.amlak.items.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>سندی برای بازبینی دارید</h2>
              <p>جلسهٔ نخست را رزرو کنید و نسخهٔ سند و صفحهٔ اول دفترچه را بیاورید.</p>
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
