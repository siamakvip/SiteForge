import type { Metadata } from "next";
import Link from "next/link";
import { pageMetaMap, speakers, tracks } from "@/sites/reshteh-conf/content";
import { SpeakerList, SiteFooter, SiteNav } from "@/sites/reshteh-conf/components";

export const metadata: Metadata = pageMetaMap.speakers;

export default function SpeakersPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <span className="sec-label">{`${speakers.length} سخنران در ${tracks.length} محور`}</span>
          <h1>سخنران‌ها</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            کسانی که امسال روی صحنهٔ رَشته می‌آیند؛ از کارخانه و کارگاه تا طراحی محصول و مدل‌های
            روی دستگاه. با محور فیلتر کنید.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: "none", paddingBottom: 56 }}>
          <SpeakerList />
        </section>

        <section className="cta-band" style={{ borderBottom: "none" }}>
          <div className="u-container">
            <h2>جلسه‌ها را از تقویم دنبال کنید</h2>
            <p className="lead">
              ساعت و سالن هر جلسه در تقویم سه‌روزه ثبت شده است؛ ردیف هر جلسه جزئیات کامل را باز
              می‌کند.
            </p>
            <div className="hero-cta">
              <Link href="/reshteh-conf/schedule/" className="btn btn-accent">
                دیدن تقویم جلسات
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
