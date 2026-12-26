// Shared PUBLIC render used by all three hosting surfaces (Phase 4):
//   /s/{publicSlug}/[page]            path mode
//   /site-bridge/{slug}/[page]        platform subdomains (middleware rewrite)
//   /site-bridge/_d/[page]            verified custom domains (host lookup)
//
// Differences from PreviewView: no session, no token gate, no chat chrome.
// A published site serves its last committed spec even while a rebuild is
// RUNNING (zero-downtime rebuilds) — specJson only swaps on commit.

import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { getSystemSettings } from "@/modules/ai-gateway/config";
import { sanitizeSpec, type SiteSpec, type SiteSpecPage } from "@/modules/ai-gateway/spec";
import { sanitizeBlueprint, resolveShell } from "@/modules/ai-gateway/blueprint";
import { sanitizeBundle, bundleHomeSlug } from "@/modules/bundle/contract";
import { BundleSiteView } from "@/modules/bundle/view";
import { SiteRenderer } from "@/modules/runtime-engine/renderer";
import { jsonLdForPage, ogLocale, twitterCard } from "@/modules/publish/seo-v2";
import { TrackView } from "@/components/track-view";
import { ReportSiteForm } from "@/components/report-site-form";
import type { Site } from "@/generated/prisma/client";

export async function loadPublicSiteBySlug(publicSlug: string): Promise<Site | null> {
  const site = await db.site.findUnique({ where: { publicSlug } });
  return isPubliclyVisible(site) ? site : null;
}

export async function loadPublicSiteById(siteId: string): Promise<Site | null> {
  const site = await db.site.findUnique({ where: { id: siteId } });
  return isPubliclyVisible(site) ? site : null;
}

function isPubliclyVisible(site: Site | null): site is Site {
  return !!site && site.published && site.status !== "DELETED";
}

// Next.js App Router delivers dynamic params percent-encoded; Persian slugs
// must be decoded before matching against the spec (same as preview-view).
export function decodeParam(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

/** Resolve the requested page; only the bare home route may fall back. */
export function pickPublicPage(spec: SiteSpec, requestedDecoded: string): SiteSpecPage | undefined {
  if (requestedDecoded === "home" && !spec.pages.some((p) => p.slug === "home")) {
    return spec.pages[0];
  }
  return spec.pages.find((p) => p.slug === requestedDecoded);
}

export type PublicMetadataInput = {
  site: Site;
  requestedPage: string; // raw (possibly percent-encoded) param
  canonicalUrl: string; // absolute, mode-specific
  absoluteBase: string; // platform absolute origin (for OG image URLs)
};

/**
 * Absolute home URL of a published site for JSON-LD (`homeUrl`).
 * "https://host/" on site hosts, "https://host/s/{publicSlug}" in path mode.
 */
export function siteHomeUrl(absoluteBase: string, basePath: string): string {
  return basePath ? `${absoluteBase}${basePath}` : `${absoluteBase}/`;
}

/** JSON-LD <script> tags — structured data for crawlers and social previews. */
function JsonLdScripts({ data }: { data: Record<string, unknown>[] }) {
  if (data.length === 0) return null;
  return (
    <>
      {data.map((obj, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(obj) }}
        />
      ))}
    </>
  );
}

/**
 * Per-page metadata for public pages (S5: independent SEO, index + follow).
 * ENGINE-PIVOT P2: a bundle-built site takes its SEO from the blueprint's
 * page list (the bundle pages carry no platform-readable spec sections).
 * Roadmap V3: adds og:site_name/og:locale + a Twitter card derived from the
 * same data.
 */
