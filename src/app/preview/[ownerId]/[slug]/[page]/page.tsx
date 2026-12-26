import type { Metadata } from "next";
import { PreviewView, buildPreviewMetadata } from "@/modules/runtime-engine/preview-view";

export const dynamic = "force-dynamic";

// Phase 1 (S1): per-page SEO on sub-pages too. Unknown slugs return no
// metadata here — the page itself 404s (no silent first-page fallback).
export async function generateMetadata({
  params,
}: {
  params: Promise<{ ownerId: string; slug: string; page: string }>;
}): Promise<Metadata> {
  const { ownerId, slug, page } = await params;
  const meta = await buildPreviewMetadata(ownerId, slug, page);
  if (!meta) return {};
  return {
    title: meta.title,
    description: meta.description,
    openGraph: meta.openGraph,
    robots: meta.robots,
  };
}

export default async function PreviewSubPage({
  params,
  searchParams,
}: {
  params: Promise<{ ownerId: string; slug: string; page: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { ownerId, slug, page } = await params;
  const sp = await searchParams;
  const previewKey = typeof sp.key === "string" ? sp.key : undefined;
  // Roadmap V8: the editor iframe arms the selection bridge via ?sfedit=1 —
  // PreviewView enforces the owner check, public renders are untouched.
  const sfedit = sp.sfedit === "1";
  return <PreviewView ownerId={ownerId} slug={slug} pageSlug={page} previewKey={previewKey} sfedit={sfedit} />;
}
