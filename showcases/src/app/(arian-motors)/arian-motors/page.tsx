import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { cars, featuredIds, pageMetaMap, services, steps } from "@/sites/arian-motors/content";
import { CarRow, CtaBand, HomeHero, SiteFooter, SiteNav } from "@/sites/arian-motors/components";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  const featured = featuredIds
    .map((id) => cars.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <>
      <SiteNav />
      <main>
        <HomeHero />

        <section className="u-container">
          <div className="sec-head">
            <h2>برگه‌های تست این هفته</h2>
            <Link href="/arian-motors/inventory/">فهرست کامل موجودی</Link>
          </div>
          <div>
            {featured.map((c, i) => (
              <Reveal key={c.id} delay={i * 50}>
                <CarRow car={c} />
              </Reveal>
            ))}
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 14 }}>
            برای هر خودرو، برگهٔ تست کامل شامل جدول مشخصات، نتیجهٔ ۱۸۰ چک‌پوینت و سابقهٔ سرویس در گالری قابل مطالعه است.
          </p>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>از بازدید تا سند، چهار قدم</h2>
          </div>
          <div>
            {steps.map((s, i) => (
              <Reveal key={s.num} delay={i * 40}>
                <div className="step">
                  <span className="num">{s.num}</span>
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
            <h2>چه کاری در گالری انجام می‌شود</h2>
            <Link href="/arian-motors/khadamat/">جدول هزینهٔ خدمات</Link>
          </div>
          <div className="svc-grid">
            {services.map((s, i) => (
              <Reveal key={s.title} delay={i * 50}>
                <div className="svc">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <CtaBand
          title="خودروی خود را معاوضه می‌کنید؟"
          text="مدل، سال و کارکرد را وارد کنید تا بازهٔ پذیرش قاعده‌مند را ببینید؛ سپس وقت ارزیابی حضوری بگیرید."
          href="/arian-motors/trade/"
          label="تخمین بازهٔ معاوضه"
        />
      </main>
      <SiteFooter />
    </>
  );
}
