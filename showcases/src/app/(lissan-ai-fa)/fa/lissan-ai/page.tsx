import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Reveal } from "@/lib/ui";
import {
  ctaBand,
  hero,
  homeLimits,
  pageMetaMap,
  pipeline,
  refusalTrace,
} from "@/sites/lissan-ai/content.fa";
import { ChatConsole, PointerField, SiteFooter, SiteNav } from "@/sites/lissan-ai/components.fa";

export const metadata: Metadata = pageMeta({
  site: "Lissan AI",
  ...pageMetaMap.home,
  lang: "fa",
});

export default function LissanFaHomePage() {
  return (
    <>
      <SiteNav active="home" />
      <main>
        <section className="hero first">
          <PointerField />
          <div className="u-container hero-in">
            <div className="hero-copy">
              <h1>
                {hero.title[0]}
                <br />
                {hero.title[1]}
              </h1>
              <p className="lead">{hero.lead}</p>
              <div className="hero-meta">
                {hero.meta.map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </div>
              <div className="hero-ctas">
                {hero.ctas.map((c) => (
                  <Link key={c.href} href={c.href} className="btn btn-solid">
                    {c.label}
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <ChatConsole variant="compact" />
            </div>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>خط لوله چه می‌کند</h2>
            <span className="side">سه مرحله، یک ردیابی</span>
          </div>
          <div className="prow-list">
            {pipeline.map((p, i) => (
              <Reveal key={p.num} delay={i * 50}>
                <div className="prow">
                  <span className="pnum">{p.num}</span>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="split">
            <div>
              <h2>ساخته‌شده برای امتناع</h2>
              <p className="lead" style={{ marginTop: 14 }}>
                وقتی بازیابی چیزی بالای کف پیدا نمی‌کند، مدل خواننده بداهه نمی‌گوید. یک پاسخ امتناعی
                برمی‌گرداند، با نزدیک‌ترین بخش‌ها و نمره‌های‌شان، تا خلأ پیکره دیده شود؛ نه اینکه با
                جمله‌ای مطمئن پوشانده شود.
              </p>
              <p style={{ color: "var(--muted)", marginTop: 12 }}>
                امتناع همان‌قدر نتیجهٔ ساختاریافته است که پاسخ: ثبت‌شده در ردیابی و قابل برون‌بری.
                تیم‌ها روی آن داشبورد می‌سازند تا ببینند مستنداتشان کجا لاغر است.
              </p>
            </div>
            <div className="panel">
              <div className="panel-head">
                <span>{refusalTrace.title}</span>
                <span className="panel-tag">ردیابی</span>
              </div>
              <div className="trace-lines" dir="ltr">
                {refusalTrace.lines.map((l, i) => (
                  <span key={i} className={i === 2 ? "tl-key" : undefined}>
                    {l}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>{homeLimits.title}</h2>
            <span className="side">منتشرشده، نه پانوشت‌شده</span>
          </div>
          <ul className="limits-list">
            {homeLimits.items.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="cta-band">
          <div className="u-container in">
            <div>
              <h2>{ctaBand.title}</h2>
              <p>{ctaBand.text}</p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href={ctaBand.ctas[0].href} className="btn btn-solid">
                {ctaBand.ctas[0].label}
              </Link>
              <Link href={ctaBand.ctas[1].href} className="btn btn-line">
                {ctaBand.ctas[1].label}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
