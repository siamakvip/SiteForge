import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, works } from "@/sites/par-agency/content";
import { SiteFooter, SiteNav, WorkIndex } from "@/sites/par-agency/components";

export const metadata: Metadata = pageMetaMap.work;

export default function WorkPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container page-head">
          <h1>کارها</h1>
          <p className="lead">
            هفت کار از سه حوزهٔ غذا، فین‌تک و فرهنگی. دو کمپین روایت کامل دارند؛ بقیه در آرشیو پَر
            می‌چرخند و در جلسهٔ برویف پرده‌برداری می‌شوند. نشانگر را روی ردیف‌ها نگه دارید تا کاور
            کمپین را ببینید.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none" }}>
          <WorkIndex items={works} />
          <p className="work-note">
            پیش‌نمایش شناور فقط روی رایانهٔ رومیزی فعال است؛ در موبایل و برای کاربران با تنظیم
            «کاهش حرکت»، کاور هر کار درون خود ردیف دیده می‌شود.
          </p>
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>کمپین بعدی شما</h2>
            <p>
              اگر یکی از این کارها شبیه چیزی است که در ذهن دارید، فرم برویف را پر کنید؛ یک صفحه،
              هفت فیلد.
            </p>
            <div className="cta-actions">
              <Link href="/par-agency/brief/" className="btn">
                پر کردن فرم برویف
              </Link>
              <Link href="/par-agency/services/" className="btn btn-line">
                خدمات و روند کار
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
