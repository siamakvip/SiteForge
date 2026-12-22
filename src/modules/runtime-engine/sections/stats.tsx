import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, hexAlpha } from "../helpers";

export function Stats({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const items = getObjList(section, "items");

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="grid grid-cols-2 gap-4 rounded-3xl p-8 sm:grid-cols-4 sm:p-10"
        style={{ background: `linear-gradient(120deg, ${hexAlpha(spec.brand.colors.primary, 0.1)}, ${hexAlpha(spec.brand.colors.secondary, 0.08)})`, border: `1px solid ${hexAlpha(spec.brand.colors.primary, 0.2)}` }}>
        {items.map((item, i) => (
          <div key={i} className="text-center">
            <p className="text-3xl font-extrabold sm:text-4xl" style={{ color: spec.brand.colors.primary }}>
              {typeof item.value === "string" ? item.value : ""}
            </p>
            <p className="mt-1.5 text-xs font-medium sm:text-sm" style={{ color: spec.brand.colors.muted }}>
              {typeof item.label === "string" ? item.label : ""}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
