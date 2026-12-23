// Full site renderer — chrome (nav/footer) + page sections, themed from the spec.

import type { SiteSpec } from "@/modules/ai-gateway/spec";
import { themeVars } from "./helpers";
import { MOTION_CSS, motionOf } from "./motion";
import { SiteFooter, SiteNav } from "./site-chrome";
import { SectionRenderer } from "./sections";

/**
 * Preview sites live under /preview/{ownerId}/{slug}, so internal "/page"
 * links must be prefixed. Future custom domains will pass basePath = "".
 */
function applyBasePath(spec: SiteSpec, basePath: string): SiteSpec {
  if (!basePath) return spec;
  const fixed = JSON.parse(JSON.stringify(spec)) as SiteSpec;
  const hrefKeys = ["ctaHref", "secondaryHref", "buttonHref", "ctaLabelHref"];
  for (const page of fixed.pages) {
    for (const section of page.sections) {
      for (const key of hrefKeys) {
        const v = section.props[key];
        if (typeof v === "string" && v.startsWith("/")) section.props[key] = basePath + v;
      }
    }
  }
  for (const n of fixed.nav) n.pageSlug = `${basePath}/${n.pageSlug}`;
  for (const col of fixed.footer.columns) {
    for (const l of col.links) {
      if (l.href.startsWith("/") && !l.href.startsWith("//")) l.href = basePath + l.href;
    }
  }
  return fixed;
}

export function SiteRenderer({ spec, activeSlug, basePath = "" }: { spec: SiteSpec; activeSlug: string; basePath?: string }) {
  const page = spec.pages.find((p) => p.slug === activeSlug) ?? spec.pages[0];
  const themed = applyBasePath(spec, basePath);

  return (
    <div
      data-sf
      data-motion={motionOf(themed)}
      dir={themed.locale === "fa" ? "rtl" : "ltr"}
      lang={themed.locale}
      style={themeVars(themed)}
      className="min-h-screen"
    >
      {/* Heading font pairing: every generated heading inherits the preset's
          heading family via CSS var, so sections need no per-section styling. */}
      <style>{`[data-sf] h1,[data-sf] h2,[data-sf] h3,[data-sf] h4{font-family:var(--sf-font-heading,inherit);}`}</style>
      {/* Motion library: scroll-reveal + hover/idle effects, CSS-only. */}
      <style>{MOTION_CSS}</style>
      <SiteNav spec={themed} activeSlug={basePath ? `${basePath}/${page.slug}` : page.slug} />
      <main>
        {page.sections.map((section) => (
          <SectionRenderer key={section.id} section={section} spec={themed} />
        ))}
      </main>
      <SiteFooter spec={themed} />
    </div>
  );
}
