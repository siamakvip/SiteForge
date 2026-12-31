import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMetaMap, priceTeaser } from "@/sites/taskban/content";
import {
  Capabilities,
  CtaBand,
  Hero,
  QuickSteps,
  SiteFooter,
  SiteNav,
} from "@/sites/taskban/components";

export const metadata: Metadata = pageMetaMap.home;

export default function TaskbanHomePage() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />

        <section className="u-container">
          <div className="sec-head">
            <h2>سه کار که تسک‌بان برای تیم شما می‌کند</h2>
            <Link href="/taskban/features/" style={{ color: "var(--accent-deep)", fontSize: 14 }}>
              همهٔ امکانات
            </Link>
          </div>
          <Reveal>
            <Capabilities />
          </Reveal>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>راه‌اندازی در چهار قدم</h2>
            <Link href="/taskban/rahnama/" style={{ color: "var(--accent-deep)", fontSize: 14 }}>
              راهنمای کامل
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
