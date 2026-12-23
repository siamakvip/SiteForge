import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, gradientFor, hexAlpha, itemStr, sectionVariant } from "../helpers";
import { staggerStyle } from "../motion";

export function Gallery({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const items = getObjList(section, "items");
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const heading = (
    <div className="mx-auto max-w-2xl text-center">
      {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
      {subtitle ? <p className="mt-4 text-base" style={{ color: c.muted }}>{subtitle}</p> : null}
    </div>
  );

  const tile = (item: Record<string, unknown>, i: number, heightClass: string) => {
    const caption = itemStr(item, "caption", `Item ${i + 1}`);
    const gradient = typeof item.gradient === "string" && item.gradient ? item.gradient : gradientFor(caption, spec, i);
    return (
      <figure key={i} className={`sf-rv-i group overflow-hidden rounded-2xl ${heightClass}`}
        style={{ border: `1px solid ${hexAlpha(c.muted, 0.16)}`, background: c.surface, ...staggerStyle(i) } as React.CSSProperties}>
        <div className="relative h-52 transition-transform duration-300 group-hover:scale-[1.02]" style={{ background: gradient }} aria-hidden="true">
          <span className="absolute bottom-3 end-3 grid h-10 w-10 place-items-center rounded-full text-sm font-bold text-white"
            style={{ background: hexAlpha("#000000", 0.25) }}>
            {caption.slice(0, 1)}
          </span>
        </div>
        <figcaption className="px-4 py-3 text-sm font-medium">{caption}</figcaption>
      </figure>
    );
  };

  if (variant === "masonry") {
    // CSS-columns masonry with alternating tile heights (no JS layout lib).
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        {heading}
        <div className="mt-12 columns-1 gap-5 sm:columns-2 lg:columns-3">
          {items.map((item, i) => {
            const caption = itemStr(item, "caption", `Item ${i + 1}`);
            const gradient = typeof item.gradient === "string" && item.gradient ? item.gradient : gradientFor(caption, spec, i);
            const tall = i % 3 === 1;
            return (
              <figure key={i} className="sf-rv-i group mb-5 break-inside-avoid overflow-hidden rounded-2xl"
                style={{ border: `1px solid ${hexAlpha(c.muted, 0.16)}`, background: c.surface, ...staggerStyle(i) } as React.CSSProperties}>
                <div className={`relative transition-transform duration-300 group-hover:scale-[1.02] ${tall ? "h-72" : "h-48"}`}
                  style={{ background: gradient }} aria-hidden="true">
                  <span className="absolute bottom-3 end-3 grid h-10 w-10 place-items-center rounded-full text-sm font-bold text-white"
                    style={{ background: hexAlpha("#000000", 0.25) }}>
                    {caption.slice(0, 1)}
                  </span>
                </div>
                <figcaption className="px-4 py-3 text-sm font-medium">{caption}</figcaption>
              </figure>
            );
          })}
        </div>
      </section>
    );
  }

  // grid (default)
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      {heading}
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => tile(item, i, ""))}
      </div>
    </section>
  );
}
