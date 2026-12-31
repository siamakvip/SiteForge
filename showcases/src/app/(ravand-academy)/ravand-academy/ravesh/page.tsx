import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { method, noPromise, pageMetaMap } from "@/sites/ravand-academy/content";
import { SiteFooter, SiteNav } from "@/sites/ravand-academy/components";

export const metadata: Metadata = pageMeta({
  site: "آکادمی رَوَند",
  ...pageMetaMap.ravesh,
  lang: "fa",
});

export default function RaveshPage() {
  return (
    <>
      <SiteNav />
      <main>
        <header className="u-container page-head">
          <p className="kicker">روش رَوَند</p>
          <h1>چهار گام، بدون تعارف</h1>
          <p className="lead">
            هر دورهٔ رَوَند با همین چهار گام جلو می‌رود؛ چیزی پنهان نیست و چیزی اضافه نمی‌شود.
            اگر این روش با شیوهٔ یادگیری شما نمی‌سازد، بهتر است همین‌جا بدانید تا هزینهٔ شما
            و وقت مدرس تلف نشود.
          </p>
        </header>

        <section style={{ paddingBottom: "clamp(28px, 4vw, 44px)" }}>
          <div className="u-container steps">
            {method.map((s) => (
              <div className="step" key={s.num}>
                <span className="step-num" aria-hidden="true">
                  {s.num}
                </span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={{ paddingTop: 0, paddingBottom: "clamp(28px, 4vw, 44px)" }}>
          <div className="u-container band-figure">
            <figure>
              <img
                src="/img/ravand/live-session.webp"
                alt="جلسهٔ زندهٔ دوهفتگی؛ شاگردان و مدرس دور یک میز با پرونده‌های باز"
                width={900}
                height={675}
                loading="lazy"
              />
              <figcaption>گام چهارم در عمل: جلسهٔ زندهٔ دوهفتگی مسیر داده</figcaption>
            </figure>
            <div>
              <h2>چرا جلسهٔ زندهٔ دوهفتگی و نه هفتگی؟</h2>
              <p className="lead" style={{ marginTop: 10 }}>
                چون میان دو جلسه، تکلیف و بازخورد زمان پیدا می‌کند تا معلوم شود. جلسهٔ زنده روی
                همین تکلیف‌ها و پرسش‌های واقعی شما می‌چرخد، نه روی درس‌نامه‌ای از پیش نوشته‌شده.
              </p>
              <p style={{ marginTop: 12, fontSize: 14, color: "var(--muted)" }}>
                کسی که جلسه را از دست بدهد، ضبطش را می‌بیند و تکلیف‌اش را با یک هفته تأخیر
                می‌دهد؛ ریتم نمی‌شکند.
              </p>
            </div>
          </div>
        </section>

        <section style={{ paddingTop: 0, paddingBottom: "clamp(28px, 4vw, 44px)" }}>
          <div className="u-container">
            <div className="honest">
              <h3>چه چیزی وعده نمی‌دهیم</h3>
              <ul>
                {noPromise.map((n) => (
                  <li key={n.slice(0, 18)}>{n}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section style={{ paddingTop: 0, paddingBottom: "clamp(40px, 7vw, 84px)" }}>
          <div className="u-container">
            <div className="cta-band">
              <div>
                <h2>روش ما به شما نزدیک است؟</h2>
                <p>سیلابس هر دوره را بخوانید یا برای انتخاب مسیر، بیست دقیقه با ما حرف بزنید.</p>
              </div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <Link href="/ravand-academy/courses/" className="btn btn-line">
                  دیدن دوره‌ها
                </Link>
                <Link href="/ravand-academy/contact/" className="btn btn-solid">
                  مشاورهٔ مسیر
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
