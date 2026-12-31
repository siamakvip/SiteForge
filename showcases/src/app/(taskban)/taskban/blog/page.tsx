import type { Metadata } from "next";
import { pageMetaMap, posts } from "@/sites/taskban/content";
import { SiteFooter, SiteNav } from "@/sites/taskban/components";

export const metadata: Metadata = pageMetaMap.blog;

export default function BlogPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <h1>یادداشت‌ها</h1>
          <p className="lead">
            یادداشت‌هایی کوتاه دربارهٔ کاری که هر روز می‌کنیم: بورد بدون شلوغی، جلسه‌های ساده و
            تیم‌هایی که کارشان می‌چرخد.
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
              <span className="min">{p.minutes} خواندن</span>
            </article>
          ))}
          <p style={{ marginTop: 26, color: "var(--muted)", fontSize: 15 }}>
            یادداشت تازه هر هفتهٔ شنبه در همین صفحه منتشر می‌شود.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
