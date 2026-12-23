import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha } from "../helpers";

export function Faq({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const items = getObjList(section, "items");

  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="text-center">
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
      </div>
      <div className="mt-10 space-y-3">
        {items.map((item, i) => {
          const q = typeof item.q === "string" ? item.q : "";
          const a = typeof item.a === "string" ? item.a : "";
          return (
            <details key={i} className="group rounded-2xl px-5 py-4" style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}` }}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                {q}
                <span className="transition-transform group-open:rotate-45" style={{ color: spec.brand.colors.primary }}>+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed" style={{ color: spec.brand.colors.muted }}>{a}</p>
            </details>
          );
        })}
      </div>
    </section>
  );
}
