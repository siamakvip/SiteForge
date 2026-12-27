import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, getStrList, hexAlpha } from "../helpers";

export function Text({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const body = getStrList(section, "body");

  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="rounded-2xl p-7" style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}` }}>
        {title ? <h2 className="text-2xl font-bold tracking-tight">{title}</h2> : null}
        <div className="mt-4 space-y-4 text-base leading-relaxed" style={{ color: spec.brand.colors.muted }}>
          {body.map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </div>
    </section>
  );
}
