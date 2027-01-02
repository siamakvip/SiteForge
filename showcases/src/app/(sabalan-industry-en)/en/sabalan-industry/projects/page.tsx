import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Reveal } from "@/lib/ui";
import { meta, execProjects } from "@/sites/sabalan-industry/content.en";
import { SiteFooter, SiteNav } from "@/sites/sabalan-industry/components.en";

export const metadata: Metadata = pageMeta({
  site: "Sabalan Industry",
  title: meta.projects.title,
  description: meta.projects.description,
  lang: "en",
});

export default function ProjectsPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <div className="u-container" style={{ padding: "clamp(40px,7vw,72px) 0 8px" }}>
          <h1>Installed projects</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            Four lines delivered from drawing to handover by our own team; hall size, installation time and the
            scope of each project are listed on its card.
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
                    Project {["one", "two", "three", "four"][i]} — {p.industry}
                  </span>
                  <h2 style={{ fontSize: "clamp(1.3rem,2.4vw,1.7rem)" }}>{p.name}</h2>
                  <dl>
                    <dt>Client</dt>
                    <dd>{p.client}</dd>
                    <dt>Hall size</dt>
                    <dd>{p.area}</dd>
                    <dt>Lead time</dt>
                    <dd>{p.duration}</dd>
                    <dt>Year delivered</dt>
                    <dd>{p.year}</dd>
                    <dt>Scope of work</dt>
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
              <h2>See one of these lines in person</h2>
              <p>Before you inquire, you can join a factory tour or visit one of the lines running in production.</p>
            </div>
            <Link href="/en/sabalan-industry/contact/" className="btn btn-acc">
              Arrange a factory tour
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
