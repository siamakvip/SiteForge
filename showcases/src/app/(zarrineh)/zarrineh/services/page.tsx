import type { Metadata } from "next";
import Link from "next/link";
import { Accordion, Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { careFaq, servicePrices, servicesIntro } from "@/sites/zarrineh/content";
import { SiteFooter, SiteNav } from "@/sites/zarrineh/components";

export const metadata: Metadata = pageMeta({
  site: "زرینه",
  title: "خدمات تعمیر و ارزیابی",
  description: "جدول قیمت پایهٔ تعمیر، پرداخت و ارزیابی جواهرات در کارگاه زرینه، بازار طلای تهران.",
  lang: "fa",
  ogImage: "/img/zarrineh/workshop.webp",
});

export default function ServicesPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>{servicesIntro.title}</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            {servicesIntro.lead}
          </p>
        </div>

        {/* جدول قیمت پایه */}
        <section style={{ borderTop: "none" }}>
          <div className="u-container">
            <div className="sec-head">
              <h2>قیمت پایهٔ خدمات</h2>
            </div>
            <Reveal>
              <table className="price-table" aria-label="قیمت پایهٔ خدمات کارگاه">
                <thead>
                  <tr>
                    <th>خدمت</th>
                    <th>توضیح</th>
                    <th>قیمت پایه</th>
                  </tr>
                </thead>
                <tbody>
                  {servicePrices.map((s) => (
                    <tr key={s.name}>
                      <td>{s.name}</td>
                      <td>{s.note}</td>
                      <td>{s.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
            <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 14 }}>
              قیمت‌ها برای ۱۴۰۴ است و با نرخ روز طلا و اجرت، به‌روز می‌شود. قطعه در طول کار نزد ما
              امانت می‌ماند و بیمه است.
            </p>
          </div>
        </section>

        {/* ارزیابی */}
        <section>
          <div className="u-container two-col">
            <Reveal>
              <h2>ارزیابی و شناسنامه</h2>
              <p style={{ color: "var(--muted)", marginTop: 12 }}>
                برای قطعه‌های قدیمی خانوادگی، ارزیابی با وزن‌کشی دقیق و آزمون عیار انجام می‌شود و در
                پایان شناسنامهٔ ماتری صادر می‌کنیم: وزن، عیار، جنس نگین و تصویر قطعه.
              </p>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>
                اگر قصد فروش یا بیمه‌کردن دارید، همین شناسنامه مبنای کار ارزیاب و شرکت بیمه است.
              </p>
              <Link href="/zarrineh/contact/" className="btn btn-line" style={{ marginTop: 18 }}>
                وقت ارزیابی
              </Link>
            </Reveal>
            <Reveal delay={80}>
              <h2>نگهداری</h2>
              <div style={{ marginTop: 12 }}>
                <Accordion
                  items={careFaq.map((f) => ({
                    id: f.id,
                    title: f.title,
                    content: <p className="acc-panel">{f.body}</p>,
                  }))}
                />
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
