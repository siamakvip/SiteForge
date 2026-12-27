import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, getStrList, gradientFor, hexAlpha, headingStack, headingStyle, primaryButtonStyle, radiusOf, designOf } from "../helpers";
import { SfImage } from "../media";

/**
 * Hero — three layout variants (Phase 1):
 * - centered: classic centered hero (kept for continuity)
 * - split: two-column, copy left / gradient panel right, start-aligned
 * - minimal: no background wash, headline + inline actions, tight width
 * Button treatment follows design.buttonStyle — the previous
 * "always the same gradient pill" cliché is gone.
 */
export function Hero({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const variant = section.variant ?? "centered";
  if (variant === "split") return <HeroSplit section={section} spec={spec} />;
  if (variant === "minimal") return <HeroMinimal section={section} spec={spec} />;
  return <HeroCentered section={section} spec={spec} />;
}

function HeroCta({ spec, label, href }: { spec: SiteSpec; label: string; href: string }) {
  return (
    <a
      href={href}
      className="sf-hoverable inline-flex h-12 items-center rounded-xl px-7 text-sm font-semibold transition-transform active:scale-95"
      style={{ ...primaryButtonStyle(spec), borderRadius: radiusOf(spec, "md") }}
    >
      {label}
    </a>
  );
}

function HeroSecondary({ spec, label, href }: { spec: SiteSpec; label: string; href: string }) {
  const outline = designOf(spec).buttonStyle === "outline";
  return (
    <a
      href={href}
      className="sf-hoverable inline-flex h-12 items-center rounded-xl px-7 text-sm font-medium transition-colors"
      style={{
        border: `1px solid ${hexAlpha(spec.brand.colors.muted, outline ? 0.5 : 0.3)}`,
        color: spec.brand.colors.text,
        borderRadius: radiusOf(spec, "md"),
      }}
    >
      {label}
    </a>
  );
}

function HeroCentered({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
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
      <div className="relative mx-auto max-w-6xl px-4 py-24 text-center sm:px-6 sm:py-32">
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
        <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl" style={{ fontFamily: headingStack(spec.brand.font, spec.locale), ...headingStyle(spec.brand.font, spec.locale) }}>
          {title}
        </h1>
        {subtitle ? <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          {ctaLabel ? <HeroCta spec={spec} label={ctaLabel} href={ctaHref} /> : null}
          {secondaryLabel ? <HeroSecondary spec={spec} label={secondaryLabel} href={secondaryHref} /> : null}
        </div>
      </div>
    </section>
  );
}

function HeroSplit({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title", "Welcome");
  const subtitle = getStr(section, "subtitle");
  const ctaLabel = getStr(section, "ctaLabel");
  const ctaHref = getStr(section, "ctaHref", "#");
  const secondaryLabel = getStr(section, "secondaryLabel");
  const secondaryHref = getStr(section, "secondaryHref", "#");
  const badges = getStrList(section, "badges");

  return (
    <section className="relative overflow-hidden">
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 sm:py-28 md:grid-cols-[1.1fr_0.9fr]">
        <div>
          {badges.length > 0 ? (
            <div className="mb-5 flex flex-wrap gap-2">
              {badges.map((b) => (
                <span key={b} className="rounded-full px-3 py-1 text-xs font-medium"
                  style={{ background: hexAlpha(spec.brand.colors.primary, 0.12), color: spec.brand.colors.primary, border: `1px solid ${hexAlpha(spec.brand.colors.primary, 0.3)}` }}>
                  {b}
                </span>
              ))}
            </div>
          ) : null}
          <h1 className="max-w-xl text-4xl font-extrabold leading-[1.08] sm:text-5xl" style={{ fontFamily: headingStack(spec.brand.font, spec.locale), ...headingStyle(spec.brand.font, spec.locale) }}>
            {title}
          </h1>
          {subtitle ? <p className="mt-6 max-w-lg text-base leading-relaxed sm:text-lg" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
          <div className="mt-9 flex flex-wrap items-center gap-3">
            {ctaLabel ? <HeroCta spec={spec} label={ctaLabel} href={ctaHref} /> : null}
            {secondaryLabel ? <HeroSecondary spec={spec} label={secondaryLabel} href={secondaryHref} /> : null}
          </div>
        </div>
        {/* Phase 2 (S4): the visual panel carries the page's own hero image
            when the pipeline filled it; the brand gradient stays as the
            fallback so the layout is identical with or without the asset. */}
        <SfImage
          refValue={section.props.image}
          alt={subtitle || title}
          seed={`${section.id}:hero`}
          aspect="4 / 3"
          eager
          gradient={`linear-gradient(${designOf(spec).motion === "expressive" ? 135 : 160}deg, ${hexAlpha(spec.brand.colors.primary, 0.9)}, ${hexAlpha(spec.brand.colors.secondary, 0.75)} 55%, ${hexAlpha(spec.brand.colors.primary, 0.35)})`}
          className="mt-2 block min-h-[240px] md:mt-0 md:min-h-[320px]"
          style={{ borderRadius: radiusOf(spec, "lg"), boxShadow: `0 24px 70px ${hexAlpha(spec.brand.colors.primary, 0.25)}` }}
        />
      </div>
    </section>
  );
}

function HeroMinimal({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title", "Welcome");
  const subtitle = getStr(section, "subtitle");
  const ctaLabel = getStr(section, "ctaLabel");
  const ctaHref = getStr(section, "ctaHref", "#");
  const secondaryLabel = getStr(section, "secondaryLabel");
  const secondaryHref = getStr(section, "secondaryHref", "#");
  const badges = getStrList(section, "badges");

  return (
    <section>
      <div className="mx-auto max-w-3xl px-4 pt-20 sm:px-6 sm:pt-28">
        {badges.length > 0 ? (
          <div className="mb-5 flex flex-wrap gap-2">
            {badges.map((b) => (
              <span key={b} className="px-3 py-1 text-xs font-medium"
                style={{ color: spec.brand.colors.primary, border: `1px solid ${hexAlpha(spec.brand.colors.primary, 0.35)}`, borderRadius: 999 }}>
                {b}
              </span>
            ))}
          </div>
        ) : null}
        <h1 className="text-4xl font-extrabold leading-[1.12] sm:text-5xl" style={{ fontFamily: headingStack(spec.brand.font, spec.locale), ...headingStyle(spec.brand.font, spec.locale) }}>
          {title}
        </h1>
        {subtitle ? <p className="mt-6 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
        <div className="mt-8 flex flex-wrap items-center gap-4 border-b pb-14" style={{ borderColor: hexAlpha(spec.brand.colors.muted, 0.15) }}>
          {ctaLabel ? <HeroCta spec={spec} label={ctaLabel} href={ctaHref} /> : null}
          {secondaryLabel ? (
            <a href={secondaryHref} className="text-sm font-medium underline-offset-4 hover:underline" style={{ color: spec.brand.colors.muted }}>
              {secondaryLabel}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
