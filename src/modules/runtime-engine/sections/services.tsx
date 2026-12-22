import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha } from "../helpers";

export function Services({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const items = getObjList(section, "items");

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-2xl text-center">
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
        {subtitle ? <p className="mt-4 text-base" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
      </div>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {items.map((item, i) => (
          <div key={i} className="flex flex-col rounded-2xl p-6"
            style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}` }}>
            <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: spec.brand.colors.secondary }}>
              0{i + 1}
            </span>
            <h3 className="mt-3 text-lg font-semibold">{typeof item.title === "string" ? item.title : ""}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed" style={{ color: spec.brand.colors.muted }}>
              {typeof item.desc === "string" ? item.desc : ""}
            </p>
            {typeof item.price === "string" ? (
              <p className="mt-4 inline-flex w-fit rounded-lg px-3 py-1 text-sm font-semibold"
                style={{ background: hexAlpha(spec.brand.colors.secondary, 0.12), color: spec.brand.colors.secondary }}>
                {item.price}
              </p>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
