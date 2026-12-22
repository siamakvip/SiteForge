import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, gradientFor, hexAlpha, itemStr } from "../helpers";

export function BlogList({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const posts = getObjList(section, "posts");

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-2xl text-center">
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
      </div>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {posts.map((post, i) => (
          <article key={i} className="overflow-hidden rounded-2xl transition-transform duration-200 hover:-translate-y-1"
            style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}` }}>
            <div className="h-36" style={{ background: gradientFor(itemStr(post, "title", String(i)), spec, i) }} aria-hidden="true" />
            <div className="p-5">
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full px-2 py-0.5 font-semibold" style={{ background: hexAlpha(spec.brand.colors.secondary, 0.12), color: spec.brand.colors.secondary }}>
                  {itemStr(post, "tag")}
                </span>
                <span style={{ color: spec.brand.colors.muted }}>{itemStr(post, "date")}</span>
              </div>
              <h3 className="mt-3 text-base font-semibold leading-snug">{itemStr(post, "title")}</h3>
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed" style={{ color: spec.brand.colors.muted }}>
                {itemStr(post, "excerpt")}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
