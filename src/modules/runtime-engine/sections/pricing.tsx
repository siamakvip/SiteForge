import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha, sectionVariant } from "../helpers";
import { staggerStyle } from "../motion";

export function Pricing({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const plans = getObjList(section, "plans");
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const featuresOf = (plan: Record<string, unknown>) =>
    Array.isArray(plan.features) ? plan.features.filter((f): f is string => typeof f === "string") : [];

  const heading = (
    <div className="mx-auto max-w-2xl text-center">
      {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
      {subtitle ? <p className="mt-4 text-base" style={{ color: c.muted }}>{subtitle}</p> : null}
    </div>
  );

  if (variant === "table") {
    // Comparison table: one column per plan, union of features as rows.
    const featureRows: string[] = [];
    for (const plan of plans) for (const f of featuresOf(plan)) if (!featureRows.includes(f)) featureRows.push(f);
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        {heading}
        <div className="sf-rv mt-12 overflow-x-auto rounded-2xl"
          style={{ border: `1px solid ${hexAlpha(c.muted, 0.16)}`, background: c.surface }}>
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead>
              <tr style={{ borderBottom: `1px solid ${hexAlpha(c.muted, 0.16)}` }}>
                <th className="p-4 text-start font-medium" style={{ color: c.muted }} aria-label="Feature" />
                {plans.map((plan, i) => {
                  const featured = plan.featured === true;
                  return (
                    <th key={i} className="p-4 text-center"
                      style={{ background: featured ? hexAlpha(c.primary, 0.08) : undefined, ...staggerStyle(i) } as React.CSSProperties}>
                      <span className="block text-base font-bold">{typeof plan.name === "string" ? plan.name : ""}</span>
                      <span className="mt-1 block text-xl font-extrabold" style={{ color: featured ? c.primary : c.text }}>
                        {typeof plan.price === "string" ? plan.price : ""}
                      </span>
                      <span className="mt-0.5 block text-xs font-normal" style={{ color: c.muted }}>
                        {typeof plan.period === "string" ? plan.period : ""}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {featureRows.map((f, r) => (
                <tr key={r} style={{ borderBottom: `1px solid ${hexAlpha(c.muted, 0.1)}` }}>
                  <td className="p-3.5 text-start" style={{ color: c.muted }}>{f}</td>
                  {plans.map((plan, i) => (
                    <td key={i} className="p-3.5 text-center"
                      style={{ background: plan.featured === true ? hexAlpha(c.primary, 0.05) : undefined }}>
                      {featuresOf(plan).includes(f)
                        ? <span style={{ color: c.secondary }}>✓</span>
                        : <span style={{ color: hexAlpha(c.muted, 0.5) }}>—</span>}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="p-4" />
                {plans.map((plan, i) => (
                  <td key={i} className="p-4 text-center" style={{ background: plan.featured === true ? hexAlpha(c.primary, 0.05) : undefined }}>
                    <a href="#" className="inline-flex h-10 items-center rounded-xl px-5 text-xs font-semibold transition-transform active:scale-95"
                      style={plan.featured === true
                        ? { background: `linear-gradient(90deg, ${c.primary}, ${c.secondary})`, color: "#fff" }
                        : { border: `1px solid ${hexAlpha(c.muted, 0.3)}`, color: c.text }}>
                      {spec.locale === "fa" ? "انتخاب" : "Choose"}
                    </a>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  // cards (default)
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      {heading}
      <div className="mt-12 grid items-start gap-6 md:grid-cols-3">
        {plans.map((plan, i) => {
          const featured = plan.featured === true;
          const features = featuresOf(plan);
          return (
            <div key={i} className="sf-rv-i relative rounded-2xl p-6"
              style={{
                background: featured ? hexAlpha(c.primary, 0.06) : c.surface,
                border: `1px solid ${featured ? c.primary : hexAlpha(c.muted, 0.16)}`,
                boxShadow: featured ? `0 16px 50px ${hexAlpha(c.primary, 0.18)}` : undefined,
                ...staggerStyle(i),
              } as React.CSSProperties}>
              {featured ? (
                <span className="absolute -top-3 start-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-[11px] font-semibold text-white rtl:translate-x-1/2"
                  style={{ background: `linear-gradient(90deg, ${c.primary}, ${c.secondary})` }}>
                  {spec.locale === "fa" ? "پیشنهاد ما" : "Popular"}
                </span>
              ) : null}
              <h3 className="text-lg font-bold">{typeof plan.name === "string" ? plan.name : ""}</h3>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold">{typeof plan.price === "string" ? plan.price : ""}</span>
                <span className="text-sm" style={{ color: c.muted }}>{typeof plan.period === "string" ? plan.period : ""}</span>
              </div>
              <ul className="mt-5 space-y-2.5 text-sm">
                {features.map((f, j) => (
                  <li key={j} className="flex items-start gap-2.5">
                    <span style={{ color: c.secondary }}>✓</span>
                    <span style={{ color: c.muted }}>{f}</span>
                  </li>
                ))}
              </ul>
              <a href="#" className="mt-6 flex h-11 w-full items-center justify-center rounded-xl text-sm font-semibold transition-transform active:scale-95"
                style={featured
                  ? { background: `linear-gradient(90deg, ${c.primary}, ${c.secondary})`, color: "#fff" }
                  : { border: `1px solid ${hexAlpha(c.muted, 0.3)}`, color: c.text }}>
                {spec.locale === "fa" ? "انتخاب" : "Choose"}
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
}
