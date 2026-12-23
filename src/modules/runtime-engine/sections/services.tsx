import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha, sectionVariant } from "../helpers";
import { staggerStyle } from "../motion";

export function Services({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const items = getObjList(section, "items");
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const item = (i: number) => ({
    title: typeof items[i].title === "string" ? items[i].title : "",
    desc: typeof items[i].desc === "string" ? items[i].desc : "",
    price: typeof items[i].price === "string" ? items[i].price : "",
  });

  const heading = (
    <div className="mx-auto max-w-2xl text-center">
      {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
      {subtitle ? <p className="mt-4 text-base" style={{ color: c.muted }}>{subtitle}</p> : null}
    </div>
  );

  const priceTag = (price: string) =>
    price ? (
      <p className="inline-flex w-fit rounded-lg px-3 py-1 text-sm font-semibold"
        style={{ background: hexAlpha(c.secondary, 0.12), color: c.secondary }}>
        {price}
      </p>
    ) : null;

  if (variant === "rows") {
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        {heading}
        <div className="mt-10">
          {items.map((_, i) => {
            const { title: t, desc, price } = item(i);
            return (
              <div key={i} className="sf-rv-i grid gap-3 border-t py-7 sm:grid-cols-[56px_1.4fr_1fr_auto] sm:items-center sm:gap-8"
                style={{ borderColor: hexAlpha(c.muted, 0.14), ...staggerStyle(i) } as React.CSSProperties}>
                <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: c.secondary }}>
                  0{i + 1}
                </span>
                <h3 className="text-lg font-semibold">{t}</h3>
                <p className="text-sm leading-relaxed" style={{ color: c.muted }}>{desc}</p>
                {priceTag(price)}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // cards (default)
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      {heading}
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {items.map((_, i) => {
          const { title: t, desc, price } = item(i);
          return (
            <div key={i} className="sf-rv-i flex flex-col rounded-2xl p-6"
              style={{ background: c.surface, border: `1px solid ${hexAlpha(c.muted, 0.16)}`, ...staggerStyle(i) } as React.CSSProperties}>
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: c.secondary }}>
                0{i + 1}
              </span>
              <h3 className="mt-3 text-lg font-semibold">{t}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed" style={{ color: c.muted }}>{desc}</p>
              {price ? <p className="mt-4">{priceTag(price)}</p> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
