// Phase 4 (roadmap, acceptance 2): dynamic sitemap.xml.
//   platform host → every published site's public URL (/s/{publicSlug}) plus
//                   the platform's own public pages
//   site host     → the pages of the site serving that host (platform
//                   subdomain or verified custom domain)
//
// Force-dynamic: the list changes on every publish/unpublish, and the build
// environment has no database.

import { headers } from "next/headers";
import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { getAllShowcaseDetails } from "@/lib/showcase-content";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import { hostSurface, sitePageUrls, type SitemapEntry } from "@/modules/publish/seo";
import { loadPublicSiteForHost } from "@/modules/publish/host-resolve";

export const dynamic = "force-dynamic";

async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = await requestOrigin();
  const root = (process.env.PLATFORM_ROOT_HOST ?? "").trim().toLowerCase();
  const host = origin.replace(/^https?:\/\//, "");

  // Site-host surface: one published site's own pages on its own origin.
  // Roadmap V3: lastmod = site's last update so crawlers see fresh dates.
  if (hostSurface(host, root) === "site") {
    const site = await loadPublicSiteForHost(host, root);
    if (!site) return [];
    const spec = sanitizeSpec(site.specJson);
    if (!spec) return [];
    return sitePageUrls(spec, origin, "", site.updatedAt ?? site.publishedAt ?? undefined);
  }

  // Platform surface: platform pages + one entry per published site.
  const entries: SitemapEntry[] = [
    { url: `${origin}/`, changeFrequency: "daily", priority: 1 },
    { url: `${origin}/pricing`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${origin}/showcase`, changeFrequency: "weekly", priority: 0.8 },
  ];

  // Showcase Factory intro pages (content/showcase/*.json → /showcase/[slug]).
  for (const d of getAllShowcaseDetails()) {
    entries.push({ url: `${origin}/showcase/${d.id}`, changeFrequency: "monthly", priority: 0.6 });
  }

  const published = await db.site.findMany({
    where: { published: true, status: { not: "DELETED" }, publicSlug: { not: null } },
    orderBy: { publishedAt: "desc" },
    select: { publicSlug: true, publishedAt: true },
    take: 5000, // hard cap: the MVP platform never needs more in one sitemap
  });

  for (const s of published) {
    entries.push({
      url: `${origin}/s/${s.publicSlug}`,
      lastModified: s.publishedAt ?? undefined,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }
  return entries;
}
