import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, hexAlpha, primaryButtonStyle, radiusOf, sectionPad, headingStack, headingStyle } from "../helpers";

/** CTA band — button treatment follows design.buttonStyle (Phase 1). */
export function Cta({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const buttonLabel = getStr(section, "buttonLabel", getStr(section, "ctaLabel", "Get started"));
  const buttonHref = getStr(section, "buttonHref", getStr(section, "ctaHref", "#"));
  const pad = sectionPad(spec);

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6" style={{ paddingTop: Math.round(pad.y * 0.8), paddingBottom: Math.round(pad.y * 0.9) }}>
      <div className="relative overflow-hidden rounded-3xl px-6 py-14 text-center"
        style={{
          background: `linear-gradient(120deg, ${hexAlpha(spec.brand.colors.primary, 0.14)}, ${hexAlpha(spec.brand.colors.secondary, 0.12)})`,
          border: `1px solid ${hexAlpha(spec.brand.colors.primary, 0.3)}`,
          borderRadius: radiusOf(spec, "lg"),
        }}>
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl" style={{ fontFamily: headingStack(spec.brand.font, spec.locale), ...headingStyle(spec.brand.font, spec.locale) }}>{title}</h2>
        {subtitle ? <p className="mx-auto mt-4 max-w-xl text-sm sm:text-base" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
        {buttonLabel ? (
          <a href={buttonHref} className="sf-hoverable mt-7 inline-flex h-12 items-center rounded-xl px-8 text-sm font-semibold transition-transform active:scale-95"
            style={{ ...primaryButtonStyle(spec), borderRadius: radiusOf(spec, "md") }}>
            {buttonLabel}
          </a>
        ) : null}
      </div>
    </section>
  );
}
