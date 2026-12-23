import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha, sectionVariant } from "../helpers";
import { staggerStyle } from "../motion";

export function Stats({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const items = getObjList(section, "items");
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const stat = (item: Record<string, unknown>, i: number) => ({
    value: typeof item.value === "string" ? item.value : "",
    label: typeof item.label === "string" ? item.label : "",
    i,
  });

  if (variant === "plain") {
    // No band: oversized numbers with hairline column dividers.
    return (
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-2 sm:grid-cols-4">
          {items.map((raw, i) => {
            const { value, label, i: idx } = stat(raw, i);
            return (
              <div key={i} className="sf-rv-i px-4 py-6 text-center"
                style={{ borderInlineStart: idx % 2 === 1 ? `1px solid ${hexAlpha(c.muted, 0.14)}` : undefined, ...staggerStyle(i) } as React.CSSProperties}>
                <p className="text-4xl font-extrabold tracking-tight sm:text-5xl" style={{ color: c.primary }}>{value}</p>
                <p className="mt-2 text-xs font-medium sm:text-sm" style={{ color: c.muted }}>{label}</p>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // band (default — gradient band)
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="grid grid-cols-2 gap-4 rounded-3xl p-8 sm:grid-cols-4 sm:p-10"
        style={{ background: `linear-gradient(120deg, ${hexAlpha(c.primary, 0.1)}, ${hexAlpha(c.secondary, 0.08)})`, border: `1px solid ${hexAlpha(c.primary, 0.2)}` }}>
        {items.map((raw, i) => {
          const { value, label } = stat(raw, i);
          return (
            <div key={i} className="sf-rv-i text-center" style={staggerStyle(i) as React.CSSProperties}>
              <p className="text-3xl font-extrabold sm:text-4xl" style={{ color: c.primary }}>{value}</p>
              <p className="mt-1.5 text-xs font-medium sm:text-sm" style={{ color: c.muted }}>{label}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
