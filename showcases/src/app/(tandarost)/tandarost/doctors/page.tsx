import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, doctorsIntro } from "@/sites/tandarost/content";
import { DoctorFilter, SiteFooter, SiteNav } from "@/sites/tandarost/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "پزشکان و روزهای حضور",
  description:
    "نُه پزشک و کارشناس کلینیک تندرست در پنج تخصص؛ روزهای حضور و هزینهٔ ویزیت هر یک، از قبل روشن.",
  lang: "fa",
});

export default function DoctorsPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">تیم درمان</span>
            <h1>پزشکان کلینیک تندرست</h1>
            <p className="lead" style={{ marginTop: 12 }}>
              {doctorsIntro.lead}
            </p>
          </div>
        </section>

        <section className="u-container" style={{ paddingTop: 20 }}>
          <DoctorFilter />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
