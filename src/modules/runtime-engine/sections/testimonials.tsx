import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, gradientFor, hexAlpha, sectionVariant } from "../helpers";
import { staggerStyle } from "../motion";

export function Testimonials({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const items = getObjList(section, "items");
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const person = (item: Record<string, unknown>, i: number) => (
    <figcaption className="mt-5 flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-full text-sm font-bold text-white"
        style={{ background: gradientFor(String(item.author ?? i), spec, i) }} aria-hidden="true">
        {typeof item.author === "string" ? item.author.slice(0, 1) : "•"}
      </span>
      <span>
        <span className="block text-sm font-semibold">{typeof item.author === "string" ? item.author : ""}</span>
        <span className="block text-xs" style={{ color: c.muted }}>
          {typeof item.role === "string" ? item.role : ""}
        </span>
      </span>
    </figcaption>
  );

  if (variant === "quotes") {
    // Large editorial quotes stacked with hairline dividers.
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-24">
        {title ? <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
        <div className="mt-12">
          {items.map((item, i) => (
            <figure key={i} className="sf-rv-i border-t py-9 first:border-t-0 first:pt-0"
              style={{ borderColor: hexAlpha(c.muted, 0.14), ...staggerStyle(i) } as React.CSSProperties}>
              <span className="block text-5xl leading-none" style={{ color: hexAlpha(c.primary, 0.5) }} aria-hidden="true">“</span>
              <blockquote className="mt-3 text-xl font-medium leading-relaxed sm:text-2xl" style={{ fontFamily: "var(--sf-font-heading, inherit)" }}>
                {typeof item.quote === "string" ? item.quote : ""}
              </blockquote>
              {person(item, i)}
            </figure>
          ))}
        </div>
      </section>
    );
  }

  // cards (default)
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-2xl text-center">
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
      </div>
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {items.map((item, i) => (
          <figure key={i} className="sf-rv-i rounded-2xl p-7"
            style={{ background: c.surface, border: `1px solid ${hexAlpha(c.muted, 0.16)}`, ...staggerStyle(i) } as React.CSSProperties}>
            <div className="flex gap-1 text-lg" style={{ color: c.secondary }} aria-hidden="true">★★★★★</div>
            <blockquote className="mt-4 text-base leading-relaxed">
              {typeof item.quote === "string" ? `“${item.quote}”` : ""}
            </blockquote>
            {person(item, i)}
          </figure>
        ))}
      </div>
    </section>
  );
}
