import type { Metadata } from "next";
import { pageMetaMap, signupCopy } from "@/sites/taskban/content.en";
import { SiteFooter, SiteNav, SignupFlow } from "@/sites/taskban/components.en";

export const metadata: Metadata = pageMetaMap.sabtenam;

export default function SabtenamEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>{signupCopy.head}</h1>
          <p className="lead">{signupCopy.lead}</p>
        </div>

        <section className="u-container" style={{ borderTop: 0, paddingTop: 12 }}>
          <SignupFlow />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
