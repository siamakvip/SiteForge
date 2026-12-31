import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Reveal } from "@/lib/ui";
import { meta, capabilities } from "@/sites/sabalan-industry/content";
import { CapacityTable, IsoLine, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components";

export const metadata: Metadata = pageMeta({
  site: "صنعت‌گستر سبلان",
  title: meta.tavan.title,
  description: meta.tavan.description,
  lang: "fa",
});

export default function TavanmandiPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container" style={{ padding: "clamp(40px,7vw,72px) 0 8px" }}>
          <h1>توانمندی مهندسی</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            یک خط بسته‌بندی، یک زنجیرهٔ کار است: طراحی، ساخت، برق و کنترل، نصب و سرویس. شماتیک زیر مسیر
            محصول روی یک خط نمونه را نشان می‌دهد؛ روی هر ایستگاه بروید یا با کلید Tab بین آن‌ها جابه‌جا شوید.
          </p>
        </div>

        <section className="u-container sec" style={{ borderTop: "none" }}>
          <IsoLine />
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">۰۱</span>
            <h2>خدمات مهندسی</h2>
          </div>
          <div className="cap-grid">
            {capabilities.map((c, i) => (
              <Reveal key={c.title} delay={i * 50}>
                <div className="cap" style={{ height: "100%" }}>
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">۰۲</span>
            <h2>ظرفیت خط‌های نصب‌شده</h2>
          </div>
          <CapacityTable />
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>خط شما کجای این جدول می‌ایستد؟</h2>
              <p>با استعلام فنی، ظرفیت هدف و متراژ سالن را بررسی می‌کنیم و لِی‌اوت اولیه می‌فرستیم.</p>
            </div>
            <Link href="/sabalan-industry/contact/" className="btn btn-acc">
              ثبت استعلام فنی
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
