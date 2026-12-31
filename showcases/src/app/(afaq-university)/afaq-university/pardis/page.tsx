import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { facilities, gallery, pageMetaMap } from "@/sites/afaq-university/content";
import { PardisGallery, SiteFooter, SiteNav } from "@/sites/afaq-university/components";

export const metadata: Metadata = pageMeta({
  site: "دانشگاه آفاق",
  ...pageMetaMap.pardis,
  lang: "fa",
});

export default function PardisPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>پردیس و امکانات</h1>
          <p className="lead">
            پردیس آفاق یک حیاط مرکزی و دو ساختمان دارد؛ همهٔ فضاهای کار از آزمایشگاه تا خوابگاه در
            فاصلهٔ چند دقیقه از هم هستند و برای دیدار حضوری، بازهایند.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <figure className="figure" style={{ maxWidth: 760 }}>
            <img
              src="/img/afaq/library.webp"
              alt="سالن مطالعهٔ کتابخانهٔ مرکزی دانشگاه آفاق با میزهای گروهی"
              width={900}
              height={675}
            />
            <figcaption>کتابخانهٔ مرکزی، طبقهٔ دوم ساختمان علوم — سالن مطالعهٔ ۱۲۰ نفره</figcaption>
          </figure>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>امکانات پردیس</h2>
              <p>پنج فضای اصلی که دانشجویان هر روز از آن‌ها استفاده می‌کنند.</p>
            </div>
          </div>
          {facilities.map((f) => (
            <div key={f.name} className="fac-row">
              <h3>{f.name}</h3>
              <div>
                <p>{f.desc}</p>
                <p style={{ fontSize: 13, marginTop: 6 }}>{f.meta}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="u-container">
          <div className="sec-head">
            <div>
              <h2>گالری پردیس</h2>
              <p>برای بزرگ‌نمایی روی هر تصویر بزنید.</p>
            </div>
          </div>
          <PardisGallery photos={gallery} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
