import type { Metadata } from "next";
import { Reveal } from "@/lib/ui";
import { feeTable, pageMetaMap, services } from "@/sites/arian-motors/content";
import { CarSvg, SiteFooter, SiteNav } from "@/sites/arian-motors/components";

export const metadata: Metadata = pageMetaMap.khadamat;

export default function KhadamatPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <p className="eyebrow">خدمات گالری آریان</p>
          <h1>خرید، واردات، بیمه و کارشناسی</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            چهار خدمت اصلی گالری، هر کدام با هزینهٔ مکتوب. هیچ موردی در فاکتور نهایی با قیمت خودرو
            جمع خوانده نمی‌شود.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <div className="svc-grid">
            {services.map((s, i) => (
              <Reveal key={s.title} delay={i * 50}>
                <div className="svc">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <p className="fee">{s.fee}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>جدول هزینهٔ خدمات</h2>
          </div>
          <table className="fee-table">
            <thead>
              <tr>
                <th scope="col">خدمت</th>
                <th scope="col">شرح</th>
                <th scope="col">هزینه</th>
              </tr>
            </thead>
            <tbody>
              {feeTable.map(([svc, what, fee]) => (
                <tr key={svc}>
                  <td>{svc}</td>
                  <td>{what}</td>
                  <td>{fee}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 14 }}>
            هزینه‌ها هر فصل بازبینی و در این جدول به‌روزرسانی می‌شود. برای واردات، هزینهٔ گمرکی و
            حمل جداگانه و مستند اعلام می‌شود.
          </p>
        </section>

        <section className="u-container">
          <div className="car-svg-wrap">
            <div>
              <h2>تخت کارشناسی، پیش از هر قیمت</h2>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>
                هر خودرو پیش از عرضه، روی تخت فنی گالری بازدید کامل می‌شود: ضخامت‌سنجی رنگ در ۲۴
                نقطهٔ حساس، تست جادهٔ ۲۰ کیلومتری و اسکن ECU. نتیجه در برگهٔ تست ۱۸۰ نقطه ثبت و ضمیمهٔ
                سند می‌شود؛ نسخهٔ کامل گزارش در دفتر گالری قابل مطالعه است.
              </p>
              <p style={{ color: "var(--muted)" }}>
                موردهای «نیازمند توجه» در برگهٔ هر خودرو با برآورد هزینه درج می‌شوند و پیش از چانه‌زنی
                با خریدار مرور می‌کنیم — نه بعد از معامله.
              </p>
            </div>
            <CarSvg />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
