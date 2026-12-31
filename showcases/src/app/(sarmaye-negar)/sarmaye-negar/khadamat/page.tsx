import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
import { RiskNote, SiteFooter, SiteNav } from "@/sites/sarmaye-negar/components";
import { brand, feeModel, pageMetaMap, services } from "@/sites/sarmaye-negar/content";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: pageMetaMap.khadamat.title,
  description: pageMetaMap.khadamat.description,
  lang: "fa",
});

export default function KhadamatPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 26px" }}>
          <h1>خدمات</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            چهار خدمت، با مرزهای مکتوب. برای هر خدمت دقیقاً می‌گوییم چه می‌کنیم و چه نمی‌کنیم؛
            مرزها بخشی از قراردادند، نه متن تبلیغاتی.
          </p>
        </div>

        <section className="no-line u-container" style={{ paddingTop: 26, paddingBottom: 0 }}>
          <RiskNote />
          <div style={{ height: 26 }} />
        </section>

        <section className="no-line u-container">
          {services.map((s, i) => (
            <Reveal key={s.slug}>
              <article className="svc-block" style={i === 0 ? { borderTop: 0, paddingTop: 0 } : undefined}>
                <div className="svc-block-head">
                  <span className="num">{s.num}</span>
                  <h2>{s.title}</h2>
                  <p className="deliverable">خروجی: {s.deliverable}</p>
                </div>
                <div className="svc-block-body">
                  <p>{s.text}</p>
                  <div className="dodont">
                    <div>
                      <h3>چه می‌کنیم</h3>
                      <ul>
                        {s.do.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="dont">
                      <h3>چه نمی‌کنیم</h3>
                      <ul>
                        {s.dont.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </section>

        <section className="u-container">
          <h2>{feeModel.title}</h2>
          <ul style={{ marginTop: 16, maxWidth: 760 }}>
            {feeModel.lines.map((l) => (
              <li
                key={l}
                style={{
                  listStyle: "none",
                  padding: "10px 18px 10px 0",
                  position: "relative",
                  borderBottom: "1px solid var(--line)",
                  fontSize: 15,
                }}
              >
                <span aria-hidden="true" style={{ position: "absolute", insetInlineStart: 0, color: "var(--accent)" }}>
                  —
                </span>
                {l}
              </li>
            ))}
          </ul>
          <p style={{ marginTop: 20 }}>
            اگر مطمئن نیستید کدام خدمت به وضعیت شما می‌خورد، همان جلسهٔ اول بدون هزینه، جایش را
            تعیین می‌کند.
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
            <Link href="/sarmaye-negar/contact/" className="btn btn-solid">
              درخواست جلسهٔ اول
            </Link>
            <Link href="/sarmaye-negar/didgahha/" className="btn btn-line">
              خواندن گزارش‌ها
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
