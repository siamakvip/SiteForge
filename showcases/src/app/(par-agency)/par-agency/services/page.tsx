import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { toFa } from "@/lib/fa";
import { pageMetaMap, refusals, services, steps } from "@/sites/par-agency/content";
import { SiteFooter, SiteNav } from "@/sites/par-agency/components";

export const metadata: Metadata = pageMetaMap.services;

export default function ServicesPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>خدمات</h1>
          <p className="lead">
            چهار خدمت، همه حول یک ایدهٔ واحد. چیزی که نمی‌فروشیم: «پکیج محتوا» بدون ایده، و
            مشاورهٔ بی‌پایان.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingTop: 0 }}>
          <div className="svc-index">
            {services.map((s, i) => (
              <Reveal key={s.title} delay={i * 50}>
                <div className="svc-row">
                  <span className="svc-num">{toFa(String(i + 1).padStart(2, "0"))}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="process-band">
          <div className="u-container">
            <div className="sec-head">
              <h2>روند پنج‌قدمی</h2>
              <span className="sec-link">هیچ قدمی را نمی‌پرانیم؛ بیشترین وقت، قدم اول است</span>
            </div>
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 40}>
                <div className="step">
                  <span className="step-num">{toFa(String(i + 1).padStart(2, "0"))}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>به این‌ها «نه» می‌گوییم</h2>
          </div>
          <div className="refusal">
            <ul>
              {refusals.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
          <p className="fine-note">
            رد کردن هم یک جواب است؛ با یک ایمیل کوتاه و بدون تعارف. وقت هر دو طرف حفظ می‌شود.
          </p>
          <Link href="/par-agency/brief/" className="btn btn-solid" style={{ marginTop: 26 }}>
            فرم برویف
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
