import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha } from "../helpers";
import { SectionIcon } from "./icons";

const ICONS = ["sparkles", "shield", "globe", "heart", "star", "layers", "clock"];

export function Features({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const items = getObjList(section, "items");

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-2xl text-center">
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
        {subtitle ? <p className="mt-4 text-base" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
      </div>
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => (
          <div key={i} className="rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1"
            style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}` }}>
            <span className="grid h-11 w-11 place-items-center rounded-xl"
              style={{ background: hexAlpha(spec.brand.colors.primary, 0.12), color: spec.brand.colors.primary }}>
              <SectionIcon name={ICONS[i % ICONS.length]} />
            </span>
            <h3 className="mt-4 text-lg font-semibold">{typeof item.title === "string" ? item.title : ""}</h3>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: spec.brand.colors.muted }}>
              {typeof item.desc === "string" ? item.desc : ""}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
