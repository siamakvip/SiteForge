import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, getStrList, hexAlpha, sectionVariant } from "../helpers";

export function Text({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const body = getStrList(section, "body");
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const copy = (
    <div className="mt-4 space-y-4 text-base leading-relaxed" style={{ color: c.muted }}>
      {body.map((p, i) => <p key={i}>{p}</p>)}
    </div>
  );

  if (variant === "narrow") {
    // Bare typography, no card.
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-20">
        {title ? <h2 className="text-2xl font-bold tracking-tight">{title}</h2> : null}
        {copy}
      </section>
    );
  }

  // card (default)
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="rounded-2xl p-7" style={{ background: c.surface, border: `1px solid ${hexAlpha(c.muted, 0.16)}` }}>
        {title ? <h2 className="text-2xl font-bold tracking-tight">{title}</h2> : null}
        {copy}
      </div>
    </section>
  );
}
