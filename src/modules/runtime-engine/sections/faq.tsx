import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha, sectionVariant } from "../helpers";
import { staggerStyle } from "../motion";

export function Faq({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const items = getObjList(section, "items");
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const qa = (i: number) => ({
    q: typeof items[i].q === "string" ? items[i].q : "",
    a: typeof items[i].a === "string" ? items[i].a : "",
  });

  const card = (i: number) => {
    const { q, a } = qa(i);
    return (
      <details key={i} className="sf-rv-i group rounded-2xl px-5 py-4"
        style={{ background: c.surface, border: `1px solid ${hexAlpha(c.muted, 0.16)}`, ...staggerStyle(i) } as React.CSSProperties}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
          {q}
          <span className="transition-transform group-open:rotate-45" style={{ color: c.primary }}>+</span>
        </summary>
        <p className="mt-3 text-sm leading-relaxed" style={{ color: c.muted }}>{a}</p>
      </details>
    );
  };

  if (variant === "columns") {
    // Two-column masonry-style FAQ (columns keep each card whole).
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="text-center">
          {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
        </div>
        <div className="mt-10 columns-1 gap-4 md:columns-2">
          {items.map((_, i) => (
            <div key={i} className="mb-4 break-inside-avoid">{card(i)}</div>
          ))}
        </div>
      </section>
    );
  }

  // accordion (default — single column list)
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="text-center">
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
      </div>
      <div className="mt-10 space-y-3">{items.map((_, i) => card(i))}</div>
    </section>
  );
}
