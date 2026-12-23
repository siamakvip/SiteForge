import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha, sectionVariant } from "../helpers";
import { staggerStyle } from "../motion";
import { SectionIcon } from "./icons";

const ICONS = ["sparkles", "shield", "globe", "heart", "star", "layers", "clock"];

export function Features({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const items = getObjList(section, "items");
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const heading = (
    <div className={variant === "rows" ? "max-w-2xl" : "mx-auto max-w-2xl text-center"}>
      {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
      {subtitle ? <p className="mt-4 text-base" style={{ color: c.muted }}>{subtitle}</p> : null}
    </div>
  );
  const item = (i: number) => ({
    title: typeof items[i].title === "string" ? items[i].title : "",
    desc: typeof items[i].desc === "string" ? items[i].desc : "",
  });

  if (variant === "rows") {
    // Numbered horizontal rows with hairline dividers.
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        {heading}
        <div className="mt-10">
          {items.map((_, i) => {
            const { title: t, desc } = item(i);
            return (
              <div key={i} className="sf-rv-i grid gap-2 border-t py-6 sm:grid-cols-[70px_1fr_1.4fr] sm:items-baseline sm:gap-8"
                style={{ borderColor: hexAlpha(c.muted, 0.14), ...staggerStyle(i) } as React.CSSProperties}>
                <span className="text-sm font-bold" style={{ color: c.primary }}>{String(i + 1).padStart(2, "0")}</span>
                <h3 className="text-lg font-semibold">{t}</h3>
                <p className="text-sm leading-relaxed" style={{ color: c.muted }}>{desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  if (variant === "mosaic") {
    // 2-col mosaic; the first card spans full width as the hero feature.
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        {heading}
        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {items.map((raw, i) => {
            const { title: t, desc } = item(i);
            const first = i === 0;
            return (
              <div key={i} className={`sf-rv-i rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 sm:p-8 ${first ? "sm:col-span-2" : ""}`}
                style={{
                  background: first
                    ? `linear-gradient(120deg, ${hexAlpha(c.primary, 0.14)}, ${hexAlpha(c.secondary, 0.1)})`
                    : c.surface,
                  border: `1px solid ${first ? hexAlpha(c.primary, 0.3) : hexAlpha(c.muted, 0.16)}`,
                  ...staggerStyle(i),
                } as React.CSSProperties}>
                <span className="grid h-11 w-11 place-items-center rounded-xl"
                  style={{ background: hexAlpha(c.primary, 0.12), color: c.primary }}>
                  <SectionIcon name={ICONS[i % ICONS.length]} />
                </span>
                <h3 className={`mt-4 font-semibold ${first ? "text-xl sm:text-2xl" : "text-lg"}`}>{t}</h3>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed" style={{ color: c.muted }}>{desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // grid (default — the pre-variants 3-col cards)
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      {heading}
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((_, i) => {
          const { title: t, desc } = item(i);
          return (
            <div key={i} className="sf-rv-i rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1"
              style={{ background: c.surface, border: `1px solid ${hexAlpha(c.muted, 0.16)}`, ...staggerStyle(i) } as React.CSSProperties}>
              <span className="grid h-11 w-11 place-items-center rounded-xl"
                style={{ background: hexAlpha(c.primary, 0.12), color: c.primary }}>
                <SectionIcon name={ICONS[i % ICONS.length]} />
              </span>
              <h3 className="mt-4 text-lg font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: c.muted }}>{desc}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
