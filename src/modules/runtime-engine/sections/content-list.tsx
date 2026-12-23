// content-list: renders items from a contentType defined in the spec.
import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, gradientFor, hexAlpha, sectionVariant } from "../helpers";
import { staggerStyle } from "../motion";

export function ContentList({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const ctName = getStr(section, "contentType");
  const ct = spec.contentTypes?.find((c) => c.name === ctName);
  const items = ct?.items ?? [];
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const heading = (
    <div className="mx-auto max-w-2xl text-center">
      {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
      {subtitle ? <p className="mt-4 text-base" style={{ color: c.muted }}>{subtitle}</p> : null}
    </div>
  );

  const empty = (
    <p className="mt-10 text-center text-sm" style={{ color: c.muted }}>
      {spec.locale === "fa" ? "هنوز موردی ثبت نشده است." : "Nothing here yet."}
    </p>
  );

  const resolve = (item: Record<string, unknown>, i: number) => {
    const titleField = ct?.fields.find((f) => f.type === "text") ?? ct?.fields[0];
    const titleVal = typeof item[titleField?.name ?? "title"] === "string"
      ? String(item[titleField?.name ?? "title"])
      : `${ct?.label ?? "Item"} ${i + 1}`;
    const imageField = ct?.fields.find((f) => f.type === "image");
    const imageLabel = imageField && typeof item[imageField.name] === "string" ? String(item[imageField.name]) : titleVal;
    const descField = ct?.fields.find((f) => f.type === "textarea");
    const descVal = descField && typeof item[descField.name] === "string" ? String(item[descField.name]) : "";
    const numberFields = ct?.fields.filter((f) => f.type === "number") ?? [];
    const dateField = ct?.fields.find((f) => f.type === "date");
    const boolFields = ct?.fields.filter((f) => f.type === "boolean") ?? [];
    return { titleVal, imageLabel, descVal, numberFields, dateField, boolFields };
  };

  const metaChips = (item: Record<string, unknown>, r: ReturnType<typeof resolve>) => (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs" style={{ color: c.muted }}>
      {r.dateField && typeof item[r.dateField.name] === "string" ? <span>{String(item[r.dateField.name])}</span> : null}
      {r.numberFields.map((f) =>
        typeof item[f.name] === "number" ? (
          <span key={f.name} className="rounded-full px-2 py-0.5 font-semibold"
            style={{ background: hexAlpha(c.primary, 0.12), color: c.primary }}>
            {f.label}: {String(item[f.name])}
          </span>
        ) : null
      )}
    </div>
  );

  if (variant === "rows") {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-24">
        {heading}
        {items.length === 0 ? empty : (
          <div className="mt-10">
            {items.map((item, i) => {
              const r = resolve(item, i);
              return (
                <article key={i} className="sf-rv-i grid gap-4 border-t py-6 sm:grid-cols-[110px_1fr] sm:gap-6"
                  style={{ borderColor: hexAlpha(c.muted, 0.14), ...staggerStyle(i) } as React.CSSProperties}>
                  <div className="relative h-20 rounded-xl" style={{ background: gradientFor(r.titleVal, spec, i) }} aria-hidden="true">
                    {r.boolFields.map((f) =>
                      item[f.name] === true ? (
                        <span key={f.name} className="absolute -top-1.5 end-2 rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                          style={{ background: c.secondary }}>
                          {f.label}
                        </span>
                      ) : null
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold leading-snug">{r.titleVal}</h3>
                    {r.descVal ? <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed" style={{ color: c.muted }}>{r.descVal}</p> : null}
                    {metaChips(item, r)}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  // cards (default)
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      {heading}
      {items.length === 0 ? empty : (
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => {
            const r = resolve(item, i);
            return (
              <article key={i} className="sf-rv-i overflow-hidden rounded-2xl transition-transform duration-200 hover:-translate-y-1"
                style={{ background: c.surface, border: `1px solid ${hexAlpha(c.muted, 0.16)}`, ...staggerStyle(i) } as React.CSSProperties}>
                <div className="relative h-36" style={{ background: gradientFor(r.titleVal, spec, i) }} aria-hidden="true">
                  <span className="absolute bottom-3 start-3 rounded-lg px-2.5 py-1 text-xs font-bold text-white" style={{ background: "rgba(0,0,0,0.3)" }}>
                    {r.imageLabel.slice(0, 1)}
                  </span>
                  {r.boolFields.map((f) =>
                    item[f.name] === true ? (
                      <span key={f.name} className="absolute top-3 end-3 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white"
                        style={{ background: c.secondary }}>
                        {f.label}
                      </span>
                    ) : null
                  )}
                </div>
                <div className="p-5">
                  <h3 className="text-base font-semibold leading-snug">{r.titleVal}</h3>
                  {r.descVal ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed" style={{ color: c.muted }}>{r.descVal}</p> : null}
                  {metaChips(item, r)}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
