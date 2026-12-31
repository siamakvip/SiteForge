import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Reveal } from "@/lib/ui";
import { hero, meta, stats, capabilities, machineIndexNote } from "@/sites/sabalan-industry/content";
import { Hero, MachineIndex, SiteFooter, SiteNav } from "@/sites/sabalan-industry/components";

export const metadata: Metadata = pageMeta({
  site: "صنعت‌گستر سبلان",
  title: meta.home.title,
  description: meta.home.description,
  lang: "fa",
  ogImage: hero.image.src,
});

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="hero">
          <Hero />
        </section>

        <section className="statstrip">
          <div className="u-container statstrip-in">
            {stats.map((s) => (
              <div key={s.t} className="stat">
                <b>{s.n}</b>
                <span>{s.t}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="u-container sec">
          <div className="sec-head">
            <span className="sec-k">۰۱</span>
            <h2>ماشین‌آلات سری فعلی</h2>
            <span className="sec-side">
              <Link href="/sabalan-industry/products/">فیلتر کامل ماشین‌آلات</Link>
            </span>
          </div>
          <MachineIndex />
          <p className="mrow-note">{machineIndexNote}</p>
        </section>

        <section className="u-container sec sec-plain">
          <div className="sec-head">
            <span className="sec-k">۰۲</span>
            <h2>از نقشه تا سرویس</h2>
            <span className="sec-side">
              <Link href="/sabalan-industry/tavanmandi/">صفحهٔ توانمندی</Link>
            </span>
          </div>
          <div className="cap-grid">
            {capabilities.slice(0, 3).map((c, i) => (
              <Reveal key={c.title} delay={i * 60}>
                <div className="cap" style={{ height: "100%" }}>
                  <span className="cap-k">گام {["اول", "دوم", "سوم"][i]}</span>
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>برای خط فعلی‌تان ظرفیت کم است؟</h2>
              <p>متراژ سالن، محصول و ریتم فعلی را بنویسید؛ پیشنهاد فنی با نقشهٔ اولیه می‌فرستیم.</p>
            </div>
            <Link href="/sabalan-industry/contact/" className="btn btn-acc">
              ثبت استعلام فنی
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
