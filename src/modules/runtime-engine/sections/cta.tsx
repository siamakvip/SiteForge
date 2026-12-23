import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, hexAlpha, sectionVariant } from "../helpers";

export function Cta({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const buttonLabel = getStr(section, "buttonLabel", getStr(section, "ctaLabel", "Get started"));
  const buttonHref = getStr(section, "buttonHref", getStr(section, "ctaHref", "#"));
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const button = (className: string) =>
    buttonLabel ? (
      <a href={buttonHref} className={`sf-btn-glow inline-flex h-12 items-center rounded-xl px-8 text-sm font-semibold text-white transition-transform active:scale-95 ${className}`}
        style={{ background: `linear-gradient(90deg, ${c.primary}, ${c.secondary})`, ["--sf-glow" as string]: hexAlpha(c.primary, 0.35), boxShadow: `0 10px 30px ${hexAlpha(c.primary, 0.35)}` } as React.CSSProperties}>
        {buttonLabel}
      </a>
    ) : null;

  if (variant === "inline") {
    // Single row: title left, button right, framed by hairlines.
    return (
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col items-start gap-6 border-y py-10 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: hexAlpha(c.muted, 0.18) }}>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
            {subtitle ? <p className="mt-2 max-w-xl text-sm sm:text-base" style={{ color: c.muted }}>{subtitle}</p> : null}
          </div>
          {button("")}
        </div>
      </section>
    );
  }

  // banner (default — rounded gradient card)
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="sf-rv relative overflow-hidden rounded-3xl px-6 py-14 text-center"
        style={{
          background: `linear-gradient(120deg, ${hexAlpha(c.primary, 0.14)}, ${hexAlpha(c.secondary, 0.12)})`,
          border: `1px solid ${hexAlpha(c.primary, 0.3)}`,
        }}>
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>
        {subtitle ? <p className="mx-auto mt-4 max-w-xl text-sm sm:text-base" style={{ color: c.muted }}>{subtitle}</p> : null}
        {button("mt-7")}
      </div>
    </section>
  );
}
