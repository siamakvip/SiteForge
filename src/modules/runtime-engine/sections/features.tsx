import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getObjList, getStr, hexAlpha, radiusOf, sectionPad, headingStack, headingStyle, designOf, motionClass } from "../helpers";
import { SectionIcon, pickIcon } from "./icons";

/**
 * Features — three layout variants (Phase 1):
 * - grid: 3-col cards (previous look, kept)
 * - list: horizontal rows with leading icons, editorial rhythm
 * - strip: numbered minimal strips, no boxes
 * Headings follow the design.align token (kills the "every header centered"
 * cliché); icons come from pickIcon() (kills the 7-icon rotation cliché).
 */
export function Features({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const variant = section.variant ?? "grid";
  if (variant === "list") return <FeaturesList section={section} spec={spec} />;
  if (variant === "strip") return <FeaturesStrip section={section} spec={spec} />;
  return <FeaturesGrid section={section} spec={spec} />;
}

function SectionHead({ spec, title, subtitle }: { spec: SiteSpec; title: string; subtitle?: string }) {
  const align = designOf(spec).align;
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {title ? <h2 className="text-3xl font-bold tracking-tight sm:text-4xl" style={{ fontFamily: headingStack(spec.brand.font, spec.locale), ...headingStyle(spec.brand.font, spec.locale) }}>{title}</h2> : null}
      {subtitle ? <p className="mt-4 text-base" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
    </div>
  );
}

function FeaturesGrid({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const items = getObjList(section, "items");
  const pad = sectionPad(spec);

  return (
    <section className={`mx-auto max-w-6xl px-4 py-16 sm:px-6 ${motionClass(spec)}`} style={{ paddingTop: pad.y, paddingBottom: pad.y }}>
      <SectionHead spec={spec} title={title} subtitle={subtitle} />
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" style={{ gap: pad.gap }}>
        {items.map((item, i) => {
          const itemTitle = typeof item.title === "string" ? item.title : "";
          return (
            <div key={i} className="sf-hoverable rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1"
              style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}`, borderRadius: radiusOf(spec, "lg") }}>
              <span className="grid h-11 w-11 place-items-center rounded-xl"
                style={{ background: hexAlpha(spec.brand.colors.primary, 0.12), color: spec.brand.colors.primary, borderRadius: radiusOf(spec, "md") }}>
                <SectionIcon name={pickIcon(itemTitle, section.id, item.icon)} />
              </span>
              <h3 className="mt-4 text-lg font-semibold">{itemTitle}</h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: spec.brand.colors.muted }}>
                {typeof item.desc === "string" ? item.desc : ""}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function FeaturesList({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const items = getObjList(section, "items");
  const pad = sectionPad(spec);

  return (
    <section className={`mx-auto max-w-5xl px-4 sm:px-6 ${motionClass(spec)}`} style={{ paddingTop: pad.y, paddingBottom: pad.y }}>
      <SectionHead spec={spec} title={title} subtitle={subtitle} />
      <div className="mt-10 divide-y" style={{ borderColor: hexAlpha(spec.brand.colors.muted, 0.14) }}>
        {items.map((item, i) => {
          const itemTitle = typeof item.title === "string" ? item.title : "";
          return (
            <div key={i} className="flex items-start gap-5 py-7">
              <span className="mt-0.5 grid h-12 w-12 shrink-0 place-items-center"
                style={{ background: hexAlpha(spec.brand.colors.primary, 0.1), color: spec.brand.colors.primary, borderRadius: radiusOf(spec, "md") }}>
                <SectionIcon name={pickIcon(itemTitle, section.id, item.icon)} />
              </span>
              <div>
                <h3 className="text-lg font-semibold">{itemTitle}</h3>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed" style={{ color: spec.brand.colors.muted }}>
                  {typeof item.desc === "string" ? item.desc : ""}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function FeaturesStrip({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title");
  const subtitle = getStr(section, "subtitle");
  const items = getObjList(section, "items");
  const pad = sectionPad(spec);
  const align = designOf(spec).align;

  return (
    <section className={`mx-auto max-w-6xl px-4 sm:px-6 ${motionClass(spec)}`} style={{ paddingTop: pad.y, paddingBottom: pad.y }}>
      <SectionHead spec={spec} title={title} subtitle={subtitle} />
      <div className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => {
          const itemTitle = typeof item.title === "string" ? item.title : "";
          return (
            <div key={i} className="border-t-2 pt-5" style={{ borderColor: hexAlpha(spec.brand.colors.primary, 0.5), textAlign: align === "center" ? "center" : "start" }}>
              <span className="text-sm font-bold tabular-nums" style={{ color: spec.brand.colors.primary }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-lg font-semibold">{itemTitle}</h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: spec.brand.colors.muted }}>
                {typeof item.desc === "string" ? item.desc : ""}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
