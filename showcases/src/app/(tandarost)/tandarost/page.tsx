import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import {
  brand,
  contact,
  doctors,
  faD,
  fmtToman,
  hero,
  specialties,
  stepsPath,
} from "@/sites/tandarost/content";
import { DoctorCard, HomeFaq, SiteFooter, SiteNav } from "@/sites/tandarost/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "نوبت بدون صف، هزینهٔ شفاف، غرب تهران",
  description:
    "کلینیک چندتخصصی تندرست در سعادت‌آباد؛ داخلی، پوست، تغذیه، روان‌شناسی و آزمایشگاه زیر یک سقف. نوبت آنلاین سه‌قدمی با تعرفهٔ شفاف.",
  lang: "fa",
  ogImage: "/img/tandarost/hero-clinic.webp",
});

export default function HomePage() {
  const previewDocs = [doctors[0], doctors[2], doctors[4], doctors[6]];

  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        {/* hero دوستونه: متن + کارت نوبت فوری */}
        <div className="u-container hero">
          <div className="hero-copy">
            <span className="kicker">{hero.kicker}</span>
            <h1>
              {hero.titleA}
              <br />
              {hero.titleB}
            </h1>
            <p className="lead">{hero.lead}</p>
            <div className="hero-meta">
              {hero.meta.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
            <div className="hero-actions">
              <Link href="/tandarost/nobat/" className="btn btn-solid">
                گرفتن نوبت
              </Link>
              <Link href="/tandarost/doctors/" className="btn btn-line">
                دیدن پزشکان
              </Link>
            </div>
          </div>

          <aside className="quick-card" aria-label="نوبت فوری">
            <h2>نوبت فوری</h2>
            <p className="qc-sub">سه قدم: تخصص، پزشک، روز و ساعت.</p>
            <ul className="quick-list">
              {brand.promises.map((p) => (
                <li key={p.title}>
                  <span className="p-dot" aria-hidden="true" />
                  <span>
                    <b>{p.title}</b>
                    <br />
                    {p.text}
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/tandarost/nobat/" className="btn btn-solid">
              شروع نوبت‌دهی
            </Link>
            <p className="qc-phone">
              تلفن پذیرش: {contact.phone} — پنجشنبه‌ها تا ۱۳؛ جمعه‌ها تعطیل.
            </p>
          </aside>
        </div>

        {/* تصویر hero */}
        <div className="u-container">
          <figure className="hero-figure">
            <img
              src={hero.image.src}
              alt={hero.image.alt}
              width={1344}
              height={768}
              fetchPriority="high"
            />
            <figcaption>{hero.caption}</figcaption>
          </figure>
        </div>

        {/* سه وعدهٔ برند */}
        <section className="band">
          <div className="u-container">
            <div className="sec-head">
              <h2>سه قاعده‌ای که از سال ۱۳۹۴ عوض نشده</h2>
            </div>
            <div className="promises">
              {brand.promises.map((p, i) => (
                <Reveal key={p.title} delay={i * 60}>
                  <div className="promise">
                    <h3>{p.title}</h3>
                    <p>{p.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* مسیر سه قدم تا نوبت */}
        <section className="u-container">
          <div className="sec-head">
            <h2>سه قدم تا نوبت</h2>
            <p className="lead" style={{ marginTop: 10 }}>
              بدون تماس تلفنی و بدون صف؛ کل مسیر کمتر از دو دقیقه طول می‌کشد.
            </p>
          </div>
          <div className="path">
            {stepsPath.map((s, i) => (
              <Reveal key={s.num} delay={i * 60}>
                <div className="path-step">
                  <span className="path-num">{s.num}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* تخصص‌ها + ردیف شفافیت هزینه */}
        <section className="band">
          <div className="u-container spec-split">
            <div>
              <h2>پنج تخصص زیر یک سقف</h2>
              <p className="lead" style={{ marginTop: 12 }}>
                از ویزیت داخلی تا جلسهٔ روان‌درمانی و نمونه‌گیری ناشتا؛ همه در یک ساختمان با یک
                پروندهٔ الکترونیکی. هزینهٔ هر بخش همین‌جا نوشته شده تا قبل از نوبت بدانید چه
                می‌پردازید.
              </p>
              <div style={{ display: "flex", gap: 12, marginTop: 22, flexWrap: "wrap" }}>
                <Link href="/tandarost/services/" className="btn btn-solid">
                  خدمات و تخصص‌ها
                </Link>
                <Link href="/tandarost/services/checkup-salaneh/" className="btn btn-line">
                  پکیج چکاپ سالانه
                </Link>
              </div>
            </div>
            <ul className="fee-rows">
              {specialties.map((s, i) => (
                <li key={s.id}>
                  <span className="fee-n">{faD(i + 1)}</span>
                  <span className="fee-t">{s.title}</span>
                  <span className={s.fee ? "fee-p" : "fee-p fee-p-note"}>
                    {s.fee ? fmtToman(s.fee) : "بر اساس فهرست آزمایش"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* پزشکان */}
        <section className="u-container">
          <div className="sec-head">
            <h2>پزشکان کلینیک</h2>
            <p className="lead" style={{ marginTop: 10 }}>
              روزهای حضور و هزینهٔ ویزیت هر پزشک، از قبل روشن است.
            </p>
          </div>
          <div className="docs">
            {previewDocs.map((d, i) => (
              <Reveal key={d.id} delay={i * 50}>
                <DoctorCard d={d} />
              </Reveal>
            ))}
          </div>
          <div style={{ marginTop: 24 }}>
            <Link href="/tandarost/doctors/" className="btn btn-ghost">
              همهٔ پزشکان و روزهای حضور
            </Link>
          </div>
        </section>

        {/* پرسش‌های پرتکرار */}
        <section className="band">
          <div className="u-container">
            <div className="sec-head">
              <h2>پرسش‌های پرتکرار</h2>
              <p className="lead" style={{ marginTop: 10 }}>
                پاسخ کامل‌ترها، همراه با جدول تعرفه‌ها، در صفحهٔ پرسش‌ها آمده است.
              </p>
            </div>
            <HomeFaq />
            <div style={{ marginTop: 20 }}>
              <Link href="/tandarost/faq-tarife/" className="btn btn-ghost">
                همهٔ پرسش‌ها و تعرفه‌ها
              </Link>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>برای همین هفته یا هفتهٔ بعد؟</h2>
              <p className="lead" style={{ marginTop: 8 }}>
                تقویم نوبت دو هفتهٔ آینده باز است؛ اسلات‌های پر از قبل بسته‌اند.
              </p>
            </div>
            <Link href="/tandarost/nobat/" className="btn btn-inverse">
              گرفتن نوبت
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
