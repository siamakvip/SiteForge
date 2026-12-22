import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, getStrList, hexAlpha } from "../helpers";

export function Hero({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title", "Welcome");
  const subtitle = getStr(section, "subtitle");
  const ctaLabel = getStr(section, "ctaLabel");
  const ctaHref = getStr(section, "ctaHref", "#");
  const secondaryLabel = getStr(section, "secondaryLabel");
  const secondaryHref = getStr(section, "secondaryHref", "#");
  const badges = getStrList(section, "badges");

  return (
    <section className="relative overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(60% 60% at 20% 20%, ${hexAlpha(spec.brand.colors.primary, 0.18)}, transparent 60%), radial-gradient(50% 50% at 85% 30%, ${hexAlpha(spec.brand.colors.secondary, 0.12)}, transparent 60%)`,
        }}
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32 text-center">
        {badges.length > 0 ? (
          <div className="mb-6 flex flex-wrap justify-center gap-2">
            {badges.map((b) => (
              <span key={b} className="rounded-full px-3 py-1 text-xs font-medium"
                style={{ background: hexAlpha(spec.brand.colors.primary, 0.12), color: spec.brand.colors.primary, border: `1px solid ${hexAlpha(spec.brand.colors.primary, 0.3)}` }}>
                {b}
              </span>
            ))}
          </div>
        ) : null}
        <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl" style={{ fontFamily: "inherit" }}>
          {title}
        </h1>
        {subtitle ? <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          {ctaLabel ? (
            <a href={ctaHref} className="inline-flex h-12 items-center rounded-xl px-7 text-sm font-semibold text-white transition-transform active:scale-95"
              style={{ background: `linear-gradient(90deg, ${spec.brand.colors.primary}, ${spec.brand.colors.secondary})`, boxShadow: `0 10px 30px ${hexAlpha(spec.brand.colors.primary, 0.35)}` }}>
              {ctaLabel}
            </a>
          ) : null}
          {secondaryLabel ? (
            <a href={secondaryHref} className="inline-flex h-12 items-center rounded-xl px-7 text-sm font-medium transition-colors"
              style={{ border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.3)}`, color: spec.brand.colors.text }}>
              {secondaryLabel}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
