import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap } from "@/sites/raahedad/content";
import { HozehAccordion, SiteFooter, SiteNav } from "@/sites/raahedad/components";

export const metadata: Metadata = pageMetaMap.hozhHa;

export default function HozhHaPage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>شش حوزه</b>
            <span>دو تمرکز اصلی و چهار حوزهٔ پشتیبان</span>
          </p>
          <h1>حوزه‌های کاری</h1>
          <p className="lead">
            برای هر حوزه گفته‌ایم چه کارهایی می‌کنیم و یک نمونهٔ پروندهٔ بی‌نام آورده‌ایم تا شکل
            کار روشن شود. هر عنوان را با کیبورد هم می‌توان باز و بسته کرد.
          </p>
        </div>

        <section style={{ borderTop: 0 }}>
          <div className="u-container">
            <div className="acc">
              <HozehAccordion />
            </div>
            <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 24 }}>
              دو حوزهٔ نخست، تمرکز اصلی مؤسسه‌اند و صفحات تفصیلی دارند؛ چهار حوزهٔ دیگر را دو
              وکیلِ متخصص همان حوزه پیش می‌برند.
            </p>
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>موضوع شما در کدام حوزه می‌گنجد</h2>
              <p>اگر مطمئن نیستید، در فرم رزرو گزینهٔ «هنوز نمی‌دانم» را انتخاب کنید؛ در جلسهٔ نخست مشخص می‌شود.</p>
            </div>
            <Link href="/raahedad/moshavere/" className="btn btn-solid">
              رزرو جلسهٔ نخست
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
