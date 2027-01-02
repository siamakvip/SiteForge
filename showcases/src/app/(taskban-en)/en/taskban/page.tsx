import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMetaMap, priceTeaser } from "@/sites/taskban/content.en";
import {
  Capabilities,
  CtaBand,
  Hero,
  QuickSteps,
  SiteFooter,
  SiteNav,
} from "@/sites/taskban/components.en";

export const metadata: Metadata = pageMetaMap.home;

export default function TaskbanEnHomePage() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />

        <section className="u-container">
          <div className="sec-head">
            <h2>Three things Taskban does for your team</h2>
            <Link href="/en/taskban/features/" style={{ color: "var(--accent-deep)", fontSize: 14 }}>
              All features
            </Link>
          </div>
          <Reveal>
            <Capabilities />
          </Reveal>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>Up and running in four steps</h2>
            <Link href="/en/taskban/rahnama/" style={{ color: "var(--accent-deep)", fontSize: 14 }}>
              Read the full guide
            </Link>
          </div>
          <Reveal>
            <QuickSteps />
          </Reveal>
        </section>

        <section className="teaser">
          <div className="u-container teaser-in">
            <div>
              <h2>{priceTeaser.title}</h2>
              <p>{priceTeaser.text}</p>
            </div>
            <Link href={priceTeaser.link.href} className="btn btn-line">
              {priceTeaser.link.label}
            </Link>
          </div>
        </section>

        <CtaBand />
      </main>
      <SiteFooter />
    </>
  );
}
