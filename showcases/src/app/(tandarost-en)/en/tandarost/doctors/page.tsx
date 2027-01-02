import type { Metadata } from "next";
import { doctorsIntro, pageMetaMap } from "@/sites/tandarost/content.en";
import { DoctorFilter, SiteFooter, SiteNav } from "@/sites/tandarost/components.en";

export const metadata: Metadata = pageMetaMap.doctors;

export default function DoctorsPage() {
  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        <section className="u-container" style={{ paddingBottom: 0 }}>
          <div className="sec-head">
            <span className="kicker">Care team</span>
            <h1>The doctors of Tandarost Clinic</h1>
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
