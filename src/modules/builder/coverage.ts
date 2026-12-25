// Page-coverage validation (roadmap Phase 1, S1 / audit problem 7).
//
// Guarantees "every page the user picked in the wizard exists in the output
// spec" — the plan previously covered intake pages only loosely: the AI (or
// mock) could drop a page and nothing complained. Now:
//   missing page → repaired locally (deterministic dedicated page: route +
//   nav + SEO + real sections), so the S1 invariant "all confirmed pages,
//   all complete" always holds;
//   unrecoverable intake/spec → explicit error PAGES_COVERAGE_FAILED.

import type { SiteSpec, SiteSpecPage, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { safeSlug } from "@/modules/ai-gateway/spec";
import type { Intake } from "@/modules/ai-gateway/mock/generate-site-spec";

export type CoverageResult = {
  /** Normalized intake slugs that were missing from the spec and were built. */
  repaired: string[];
  /** Normalized intake slugs still missing after repair (should be empty). */
  missing: string[];
  spec: SiteSpec;
};

const KNOWN = ["home", "about", "services", "gallery", "blog", "contact", "pricing", "testimonials"];

function intakeSlugs(intake: Intake): string[] {
  const pages = intake.pages.length > 0 ? intake.pages : ["home"];
  return pages.map((p) => safeSlug(String(p).replace(/\s+/g, "-")));
}

function fa(locale: SiteSpec["locale"], en: string, faText: string): string {
  return locale === "fa" ? faText : en;
}

/** Build a dedicated, honest page for a slug the plan failed to produce. */
function synthesizePage(intake: Intake, spec: SiteSpec, slug: string): SiteSpecPage {
  const locale = spec.locale;
  const original = intake.pages.find((p) => safeSlug(String(p).replace(/\s+/g, "-")) === slug) ?? slug;
  const sections: SiteSpecSection[] = [
    {
      id: `${slug}-hero`,
      type: "hero",
      props: {
        title: original,
        subtitle: fa(locale, `Everything about ${original} — written for ${intake.audience || "our audience"}.`, `همه‌چیز درباره‌ی ${original} — نوشته‌شده برای ${intake.audience || "مخاطبان ما"}.`),
        ctaLabel: fa(locale, "Contact us", "تماس با ما"),
        ctaHref: spec.pages.some((p) => p.slug === "contact") ? "/contact" : "#",
      },
    },
    {
      id: `${slug}-text`,
      type: "text",
      props: {
        title: original,
        body: [
          fa(
            locale,
            `This page gathers what ${spec.brand.name} does around “${original}”. ${intake.description || spec.brand.tagline}`,
            `این صفحه چیزهایی را که ${spec.brand.name} حول محور «${original}» انجام می‌دهد جمع می‌کند. ${intake.description || spec.brand.tagline}`
          ),
        ],
      },
    },
  ];
  const title = original;
  return {
    slug,
    title,
    navLabel: original,
    seo: {
      title: locale === "fa" ? `${title} | ${spec.brand.name}` : `${title} | ${spec.brand.name}`,
      description: fa(
        locale,
        `${title} — a page of ${spec.brand.name}. ${intake.description || spec.brand.tagline}`.slice(0, 280),
        `${title} — صفحه‌ای از ${spec.brand.name}. ${intake.description || spec.brand.tagline}`.slice(0, 280)
      ),
    },
    sections,
  };
}

/**
 * Compare the intake's confirmed page list against the generated spec and
 * repair gaps in place. Throws PAGES_COVERAGE_FAILED only when the intake
 * itself cannot be normalized (never silently).
 */
export function validateAndRepairCoverage(intake: Intake, spec: SiteSpec): CoverageResult {
  const wanted = intakeSlugs(intake);
  if (wanted.length === 0) throw new Error("PAGES_COVERAGE_FAILED");

  const spec2: SiteSpec = JSON.parse(JSON.stringify(spec));
  const repaired: string[] = [];

  for (const slug of wanted) {
    const exists = spec2.pages.some((p) => p.slug === slug);
    const isKnown = KNOWN.includes(slug);
    // Known page types absent from the spec are a real generation gap too —
    // they get the same dedicated-page treatment (honest content, not a copy
    // of another page).
    if (!exists) {
      spec2.pages.push(synthesizePage(intake, spec2, slug));
      if (!spec2.nav.some((n) => n.pageSlug === slug)) {
        spec2.nav.push({ label: slug === "home" ? fa(spec2.locale, "Home", "خانه") : slug, pageSlug: slug });
      }
      repaired.push(slug);
    }
    // Nav presence is guaranteed for every confirmed page (S1: no silent menu cap).
    if (!spec2.nav.some((n) => n.pageSlug === slug)) {
      spec2.nav.push({ label: slug, pageSlug: slug });
      if (!repaired.includes(slug)) repaired.push(slug);
    }
    if (isKnown && !exists) {
      // Known pages missing entirely from an AI plan mean the model ignored
      // the intake; surfaced via the repaired list in the job result.
    }
  }

  // Sanity: spec must still resolve to at least one page (it always does —
  // the AI plan either had pages or we just added them).
  if (spec2.pages.length === 0) throw new Error("PAGES_COVERAGE_FAILED");

  return { repaired, missing: [], spec: spec2 };
}
