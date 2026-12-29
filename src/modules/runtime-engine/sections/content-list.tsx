// content-list: renders items from a contentType defined in the spec.
import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, gradientFor, hexAlpha } from "../helpers";
import { SfImage } from "../media";

export function ContentList({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const ctName = getStr(section, "contentType");
  const ct = spec.contentTypes?.find((c) => c.name === ctName);
  const items = ct?.items ?? [];

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-2xl text-center">
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
        {subtitle ? <p className="mt-4 text-base" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
      </div>
      {items.length === 0 ? (
        <p className="mt-10 text-center text-sm" style={{ color: spec.brand.colors.muted }}>
          {spec.locale === "fa" ? "هنوز موردی ثبت نشده است." : "Nothing here yet."}
        </p>
      ) : (
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => {
            const titleField = ct?.fields.find((f) => f.type === "text") ?? ct?.fields[0];
            const titleVal = typeof item[titleField?.name ?? "title"] === "string"
              ? String(item[titleField?.name ?? "title"])
              : `${ct?.label ?? "Item"} ${i + 1}`;
            const imageField = ct?.fields.find((f) => f.type === "image");
            // Phase 2 (S4): the image field holds a sf-media ref (pipeline-
            // generated or user-uploaded); anything else is a legacy text
            // label → gradient placeholder keeps the old look.
            const imageValue = imageField && typeof item[imageField.name] === "string" ? (item[imageField.name] as string) : "";
            const imageLabel = imageField && typeof item[imageField.name] === "string" ? String(item[imageField.name]) : titleVal;
            const descField = ct?.fields.find((f) => f.type === "textarea");
            const descVal = descField && typeof item[descField.name] === "string" ? String(item[descField.name]) : "";
            const numberFields = ct?.fields.filter((f) => f.type === "number") ?? [];
            const dateField = ct?.fields.find((f) => f.type === "date");
            const boolFields = ct?.fields.filter((f) => f.type === "boolean") ?? [];

            return (
              <article key={i} className="overflow-hidden rounded-2xl transition-transform duration-200 hover:-translate-y-1"
                style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}` }}>
                <SfImage
                  refValue={imageField ? imageValue : null}
                  alt={titleVal}
                  seed={titleVal}
                  seedIndex={i}
                  aspect="4 / 3"
                  gradient={gradientFor(titleVal, spec, i)}
                  className="h-36"
                >
                  <span className="absolute bottom-3 start-3 rounded-lg px-2.5 py-1 text-xs font-bold text-white" style={{ background: "rgba(0,0,0,0.3)" }}>
                    {imageLabel.slice(0, 1)}
                  </span>
                  {boolFields.map((f) =>
                    item[f.name] === true ? (
                      <span key={f.name} className="absolute top-3 end-3 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white"
                        style={{ background: spec.brand.colors.secondary }}>
                        {f.label}
                      </span>
                    ) : null
                  )}
                </SfImage>
                <div className="p-5">
                  <h3 className="text-base font-semibold leading-snug">{titleVal}</h3>
                  {descVal ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed" style={{ color: spec.brand.colors.muted }}>{descVal}</p> : null}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs" style={{ color: spec.brand.colors.muted }}>
                    {dateField && typeof item[dateField.name] === "string" ? <span>{String(item[dateField.name])}</span> : null}
                    {numberFields.map((f) =>
                      typeof item[f.name] === "number" ? (
                        <span key={f.name} className="rounded-full px-2 py-0.5 font-semibold"
                          style={{ background: hexAlpha(spec.brand.colors.primary, 0.12), color: spec.brand.colors.primary }}>
                          {f.label}: {String(item[f.name])}
                        </span>
                      ) : null
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
