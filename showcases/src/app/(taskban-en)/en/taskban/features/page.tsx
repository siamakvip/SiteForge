import type { Metadata } from "next";
import { includedAll, pageMetaMap } from "@/sites/taskban/content.en";
import {
  CtaBand,
  FeatureTabsPanel,
  IncludedList,
  SiteFooter,
  SiteNav,
} from "@/sites/taskban/components.en";

export const metadata: Metadata = pageMetaMap.features;

export default function FeaturesEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>Taskban features</h1>
          <p className="lead">
            The features sit in three groups, each shown with a real slice of the product. Nothing
            here was added for show — every piece earns its place on day one.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: 0, paddingTop: 12 }}>
          <FeatureTabsPanel />
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>On every plan</h2>
            <p>Four things that anchor security and everyday work, regardless of which plan you pick.</p>
          </div>
          <IncludedList items={includedAll} />
        </section>

        <CtaBand />
      </main>
      <SiteFooter />
    </>
  );
}
