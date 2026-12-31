import type { Metadata } from "next";
import Link from "next/link";
import { toFa } from "@/lib/fa";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { instructors, pageMetaMap } from "@/sites/ravand-academy/content";
import { SiteFooter, SiteNav } from "@/sites/ravand-academy/components";

export const metadata: Metadata = pageMeta({
  site: "آکادمی رَوَند",
  ...pageMetaMap.ostadanha,
  lang: "fa",
});

export default function OstandanhaPage() {
  return (
    <>
      <SiteNav />
      <main>
        <header className="u-container page-head">
          <p className="kicker">
            <b>{toFa(instructors.length)}</b> مدرس، همه همکار ثابت
          </p>
          <h1>استادان رَوَند</h1>
          <p className="lead">
            پنج نفر، همه از دل همان کارهایی که تدریس می‌کنند. هیچ‌کس در رَوَند «فقط مدرس» نیست؛
            همگی هم‌بنیان‌گذار یا همکار ثابت با سابقهٔ عملی‌اند و هر فصل در جلسهٔ نقد سیلابس،
            سیلابس خودشان را هم نقد می‌کنند.
          </p>
        </header>

        <section style={{ paddingBottom: "clamp(28px, 4vw, 44px)" }}>
          <div className="u-container band-figure">
            <figure>
              <img
                src="/img/ravand/mentor-desk.webp"
                alt="میز مدرس‌ها با پروندهٔ تکلیف‌ها و یادداشت‌های جلسهٔ نقد سیلابس"
                width={900}
                height={675}
                loading="lazy"
              />
              <figcaption>اتاق مدرس‌ها، پیش از جلسهٔ نقد سیلابس بهار ۱۴۰۴</figcaption>
            </figure>
            <div>
              <h2>چه کسی در رَوَند درس می‌دهد؟</h2>
              <p className="lead" style={{ marginTop: 10 }}>
                کسی که سال‌ها همان کار را کرده، می‌تواند تکلیف شما را با مثال واقعی جواب دهد.
                بنابراین مدرس‌های رَوَند از تیم‌های پخش، پرداخت، ناشران و استارتاپ‌ها آمده‌اند و
                کنار تدریس، همان کار را ادامه می‌دهند.
              </p>
              <p style={{ marginTop: 12, fontSize: 14, color: "var(--muted)" }}>
                برای همین است که بازخورد تکلیف‌ها خط‌به‌خط است: مدرسی که هفت سال گزارش مدیریتی
                نوشته، می‌داند مدیر واقعاً چه می‌پرسد.
              </p>
            </div>
          </div>
        </section>

        <section style={{ paddingTop: 0 }}>
          <div className="u-container">
            <div className="inst-list">
              {instructors.map((i, idx) => (
                <Reveal key={i.id} delay={idx * 50}>
                  <article className="inst-row">
                    <span className="inst-row-num" aria-hidden="true">
                      {toFa(idx + 1)}
                    </span>
                    <div>
                      <h2 className="inst-name" style={{ fontSize: "1.25rem" }}>
                        {i.name}
                      </h2>
                      <p className="inst-role">{i.role}</p>
                    </div>
                    <div className="inst-third">
                      <p className="inst-bio">{i.bio}</p>
                      <p className="inst-teach">
                        <b>تدریس در رَوَند: </b>
                        {i.teaches.join("، ")}
                      </p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>

            <div className="cta-band" style={{ marginTop: "clamp(28px, 5vw, 52px)" }}>
              <div>
                <h2>می‌خواهید با ما درس بدهید؟</h2>
                <p>هر بهار یک جای خالی در تیم مدرس‌ها باز می‌شود؛ از طریق صفحهٔ مشاورهٔ مسیر پیام بدهید.</p>
              </div>
              <Link href="/ravand-academy/contact/" className="btn btn-line">
                پیام به رَوَند
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
