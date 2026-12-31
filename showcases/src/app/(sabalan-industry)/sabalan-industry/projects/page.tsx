import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Reveal } from "@/lib/ui";
import { meta, execProjects } from "@/sites/sabalan-industry/content";
import { SiteFooter, SiteNav } from "@/sites/sabalan-industry/components";

export const metadata: Metadata = pageMeta({
  site: "صنعت‌گستر سبلان",
  title: meta.projects.title,
  description: meta.projects.description,
  lang: "fa",
});

export default function ProjectsPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container" style={{ padding: "clamp(40px,7vw,72px) 0 8px" }}>
          <h1>پروژه‌های اجراشده</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            چهار خط که از نقشه تا تحویل با تیم خودمان اجرا شده؛ متراژ سالن، زمان نصب و دامنهٔ کاری هر
            پروژه در جدول همان پروژه آمده است.
          </p>
        </div>

        <section className="u-container sec" style={{ borderTop: "none" }}>
          {execProjects.map((p, i) => (
            <Reveal key={p.name} delay={i * 40}>
              <article className="proj">
                <figure style={{ margin: 0 }}>
                  <img src={p.img} alt={p.imgAlt} width={900} height={675} loading="lazy" />
                </figure>
                <div className="proj-body">
                  <span className="proj-k">
                    پروژهٔ {["اول", "دوم", "سوم", "چهارم"][i]} — صنعت {p.industry}
                  </span>
                  <h2 style={{ fontSize: "clamp(1.3rem,2.4vw,1.7rem)" }}>{p.name}</h2>
                  <dl>
                    <dt>کارفرما</dt>
                    <dd>{p.client}</dd>
                    <dt>متراژ</dt>
                    <dd>{p.area}</dd>
                    <dt>زمان اجرا</dt>
                    <dd>{p.duration}</dd>
                    <dt>سال تحویل</dt>
                    <dd>{p.year}</dd>
                    <dt>دامنهٔ کار</dt>
                    <dd>{p.scope}</dd>
                  </dl>
                  <p className="proj-note">{p.note}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </section>

        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>مشاهدهٔ حضوری یکی از این خط‌ها</h2>
              <p>پیش از استعلام، می‌توانید در تور صنعتی کارخانه یا بازدید از یک خط در حال کار شرکت کنید.</p>
            </div>
            <Link href="/sabalan-industry/contact/" className="btn btn-acc">
              هماهنگی تور صنعتی
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
