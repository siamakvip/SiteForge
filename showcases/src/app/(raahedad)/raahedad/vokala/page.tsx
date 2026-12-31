import type { Metadata } from "next";
import Link from "next/link";
import { toFa } from "@/lib/fa";
import { pageMetaMap } from "@/sites/raahedad/content";
import { SiteFooter, SiteNav, VokalaTable, VokalaTabs } from "@/sites/raahedad/components";

export const metadata: Metadata = pageMetaMap.vokala;

export default function VokalaPage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>{toFa(8)} وکیل</b>
            <span>فهرست رسمی مؤسسه؛ ستون سابقه قابل مرتب‌سازی است</span>
          </p>
          <h1>وکلا و مشاوران</h1>
          <p className="lead">
            هر پرونده با یک وکیلِ مسئول پیش می‌رود؛ حوزهٔ تخصص و سابقهٔ هر عضو را در جدول پایین
            ببینید و با مرتب‌سازی ستون سابقه، فهرست را به‌ترتیب دلخواه بخوانید.
          </p>
        </div>

        <section style={{ borderTop: 0, paddingTop: "clamp(24px,4vw,44px)" }}>
          <div className="u-container">
            <VokalaTable />
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">۰۱</span>
              <h2>دو وکیل، از نزدیک</h2>
            </div>
            <p className="lead" style={{ marginBottom: 22 }}>
              سرپرست‌های دو حوزهٔ تمرکز اصلی؛ جزئیات هر یک در تب جداگانه.
            </p>
            <VokalaTabs />
            <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 20 }}>
              ملاقات با هر یک از اعضا در جلسهٔ نخست ممکن است؛ پیش از آنکه قرارداد وکالت ببندید،
              با وکیلِ پرونده‌تان صحبت می‌کنید.
            </p>
          </div>
        </section>

        <section>
          <div className="u-container">
            <div className="sec-head">
              <span className="sec-index">۰۲</span>
              <h2>چگونه وکیلِ پرونده انتخاب می‌شود</h2>
            </div>
            <p>
              بر اساس موضوع، حجم پرونده و میزان ریسک؛ اگر موضوعی بین دو حوزه مشترک باشد، دو نفر
              روی آن کار می‌کنند و هزینه همان یک بسته است. این شیوه در جلسهٔ نخست و به‌صورت مکتوب
              اعلام می‌شود.
            </p>
            <div style={{ marginTop: 18 }}>
              <Link href="/raahedad/moshavere/" className="btn btn-solid">
                رزرو جلسهٔ نخست
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