export async function buildPublicMetadata(input: PublicMetadataInput) {
  const bundle = sanitizeBundle(input.site.bundleJson);
  if (bundle) {
    const bp = sanitizeBlueprint(input.site.blueprintJson);
    const requested = decodeParam(input.requestedPage);
    const slug = requested === "home" && !bundle.pages.includes("home") ? bundleHomeSlug(bundle) : requested;
    const page = bp?.pages.find((p) => p.path === slug);
    if (!page) return null;
    const spec = sanitizeSpec(input.site.specJson);
    const brandName = spec?.brand?.name ?? page.title;
    const title =
      page.seo?.title ?? (page.path === bundleHomeSlug(bundle) ? brandName : `${page.title} | ${brandName}`);
    const description = page.seo?.description ?? "";
    const ogTitle = page.seo?.ogTitle ?? title;
    const ogDescription = page.seo?.ogDescription ?? description;
    const ogAsset = await db.mediaAsset.findFirst({
      where: { siteId: input.site.id, status: "READY", slotType: "hero" },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    const ogImage = ogAsset ? `${input.absoluteBase}/api/media/${ogAsset.id}` : undefined;
    return {
      title,
      description,
      alternates: { canonical: input.canonicalUrl },
      openGraph: {
        title: ogTitle,
        description: ogDescription,
        type: "website",
        url: input.canonicalUrl,
        ...(spec ? { siteName: spec.brand.name, locale: ogLocale(spec.locale) } : {}),
        ...(ogImage ? { images: [{ url: ogImage }] } : {}),
      },
      twitter: twitterCard({ title: ogTitle, description: ogDescription, imageUrl: ogImage }),
      robots: { index: true, follow: true },
    };
  }

  const spec = sanitizeSpec(input.site.specJson);
  if (!spec) return null;
  const page = pickPublicPage(spec, decodeParam(input.requestedPage));
  if (!page) return null;

  const title = page.seo?.title ?? (page.slug === "home" ? `${spec.brand.name} — ${spec.brand.tagline}` : `${page.title} | ${spec.brand.name}`);
  const description = page.seo?.description ?? spec.brand.tagline;
  const ogTitle = page.seo?.ogTitle ?? title;
  const ogDescription = page.seo?.ogDescription ?? description;

  const ogAsset = await db.mediaAsset.findFirst({
    where: { siteId: input.site.id, status: "READY", slotType: "hero" },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  const ogImage = ogAsset ? `${input.absoluteBase}/api/media/${ogAsset.id}` : undefined;

  return {
    title,
    description,
    alternates: { canonical: input.canonicalUrl },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      type: "website",
      url: input.canonicalUrl,
      siteName: spec.brand.name,
      locale: ogLocale(spec.locale),
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: twitterCard({ title: ogTitle, description: ogDescription, imageUrl: ogImage }),
    robots: { index: true, follow: true },
  };
}

export type PublicViewInput = {
  site: Site;
  requestedPage: string; // raw param; "home" on the bare route
  basePath: string; // "/s/{publicSlug}" in path mode, "" on custom hosts
  trackPath: string; // "/" or "/{page}" — what analytics records
  canonicalUrl: string;
  absoluteBase: string;
  locale: string; // for the report form
};

export async function PublicSiteView(input: PublicViewInput) {
  // ENGINE-PIVOT P2: a committed static bundle is the PRIMARY artifact — the
  // platform shell (analytics beacon + abuse report) wraps the extracted
  // agent HTML. Zero-downtime rule unchanged: bundleJson only swaps on commit.
  const bundle = sanitizeBundle(input.site.bundleJson);
  if (bundle) {
    const requested = decodeParam(input.requestedPage);
    const slug =
      requested === "home" && !bundle.pages.includes("home")
        ? bundleHomeSlug(bundle)
        : requested;
    if (!bundle.pages.includes(slug)) notFound();
    const bp = sanitizeBlueprint(input.site.blueprintJson);
    // Roadmap V3: structured data comes from the spec (present for both
    // engines — the bundle shell also reads it).
    const spec = sanitizeSpec(input.site.specJson);
    const specPage = spec ? pickPublicPage(spec, requested) : undefined;
    const jsonLd =
      spec && specPage
        ? jsonLdForPage({
            spec,
            page: specPage,
            canonicalUrl: input.canonicalUrl,
            homeUrl: siteHomeUrl(input.absoluteBase, input.basePath),
            absoluteBase: input.absoluteBase,
            isHome: slug === bundleHomeSlug(bundle),
          })
        : [];
    return (
      <>
        <JsonLdScripts data={jsonLd} />
        <BundleSiteView
          bundle={bundle}
          requestedPage={slug}
          basePath={input.basePath}
          widgets={
            bp
              ? { refs: bp.widgets, locale: bp.locale, publicSlug: input.site.publicSlug ?? undefined, preview: false }
              : undefined
          }
          shell={
            bp && bundle.engine === "static"
              ? { shell: resolveShell(bp, spec), locale: bp.locale, currentSlug: slug }
              : undefined
          }
        />
        {input.site.publicSlug ? (
          <TrackView publicSlug={input.site.publicSlug} trackPath={input.trackPath} />
        ) : null}
        {/* Abuse report form — legal safety net for public hosting (Phase 4). */}
        <ReportSiteForm reportedUrl={input.canonicalUrl} locale={input.locale} />
      </>
    );
  }

  const spec = sanitizeSpec(input.site.specJson);
  if (!spec) notFound();

  const activeSlug = decodeParam(input.requestedPage);
  const page = pickPublicPage(spec, activeSlug);
  if (!page) notFound();

  const jsonLd = jsonLdForPage({
    spec,
    page,
    canonicalUrl: input.canonicalUrl,
    homeUrl: siteHomeUrl(input.absoluteBase, input.basePath),
    absoluteBase: input.absoluteBase,
    isHome: activeSlug === "home",
  });

  // Optional platform-wide Umami rollup (admin settings). The first-party
  // TrackView beacon always runs; Umami is an additive extra.
  const settings = await getSystemSettings();
  const umami = settings?.umamiUrl && settings?.umamiSiteId ? settings : null;

  return (
    <>
      <JsonLdScripts data={jsonLd} />
      {umami ? (
        <script async defer src={umami.umamiUrl as string} data-website-id={umami.umamiSiteId as string} />
      ) : null}
      <SiteRenderer spec={spec} activeSlug={activeSlug} basePath={input.basePath} />
      {input.site.publicSlug ? (
        <TrackView publicSlug={input.site.publicSlug} trackPath={input.trackPath} />
      ) : null}
      {/* Abuse report form — legal safety net for public hosting (Phase 4). */}
      <ReportSiteForm reportedUrl={input.canonicalUrl} locale={input.locale} />
    </>
  );
}

/** Absolute platform origin: PUBLIC_BASE_URL env, else derived from request headers. */
export async function absoluteBaseUrl(): Promise<string> {
  const env = (process.env.PUBLIC_BASE_URL ?? "").trim().replace(/\/+$/, "");
  if (env) return env;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}
