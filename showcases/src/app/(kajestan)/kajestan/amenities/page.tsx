import type { Metadata } from "next";
import { amenities, pageMetaMap } from "@/sites/kajestan/content";
import { AmenitiesTabs, SiteFooter, SiteNav } from "@/sites/kajestan/components";

export const metadata: Metadata = pageMetaMap.amenities;

export default function AmenitiesPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="u-container" style={{ paddingTop: "clamp(28px, 5vw, 56px)" }}>
          <p className="kicker">همهٔ فضاها داخل خودِ اقامتگاه</p>
          <h1>رفاهیات خانه</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            رستوران، اسپا، مسیرهای جنگلی و کتابخانه؛ هر کدام با ساعت کاری خودش. برای سانس اسپا و
            راهنمای طبیعت‌گردی، از پذیرش هماهنگ کنید.
          </p>
        </section>
        <section className="u-container">
          <AmenitiesTabs />
        </section>
        <section className="u-container">
          <div className="stats">
            {amenities.map((a) => (
              <div className="stat" key={a.id}>
                <h3 style={{ fontSize: "1.35rem" }}>{a.label}</h3>
                {a.hours.map(([k, v]) => (
                  <p key={k} style={{ fontSize: 13.5, color: "var(--muted-text)", marginTop: 4 }}>
                    {k}: {v}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
