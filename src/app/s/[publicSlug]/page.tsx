// Public path-mode site hosting (Phase 4, S5): /s/{publicSlug}
// Works with ZERO DNS setup — the always-available public URL for every
// published site. Custom-host variants arrive via middleware at /site-bridge.

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  PublicSiteView,
  buildPublicMetadata,
  loadPublicSiteBySlug,
} from "@/modules/publish/public-view";
import { absoluteBaseUrl } from "@/lib/base-url";
import { getT } from "@/i18n";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ publicSlug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata | null> {
  const { publicSlug } = await params;
  const site = await loadPublicSiteBySlug(decodeURIComponent(publicSlug));
  if (!site?.publicSlug) return null;
  const base = await absoluteBaseUrl();
  return buildPublicMetadata({
    site,
    requestedPage: "home",
    canonicalUrl: `${base}/s/${site.publicSlug}`,
    absoluteBase: base,
  });
}

export default async function PublicHomePage({ params }: Props) {
  const { publicSlug } = await params;
  const site = await loadPublicSiteBySlug(decodeURIComponent(publicSlug));
  if (!site?.publicSlug) notFound();
  const base = await absoluteBaseUrl();
  const { locale } = await getT();

  return (
    <PublicSiteView
      site={site}
      requestedPage="home"
      basePath={`/s/${site.publicSlug}`}
      trackPath="/"
      canonicalUrl={`${base}/s/${site.publicSlug}`}
      absoluteBase={base}
      locale={locale}
    />
  );
}
