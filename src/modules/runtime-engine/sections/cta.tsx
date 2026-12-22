import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, hexAlpha } from "../helpers";

export function Cta({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const buttonLabel = getStr(section, "buttonLabel", getStr(section, "ctaLabel", "Get started"));
  const buttonHref = getStr(section, "buttonHref", getStr(section, "ctaHref", "#"));

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="relative overflow-hidden rounded-3xl px-6 py-14 text-center"
        style={{
          background: `linear-gradient(120deg, ${hexAlpha(spec.brand.colors.primary, 0.14)}, ${hexAlpha(spec.brand.colors.secondary, 0.12)})`,
          border: `1px solid ${hexAlpha(spec.brand.colors.primary, 0.3)}`,
        }}>
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>
        {subtitle ? <p className="mx-auto mt-4 max-w-xl text-sm sm:text-base" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
        {buttonLabel ? (
          <a href={buttonHref} className="mt-7 inline-flex h-12 items-center rounded-xl px-8 text-sm font-semibold text-white transition-transform active:scale-95"
            style={{ background: `linear-gradient(90deg, ${spec.brand.colors.primary}, ${spec.brand.colors.secondary})`, boxShadow: `0 10px 30px ${hexAlpha(spec.brand.colors.primary, 0.35)}` }}>
            {buttonLabel}
          </a>
        ) : null}
      </div>
    </section>
  );
}
