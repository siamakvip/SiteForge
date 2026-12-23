import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, getStrList, hexAlpha, sectionVariant } from "../helpers";
import { staggerStyle } from "../motion";

export function About({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title", "About");
  const body = getStrList(section, "body");
  const points = getStrList(section, "points");
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const copy = (
    <div className="space-y-4 text-base leading-relaxed" style={{ color: c.muted }}>
      {body.map((p, i) => <p key={i}>{p}</p>)}
    </div>
  );

  if (variant === "split") {
    // Copy left, brand panel right (gradient + logo + points as chips).
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
            <div className="mt-6">{copy}</div>
          </div>
          <div className="relative overflow-hidden rounded-3xl p-8"
            style={{ background: `linear-gradient(140deg, ${hexAlpha(c.primary, 0.2)}, ${hexAlpha(c.secondary, 0.14)})`, border: `1px solid ${hexAlpha(c.primary, 0.28)}` }}>
            <span className="grid h-14 w-14 place-items-center rounded-2xl text-xl font-bold text-white"
              style={{ background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})` }}>
              {spec.brand.logoText}
            </span>
            <p className="mt-5 text-lg font-bold">{spec.brand.name}</p>
            <p className="mt-1 text-sm" style={{ color: c.muted }}>{spec.brand.tagline}</p>
            {points.length > 0 ? (
              <ul className="mt-6 flex flex-wrap gap-2">
                {points.map((p, i) => (
                  <li key={i} className="sf-rv-i rounded-full px-3 py-1.5 text-xs font-medium"
                    style={{ background: hexAlpha(c.bg, 0.6), color: c.text, ...staggerStyle(i) } as React.CSSProperties}>
                    {p}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  // panel (default — text + checklist card)
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="grid items-start gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
          <div className="mt-6">{copy}</div>
        </div>
        {points.length > 0 ? (
          <ul className="space-y-3 rounded-2xl p-6" style={{ background: c.surface, border: `1px solid ${hexAlpha(c.muted, 0.16)}` }}>
            {points.map((p, i) => (
              <li key={i} className="sf-rv-i flex items-start gap-3 text-sm font-medium"
                style={staggerStyle(i) as React.CSSProperties}>
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white"
                  style={{ background: c.primary }}>
                  ✓
                </span>
                {p}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
