import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha, gradientFor, radiusOf, sectionPad, headingStack, headingStyle, designOf } from "../helpers";

/**
 * Testimonials — two layout variants (Phase 1):
 * - cards: card grid with stars (previous look, kept)
 * - quotes: editorial large-quote list, no boxes, serif quotes
 */
export function Testimonials({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const variant = section.variant ?? "cards";
  if (variant === "quotes") return <QuotesList section={section} spec={spec} />;
  return <CardsGrid section={section} spec={spec} />;
}

function CardsGrid({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const items = getObjList(section, "items");
  const pad = sectionPad(spec);

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6" style={{ paddingTop: pad.y, paddingBottom: pad.y }}>
      <div className="mx-auto max-w-2xl text-center">
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl" style={{ fontFamily: headingStack(spec.brand.font, spec.locale), ...headingStyle(spec.brand.font, spec.locale) }}>{title}</h2> : null}
      </div>
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {items.map((item, i) => (
          <figure key={i} className="rounded-2xl p-7"
            style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}`, borderRadius: radiusOf(spec, "lg") }}>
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

function QuotesList({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const items = getObjList(section, "items");
  const pad = sectionPad(spec);
  const align = designOf(spec).align;

  return (
    <section className="mx-auto max-w-4xl px-4 sm:px-6" style={{ paddingTop: pad.y, paddingBottom: pad.y }}>
      <div className={align === "center" ? "text-center" : ""}>
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl" style={{ fontFamily: headingStack(spec.brand.font, spec.locale), ...headingStyle(spec.brand.font, spec.locale) }}>{title}</h2> : null}
      </div>
      <div className="mt-10 space-y-12">
        {items.map((item, i) => (
          <figure key={i} className="border-s-2 ps-6" style={{ borderColor: hexAlpha(spec.brand.colors.primary, 0.55) }}>
            <blockquote className="text-xl leading-relaxed" style={{ fontFamily: headingStack(spec.brand.font, spec.locale), fontWeight: 500 }}>
              {typeof item.quote === "string" ? `“${item.quote}”` : ""}
            </blockquote>
            <figcaption className="mt-4 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full text-xs font-bold text-white"
                style={{ background: gradientFor(String(item.author ?? i), spec, i) }} aria-hidden="true">
                {typeof item.author === "string" ? item.author.slice(0, 1) : "•"}
              </span>
              <span className="text-sm font-medium">{typeof item.author === "string" ? item.author : ""}</span>
              {typeof item.role === "string" && item.role ? (
                <span className="text-xs" style={{ color: spec.brand.colors.muted }}>— {item.role}</span>
              ) : null}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
