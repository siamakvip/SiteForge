import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, gradientFor, hexAlpha, itemStr, radiusOf, sectionPad, headingStack, headingStyle, designOf } from "../helpers";
import { SfImage } from "../media";

/**
 * Gallery — two layout variants (Phase 1):
 * - mosaic: feature tiles, first item spans two columns (visual rhythm)
 * - rows: uniform grid (previous look, tightened)
 * Phase 2 (S4): tiles render their per-item image (content-derived, aspect
 * follows the variant: feature 4:3 / rest 1:1) and fall back to the brand
 * gradient when a tile has no (valid) asset yet.
 */
export function Gallery({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const variant = section.variant ?? "rows";
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const items = getObjList(section, "items");
  const pad = sectionPad(spec);
  const align = designOf(spec).align;

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6" style={{ paddingTop: pad.y, paddingBottom: pad.y }}>
      <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl" style={{ fontFamily: headingStack(spec.brand.font, spec.locale), ...headingStyle(spec.brand.font, spec.locale) }}>{title}</h2> : null}
        {subtitle ? <p className="mt-4 text-base" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
      </div>
      <div className={variant === "mosaic"
        ? "mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 [&>*:first-child]:sm:col-span-2 [&>*:first-child]:sm:row-span-2"
        : "mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"}>
        {items.map((item, i) => {
          const caption = itemStr(item, "caption", `Item ${i + 1}`);
          const gradient = typeof item.gradient === "string" && item.gradient ? item.gradient : gradientFor(caption, spec, i);
          const isFeature = variant === "mosaic" && i === 0;
          return (
            <figure key={i} className="group overflow-hidden"
              style={{
                border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}`,
                background: spec.brand.colors.surface,
                borderRadius: radiusOf(spec, "lg"),
              }}>
              <SfImage
                refValue={item.image}
                alt={caption}
                seed={caption}
                seedIndex={i}
                aspect={isFeature ? "4 / 3" : "1 / 1"}
                gradient={gradient}
                className={isFeature ? "transition-transform duration-300 group-hover:scale-[1.02]" : "h-52 transition-transform duration-300 group-hover:scale-[1.02]"}
                style={isFeature ? { minHeight: 280 } : undefined}
              />
              <figcaption className="px-4 py-3 text-sm font-medium">{caption}</figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
