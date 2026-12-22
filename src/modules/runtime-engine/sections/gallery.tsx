import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, gradientFor, hexAlpha, itemStr } from "../helpers";

export function Gallery({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const items = getObjList(section, "items");

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-2xl text-center">
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
        {subtitle ? <p className="mt-4 text-base" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
      </div>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => {
          const caption = itemStr(item, "caption", `Item ${i + 1}`);
          const gradient = typeof item.gradient === "string" && item.gradient ? item.gradient : gradientFor(caption, spec, i);
          return (
            <figure key={i} className="group overflow-hidden rounded-2xl"
              style={{ border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}`, background: spec.brand.colors.surface }}>
              <div className="relative h-52 transition-transform duration-300 group-hover:scale-[1.02]" style={{ background: gradient }} aria-hidden="true">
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
