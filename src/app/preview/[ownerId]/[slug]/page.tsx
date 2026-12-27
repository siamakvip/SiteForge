import type { Metadata } from "next";
import { PreviewView, buildPreviewMetadata } from "@/modules/runtime-engine/preview-view";

export const dynamic = "force-dynamic";

// Phase 1 (S1): per-page SEO — title/description/OG come from the page's
// seo fields in the spec (falling back to brand values), independent per page.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ ownerId: string; slug: string }>;
}): Promise<Metadata> {
  const { ownerId, slug } = await params;
  const meta = await buildPreviewMetadata(ownerId, slug, "home");
  if (!meta) return {};
  return {
    title: meta.title,
    description: meta.description,
    openGraph: meta.openGraph,
    robots: meta.robots,
  };
}

export default async function PreviewHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ ownerId: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { ownerId, slug } = await params;
  const sp = await searchParams;
  const previewKey = typeof sp.key === "string" ? sp.key : undefined;
  const sfedit = sp.sfedit === "1";
  return <PreviewView ownerId={ownerId} slug={slug} pageSlug="home" previewKey={previewKey} sfedit={sfedit} />;
}
