import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/kajestan/content";
import { ReserveFlow, SiteFooter, SiteNav } from "@/sites/kajestan/components";

export const metadata: Metadata = pageMetaMap.reserve;

export default function ReservePage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container" style={{ paddingTop: "clamp(28px, 5vw, 56px)" }}>
          <p className="kicker">سه قدم تا کد رزرو</p>
          <h1>رزرو اتاق</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            اتاق را انتخاب کنید، تاریخ ورود و خروج را بگویید و مشخصات را کامل کنید؛ شب‌ها و مبلغ
            با نرخ فصلی همین‌جا حساب می‌شود.
          </p>
        </section>
        <section className="u-container">
          <ReserveFlow />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
