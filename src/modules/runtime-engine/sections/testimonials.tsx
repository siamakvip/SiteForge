import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha, gradientFor } from "../helpers";

export function Testimonials({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const items = getObjList(section, "items");

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-2xl text-center">
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
      </div>
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {items.map((item, i) => (
          <figure key={i} className="rounded-2xl p-7"
            style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}` }}>
            <div className="flex gap-1 text-lg" style={{ color: spec.brand.colors.secondary }} aria-hidden="true">★★★★★</div>
            <blockquote className="mt-4 text-base leading-relaxed">
              {typeof item.quote === "string" ? `“${item.quote}”` : ""}
            </blockquote>
            <figcaption className="mt-5 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full text-sm font-bold text-white"
                style={{ background: gradientFor(String(item.author ?? i), spec, i) }} aria-hidden="true">
                {typeof item.author === "string" ? item.author.slice(0, 1) : "•"}
              </span>
              <span>
                <span className="block text-sm font-semibold">{typeof item.author === "string" ? item.author : ""}</span>
                <span className="block text-xs" style={{ color: spec.brand.colors.muted }}>
                  {typeof item.role === "string" ? item.role : ""}
                </span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
