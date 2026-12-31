import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, contactIntro, offices } from "@/sites/haft-aseman/content";
import { ContactForm, OfficeCard, SiteFooter, SiteNav } from "@/sites/haft-aseman/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "تماس و دفترها",
  description: "دفترهای املاک هفت‌آسمان در الهیه و سعادت‌آباد؛ تلفن، ساعات کاری و فرم تماس با کد پیگیری.",
  lang: "fa",
});

export default function ContactPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <p className="kick">{contactIntro.kick}</p>
          <h1>{contactIntro.title}</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            {contactIntro.lead}
          </p>
        </div>

        <section className="u-container sec-tight split" style={{ paddingBottom: 64 }}>
          <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
            {offices.map((o) => (
              <OfficeCard key={o.name} o={o} />
            ))}
            <p className="form-hint">
              برای بازدید ملک‌های فهرست، مستقیم با دفترِ همان محله تماس بگیرید؛ سریع‌تر از فرم است.
            </p>
          </div>
          <div className="visit-wrap">
            <h2>فرم تماس</h2>
            <p className="lead" style={{ marginTop: 4 }}>
              موضوع را از فهرست انتخاب کنید تا پیام به نفر درست برسد.
            </p>
            <div style={{ marginTop: 20 }}>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
