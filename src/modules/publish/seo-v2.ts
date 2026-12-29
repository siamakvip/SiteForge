// Roadmap V3 (SEO v2): social cards + structured data for published sites.
//
// Phase 4 already ships per-page title/description/canonical/OG plus
// host-aware sitemap.xml/robots.txt. V3 adds the second SEO layer:
//   - Twitter card metadata derived from the same data as OG
//   - JSON-LD structured data: WebSite + Organization on the home page,
//     BreadcrumbList on every page, FAQPage wherever a faq section exists
//   - sitemap lastmod support (see sitePageUrls' optional lastModified)
//
// Everything here is pure and unit-tested; public-view.tsx does the db and
// JSX plumbing only.

import type { SiteSpec, SiteSpecPage } from "@/modules/ai-gateway/spec";
import { isMediaRef } from "@/modules/media/refs";

export type TwitterCardMeta = {
  card: "summary_large_image" | "summary";
  title: string;
  description: string;
  images?: string[];
};

/** Twitter card mirrors the OG data — one hero image upgrades to large. */
export function twitterCard(input: {
  title: string;
  description: string;
  imageUrl?: string;
}): TwitterCardMeta {
  return {
    card: input.imageUrl ? "summary_large_image" : "summary",
    title: input.title,
    description: input.description,
    ...(input.imageUrl ? { images: [input.imageUrl] } : {}),
  };
}

/** OG locale tag from the spec locale (Open_graph locale format). */
export function ogLocale(locale: string): string {
  return locale === "fa" ? "fa_IR" : "en_US";
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** {q,a} pairs from a page's faq sections — empty when the page has none. */
export function faqEntries(page: SiteSpecPage): { q: string; a: string }[] {
  const out: { q: string; a: string }[] = [];
  for (const s of page.sections) {
    if (s.type !== "faq") continue;
    const items = Array.isArray(s.props?.items) ? (s.props.items as unknown[]) : [];
    for (const it of items) {
      if (!isRecord(it)) continue;
      const q = typeof it.q === "string" ? it.q.trim() : "";
      const a = typeof it.a === "string" ? it.a.trim() : "";
      if (q && a) out.push({ q, a });
    }
  }
  return out;
}

export type JsonLdInput = {
  spec: SiteSpec;
  page: SiteSpecPage;
  /** Absolute URL of THIS page (mode-specific canonical). */
  canonicalUrl: string;
  /** Absolute URL of the site home ("https://host/" or "https://host/s/slug"). */
  homeUrl: string;
  /** Platform absolute origin — resolves the brand logo media ref. */
  absoluteBase: string;
  isHome: boolean;
};

/**
 * Structured-data payloads for one published page, in deterministic order:
 *   home → WebSite, Organization, BreadcrumbList, [FAQPage]
 *   other → BreadcrumbList, [FAQPage]
 * FAQPage appears only when the page actually carries faq items.
 */
export function jsonLdForPage(input: JsonLdInput): Record<string, unknown>[] {
  const { spec, page, canonicalUrl, homeUrl, absoluteBase, isHome } = input;
  const out: Record<string, unknown>[] = [];

  if (isHome) {
    out.push({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: spec.brand.name,
      url: homeUrl,
    });
    const logoUrl = isMediaRef(spec.brand.logoRef)
      ? `${absoluteBase}/api/media/${spec.brand.logoRef.slice("sf-media:".length)}`
      : undefined;
    out.push({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: spec.brand.name,
      url: homeUrl,
      ...(logoUrl ? { logo: logoUrl } : {}),
    });
  }

  out.push({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: spec.brand.name, item: homeUrl },
      { "@type": "ListItem", position: 2, name: page.title, item: canonicalUrl },
    ],
  });

  const faq = faqEntries(page);
  if (faq.length > 0) {
    out.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }

  return out;
}
