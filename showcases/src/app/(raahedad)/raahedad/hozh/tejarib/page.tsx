import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { ayatTejarib, checklist, pageMetaMap, rodd } from "@/sites/raahedad/content";
import { SiteFooter, SiteNav } from "@/sites/raahedad/components";

export const metadata: Metadata = pageMetaMap.tejarib;

export default function TejaribPage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>حوزهٔ ۰۲</b>
            <span>تمرکز اصلی مؤسسه</span>
          </p>
          <h1>قراردادهای تجاری</h1>
          <p className="lead">
            قراردادی که بندهایش عدد ندارد، در روز اختلاف به مذاکرهٔ دوباره بدل می‌شود؛ کار این
            حوزه نوشتن سندهایی است که مسیر اختلاف را از پیش روشن می‌کنند.
          </p>
        </div>

        <section style={{ borderTop: 0, paddingTop: "clamp(20px,3vw,36px)" }}>
          <div className="u-container">
            <Reveal>
              <article className="hblock flip">
                <div>
                  <p>
                    بیشتر قراردادهای تجاری تا روز تحویل خوب کار می‌کنند؛ تفاوت در روزی آشکار می‌شود
                    که یکی از طرف‌ها تعهدش را کسری انجام می‌دهد. آن روز، تنها چیزی که پاسخ می‌دهد
                    بندهای مکتوب است: عدد خسارت، مهلت اعلام، مرجع رسیدگی.
                  </p>
                  <p>
                    برای همین، تنظیم قرارداد در این حوزه همیشه با ضمیمهٔ فنی و تقویم پرداخت
                    نوشته می‌شود؛ اگر لازم باشد، بند داوری هم پیشنهاد می‌کنیم تا رسیدگی کوتاه‌تر
                    از دادگاه باشد.
                  </p>
                  <ul className="hb-services">
                    <li>
                      <span>۱</span>
                      <span>تنظیم قراردادهای فروش، تأمین و نمایندگی</span>
                    </li>
                    <li>
                      <span>۲</span>
                      <span>انتقال سهم و موافقت‌نامهٔ سهام‌داران</span>
                    </li>
                    <li>
                      <span>۳</span>
                      <span>مطالبات تجاری و رسیدگی به چک برگشتی</span>
                    </li>
                    <li>
                      <span>۴</span>
                      <span>ادغام، تغییر ساختار و انحلال شرکت‌ها</span>
                    </li>
                  </ul>
                  <div style={{ marginTop: 18 }}>
                    <Link href="/raahedad/moshavere/" className="btn btn-line">
                      بازبینی قرارداد پیش از امضا
                    </Link>
                  </div>
                </div>
                <figure className="hb-media">
                  <img
                    src="/img/raahedad/archive.webp"
                    alt="قفسهٔ بایگانی پوشه‌های قرارداد و مدارک حقوقی"
                    width={900}
                    height={675}
                    loading="lazy"
                  />
                  <figcaption>بایگانی قراردادهای مؤسسه، طبقهٔ دوم</figcaption>
                </figure>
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
              {ayatTejarib.map((a) => (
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
              <h2>{checklist.tejarib.title}</h2>
            </div>
            <ul className="checklist">
              {checklist.tejarib.items.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>قراردادی برای بازبینی دارید</h2>
              <p>جلسهٔ نخست را رزرو کنید؛ متن و ضمیمه‌ها را تا ده صفحه بدون هزینه می‌خوانیم.</p>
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
