import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, getStrList, hexAlpha } from "../helpers";

export function About({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title", "About");
  const body = getStrList(section, "body");
  const points = getStrList(section, "points");

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="grid items-start gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
          <div className="mt-6 space-y-4 text-base leading-relaxed" style={{ color: spec.brand.colors.muted }}>
            {body.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </div>
        {points.length > 0 ? (
          <ul className="space-y-3 rounded-2xl p-6" style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}` }}>
            {points.map((p, i) => (
              <li key={i} className="flex items-start gap-3 text-sm font-medium">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white"
                  style={{ background: spec.brand.colors.primary }}>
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
