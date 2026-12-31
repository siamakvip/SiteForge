import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { toFa } from "@/lib/fa";
import { Reveal } from "@/lib/ui";
import { coaches } from "@/sites/harakaat/content";
import { SiteFooter, SiteNav } from "@/sites/harakaat/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو حرکت",
  title: "مربی‌ها",
  description:
    "چهار مربی استودیو حرکت و کلاس‌هایی که هر یک برگزار می‌کند؛ مدرک‌ها هر دو سال بازبینی می‌شوند.",
  lang: "fa",
});

export default function CoachesPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container no-line">
          <h1>مربی‌ها</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            چهار مربی، هر کلاس با مربی ثابتش. مدرک‌ها هر دو سال بازبینی می‌شوند و هر مربی فقط
            کلاس‌های حوزهٔ خودش را می‌راند.
          </p>
        </section>

        <section className="u-container no-line">
          <figure className="fig" style={{ maxWidth: 640 }}>
            <img
              src="/img/harakaat/coach-mobility.webp"
              alt="مربی در حال اجرای حرکت کشش لگن روی مت، از پهلو در نور کم"
              loading="lazy"
              width={900}
              height={675}
            />
            <figcaption>کار فعال روی دامنهٔ لگن در کلاس موبیلیتی فلو، سالن دو</figcaption>
          </figure>
        </section>

        <section className="u-container">
          {coaches.map((c, i) => (
            <Reveal key={c.id} delay={i * 40}>
              <div className="coach-row">
                <span className="crow-idx">{toFa(String(i + 1).padStart(2, "0"))}</span>
                <div>
                  <p className="coach-name">{c.name}</p>
                  <p className="coach-field">{c.field}</p>
                  <p className="coach-certs">{c.certs.join(" · ")}</p>
                  <p className="coach-certs">کلاس‌ها: {c.teaches.join(" و ")}</p>
                </div>
                <p className="coach-note">{c.note}</p>
                <span className="coach-since">از {c.since}</span>
              </div>
            </Reveal>
          ))}
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>کلاس مناسب خود را پیدا کنید</h2>
            <p className="lead" style={{ marginTop: 10 }}>
              اگر نمی‌دانید از کجا شروع کنید، در جلسهٔ آزمایشی مربی سطح و سابقهٔ شما را بررسی
              می‌کند و یک کلاس پیشنهاد می‌دهد.
            </p>
            <div className="hero-cta">
              <a href="/harakaat/contact/" className="btn btn-solid">
                ثبت جلسهٔ آزمایشی
              </a>
              <a href="/harakaat/schedule/" className="btn btn-line">
                دیدن برنامهٔ هفتگی
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
