import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, getStrList, hexAlpha, sectionVariant } from "../helpers";

export function Hero({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title", "Welcome");
  const subtitle = getStr(section, "subtitle");
  const ctaLabel = getStr(section, "ctaLabel");
  const ctaHref = getStr(section, "ctaHref", "#");
  const secondaryLabel = getStr(section, "secondaryLabel");
  const secondaryHref = getStr(section, "secondaryHref", "#");
  const badges = getStrList(section, "badges");
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const glow = (
    <div
      className="sf-drift absolute inset-0"
      style={{
        background: `radial-gradient(60% 60% at 20% 20%, ${hexAlpha(c.primary, 0.18)}, transparent 60%), radial-gradient(50% 50% at 85% 30%, ${hexAlpha(c.secondary, 0.12)}, transparent 60%)`,
      }}
      aria-hidden="true"
    />
  );

  const ctas = (
    <div className={variant === "centered" ? "mt-9 flex flex-wrap items-center justify-center gap-3" : "mt-9 flex flex-wrap items-center gap-3"}>
      {ctaLabel ? (
        <a href={ctaHref} className="sf-btn-glow inline-flex h-12 items-center rounded-xl px-7 text-sm font-semibold text-white transition-transform active:scale-95"
          style={{ background: `linear-gradient(90deg, ${c.primary}, ${c.secondary})`, ["--sf-glow" as string]: hexAlpha(c.primary, 0.35), boxShadow: `0 10px 30px ${hexAlpha(c.primary, 0.35)}` } as React.CSSProperties}>
          {ctaLabel}
        </a>
      ) : null}
      {secondaryLabel ? (
        <a href={secondaryHref} className="inline-flex h-12 items-center rounded-xl px-7 text-sm font-medium transition-colors"
          style={{ border: `1px solid ${hexAlpha(c.muted, 0.3)}`, color: c.text }}>
          {secondaryLabel}
        </a>
      ) : null}
    </div>
  );

  const badgeRow = (justify: string) =>
    badges.length > 0 ? (
      <div className={`mb-6 flex flex-wrap ${justify} gap-2`}>
        {badges.map((b) => (
          <span key={b} className="rounded-full px-3 py-1 text-xs font-medium"
            style={{ background: hexAlpha(c.primary, 0.12), color: c.primary, border: `1px solid ${hexAlpha(c.primary, 0.3)}` }}>
            {b}
          </span>
        ))}
      </div>
    ) : null;

  if (variant === "split") {
    // Text left, decorative stacked panels right.
    return (
      <section className="relative overflow-hidden">
        {glow}
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1.15fr_1fr]">
          <div>
            {badgeRow("justify-start")}
            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl">{title}</h1>
            {subtitle ? <p className="mt-6 max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: c.muted }}>{subtitle}</p> : null}
            {ctas}
          </div>
          <div className="relative hidden h-80 lg:block" aria-hidden="true">
            <div className="absolute start-6 top-6 h-full w-full rotate-3 rounded-3xl"
              style={{ background: `linear-gradient(135deg, ${hexAlpha(c.secondary, 0.25)}, ${hexAlpha(c.primary, 0.18)})`, border: `1px solid ${hexAlpha(c.secondary, 0.3)}` }} />
            <div className="absolute start-0 top-0 flex h-full w-full -rotate-2 flex-col justify-between rounded-3xl p-7"
              style={{ background: c.surface, border: `1px solid ${hexAlpha(c.muted, 0.2)}`, boxShadow: `0 24px 60px ${hexAlpha(c.primary, 0.18)}` }}>
              <span className="grid h-12 w-12 place-items-center rounded-2xl text-lg font-bold text-white"
                style={{ background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})` }}>{spec.brand.logoText}</span>
              <div className="space-y-2.5">
                {badges.slice(0, 3).map((b, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium"
                    style={{ background: hexAlpha(c.primary, 0.08), color: c.text }}>
                    <span className="h-2 w-2 rounded-full" style={{ background: i % 2 ? c.secondary : c.primary }} />
                    {b}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (variant === "minimal") {
    // Typographic, left-aligned, oversized heading, hairline frame.
    return (
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="border-y py-16 sm:py-24" style={{ borderColor: hexAlpha(c.muted, 0.18) }}>
          {badgeRow("justify-start")}
          <h1 className="max-w-5xl text-5xl font-extrabold leading-[1.04] tracking-tight sm:text-7xl">{title}</h1>
          {subtitle ? <p className="mt-7 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: c.muted }}>{subtitle}</p> : null}
          {ctas}
        </div>
      </section>
    );
  }

  // centered (default — the pre-variants layout)
  return (
    <section className="relative overflow-hidden">
      {glow}
      <div className="relative mx-auto max-w-6xl px-4 py-24 text-center sm:px-6 sm:py-32">
        {badgeRow("justify-center")}
        <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">{title}</h1>
        {subtitle ? <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: c.muted }}>{subtitle}</p> : null}
        {ctas}
      </div>
    </section>
  );
}
