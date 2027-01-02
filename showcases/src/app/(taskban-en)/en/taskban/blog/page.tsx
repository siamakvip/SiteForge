import type { Metadata } from "next";
import { pageMetaMap, posts } from "@/sites/taskban/content.en";
import { SiteFooter, SiteNav } from "@/sites/taskban/components.en";

export const metadata: Metadata = pageMetaMap.blog;

export default function BlogEnPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>Blog</h1>
          <p className="lead">
            Short notes about the work we do every day: boards that stay uncluttered, simpler
            meetings, and teams that keep moving.
          </p>
        </div>

        <section className="u-container" style={{ borderTop: 0, paddingTop: 12, paddingBottom: "clamp(44px, 7vw, 84px)" }}>
          {posts.map((p) => (
            <article className="post" key={p.title}>
              <time>{p.date}</time>
              <div>
                <h2>{p.title}</h2>
                <p>{p.excerpt}</p>
              </div>
              <span className="min">{p.minutes} read</span>
            </article>
          ))}
          <p style={{ marginTop: 26, color: "var(--muted)", fontSize: 15 }}>
            A new note is published on this page every Saturday.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
