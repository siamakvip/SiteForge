import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha } from "../helpers";

export function Pricing({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const plans = getObjList(section, "plans");

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-2xl text-center">
        {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
        {subtitle ? <p className="mt-4 text-base" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
      </div>
      <div className="mt-12 grid gap-6 md:grid-cols-3 items-start">
        {plans.map((plan, i) => {
          const featured = plan.featured === true;
          const features = Array.isArray(plan.features) ? plan.features.filter((f): f is string => typeof f === "string") : [];
          return (
            <div key={i} className="relative rounded-2xl p-6"
              style={{
                background: featured ? hexAlpha(spec.brand.colors.primary, 0.06) : spec.brand.colors.surface,
                border: `1px solid ${featured ? spec.brand.colors.primary : hexAlpha(spec.brand.colors.muted, 0.16)}`,
                boxShadow: featured ? `0 16px 50px ${hexAlpha(spec.brand.colors.primary, 0.18)}` : undefined,
              }}>
              {featured ? (
                <span className="absolute -top-3 start-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-[11px] font-semibold text-white rtl:translate-x-1/2"
                  style={{ background: `linear-gradient(90deg, ${spec.brand.colors.primary}, ${spec.brand.colors.secondary})` }}>
                  {spec.locale === "fa" ? "پیشنهاد ما" : "Popular"}
                </span>
              ) : null}
              <h3 className="text-lg font-bold">{typeof plan.name === "string" ? plan.name : ""}</h3>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold">{typeof plan.price === "string" ? plan.price : ""}</span>
                <span className="text-sm" style={{ color: spec.brand.colors.muted }}>{typeof plan.period === "string" ? plan.period : ""}</span>
              </div>
              <ul className="mt-5 space-y-2.5 text-sm">
                {features.map((f, j) => (
                  <li key={j} className="flex items-start gap-2.5">
                    <span style={{ color: spec.brand.colors.secondary }}>✓</span>
                    <span style={{ color: spec.brand.colors.muted }}>{f}</span>
                  </li>
                ))}
              </ul>
              <a href="#" className="mt-6 flex h-11 w-full items-center justify-center rounded-xl text-sm font-semibold transition-transform active:scale-95"
                style={featured
                  ? { background: `linear-gradient(90deg, ${spec.brand.colors.primary}, ${spec.brand.colors.secondary})`, color: "#fff" }
                  : { border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.3)}`, color: spec.brand.colors.text }}>
                {spec.locale === "fa" ? "انتخاب" : "Choose"}
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
}
