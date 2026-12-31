import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Reveal } from "@/lib/ui";
import { hero, manifest, phases, work } from "@/sites/rokh-studio/content";
import { SiteFooter, SiteNav, WorkTable } from "@/sites/rokh-studio/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو رُخ",
  title: "برندینگ و محصول، ایندکس‌محور، تهران",
  description:
    "استودیو طراحی «رُخ»؛ برندینگ و دیجیتال‌پروداکت به روش ایندکس: جلسه‌های ۵۰ دقیقه‌ای، خروجی هر فاز یک صفحهٔ مشخص.",
  lang: "fa",
});

export default function RokhHomePage() {
  return (
    <>
      <SiteNav />
      <main id="rokh-main">
        <div className="u-container hero">
          <div>
            <span className="idx">{hero.index} — استودیو طراحی</span>
            <h1>
              {hero.title[0]}
              <br />
              {hero.title[1]}
            </h1>
            <p className="lead" style={{ marginTop: 18 }}>
              {hero.lead}
            </p>
            <div className="hero-meta">
              {hero.meta.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 30, flexWrap: "wrap" }}>
              <Link href="/rokh-studio/work/" className="btn btn-solid">
                فهرست کاری
              </Link>
              <Link href="/rokh-studio/contact/" className="btn btn-line">
                شروع یک پروژه
              </Link>
            </div>
          </div>
          <nav className="toc" aria-label="ایندکس صفحه‌ها">
            <p className="toc-title">ایندکس صفحه‌ها</p>
            {hero.toc.map((t) => (
              <Link key={t.num} href={t.href}>
                <span className="tocnum">{t.num}</span>
                <span>{t.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">۰۱</span>
            <h2>فهرست کاری</h2>
            <Link href="/rokh-studio/work/" className="sec-link">
              ایندکس کامل — ۱۰ ردیف
            </Link>
          </div>
          <WorkTable rows={work.slice(0, 5)} />
          <p className="mono" style={{ marginTop: 14 }}>
            با نگه‌داشتن نشانگر روی هر ردیف، کاور پروژه کنار نشانگر می‌ماند؛ با کلیک، خلاصهٔ پروژه
            باز می‌شود.
          </p>
        </section>

        <section className="manifest">
          <div className="u-container">
            <Reveal>
              <blockquote>
                {manifest.quote}
                <cite>— {manifest.cite}</cite>
              </blockquote>
            </Reveal>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">۰۲</span>
            <h2>سه فاز، سه خروجی مشخص</h2>
            <Link href="/rokh-studio/services/" className="sec-link">
              خروجی و قیمت هر فاز
            </Link>
          </div>
          <div className="phases">
            {phases.map((p) => (
              <div className="phase" key={p.num}>
                <span className="phase-num">{p.num}</span>
                <div>
                  <h3>{p.title}</h3>
                  <div className="phase-meta">
                    <span>مدت: {p.duration}</span>
                    <span>بازهٔ قیمت: {p.price}</span>
                  </div>
                  <p style={{ color: "var(--muted)", fontSize: 15 }}>{p.intro}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">۰۳</span>
            <h2>ژورنال</h2>
            <Link href="/rokh-studio/journal/" className="sec-link">
              همهٔ یادداشت‌ها
            </Link>
          </div>
          <div className="jlist">
            <Link className="jrow" href="/rokh-studio/journal/yaddasht-07/">
              <span className="jn">۰۷</span>
              <span>
                <span className="jtitle">چرا برند‌بوک‌های ۸۰ صفحه‌ای کار نمی‌کنند</span>
                <span className="jexcerpt">
                  برندبوک جای مرجع است، نه جای نمایش. کمینهٔ لازم را تعریف می‌کنیم و بقیه را به
                  تصمیم‌های روزِ پروژه وا می‌گذاریم.
                </span>
              </span>
              <span className="jdate">خرداد ۱۴۰۴</span>
            </Link>
            <div className="jrow">
              <span className="jn">۰۶</span>
              <span>
                <span className="jtitle">قیمت را پیش از جلسهٔ دوم می‌گوییم</span>
                <span className="jexcerpt">
                  کارفرما نباید بعد از دو جلسه هنوز نداند پروژه چقدر آب می‌خورد.
                </span>
              </span>
              <span className="jdate">دی ۱۴۰۳</span>
            </div>
            <div className="jrow">
              <span className="jn">۰۵</span>
              <span>
                <span className="jtitle">چهار نشانهٔ هویتی که تا سال بعد بازطراحی می‌شود</span>
                <span className="jexcerpt">
                  هویت‌هایی که با ترند رنگ شروع شده‌اند، با ترند رنگ بعدی تمام می‌شوند.
                </span>
              </span>
              <span className="jdate">آبان ۱۴۰۳</span>
            </div>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <span className="idx">۰۴</span>
            <h2>پروژه‌ای در پیش دارید؟</h2>
          </div>
          <p className="lead" style={{ marginBottom: 22 }}>
            دربارهٔ کسب‌وکار و مخاطبش بنویسید؛ جلسهٔ اول ۵۰ دقیقه است و بدون هزینه. بازهٔ قیمت پیش
            از جلسهٔ دوم اعلام می‌شود.
          </p>
          <Link href="/rokh-studio/contact/" className="btn btn-solid">
            فرم پروژهٔ جدید
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
