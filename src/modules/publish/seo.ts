// Phase 4 (roadmap, acceptance 2): SEO surfaces for published sites —
// sitemap.xml + robots.txt, host-aware:
//
//   platform host (burya.ir)      → lists every published site (/s/{slug})
//   site host ({slug}.burya.ir or a verified custom domain)
//                                 → lists that site's own pages
//
// Everything here is pure and unit-tested; the route files (src/app/sitemap.ts,
// src/app/robots.ts) do only DB + header plumbing.

import type { SiteSpec } from "@/modules/ai-gateway/spec";

export type SitemapEntry = {
  url: string;
  lastModified?: Date;
  changeFrequency?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: number;
};

/**
 * Which sitemap surface does this request belong to? Mirrors the middleware's
 * host-bridge logic: unset PLATFORM_ROOT_HOST means only path-mode hosting
 * exists, so every host is the platform surface.
 */
export function hostSurface(host: string, platformRoot: string | undefined): "platform" | "site" {
  const root = (platformRoot ?? "").trim().toLowerCase();
  if (!root) return "platform";
  const h = host.trim().toLowerCase().split(":")[0];
  if (!h) return "platform";
  if (h === root || h === `www.${root}`) return "platform";
  return "site";
}

/**
 * Absolute page URLs of a published site, in spec order with the home page
 * first (sitemap convention: most important URL at the top).
 *
 * `basePath` is the mode-specific prefix: "" on site hosts (custom domain or
 * platform subdomain) where "/" IS the home page, or "/s/{publicSlug}" in
 * path mode where the home page keeps its own path.
 *
 * `lastModified` (roadmap V3): one timestamp stamped on every entry — the
 * caller passes the site's updatedAt/publishedAt so crawlers see fresh
 * lastmod dates.
 */
export function sitePageUrls(
  spec: SiteSpec,
  origin: string,
  basePath: string,
  lastModified?: Date
): SitemapEntry[] {
  const pages = [...spec.pages].sort((a, b) => (a.slug === "home" ? -1 : 0) - (b.slug === "home" ? -1 : 0));
  return pages.map((p) => ({
    url: basePath
      ? `${origin}${basePath}/${p.slug === "home" ? "" : p.slug}`.replace(/\/$/, "") || `${origin}${basePath}`
      : p.slug === "home"
        ? `${origin}/`
        : `${origin}/${p.slug}`,
    lastModified,
    changeFrequency: p.slug === "home" ? ("weekly" as const) : ("monthly" as const),
    priority: p.slug === "home" ? 1 : 0.7,
  }));
}

/** robots.txt rules for the platform surface (the SiteForge app itself). */
export function platformRobosRules(origin: string): {
  rules: { userAgent: string; allow: string; disallow: string[] };
  sitemap: string;
} {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private / app-internal areas never belong in a search index.
      disallow: ["/dashboard", "/admin", "/preview", "/api", "/site-bridge", "/suspended"],
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}

/** robots.txt rules for a published site's own host — everything is public. */
export function siteRobotsRules(origin: string): {
  rules: { userAgent: string; allow: string; disallow: string[] };
  sitemap: string;
} {
  return {
    rules: { userAgent: "*", allow: "/", disallow: [] },
    sitemap: `${origin}/sitemap.xml`,
  };
}
