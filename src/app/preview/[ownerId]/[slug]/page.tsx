import { PreviewView } from "@/modules/runtime-engine/preview-view";

export const dynamic = "force-dynamic";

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
  return <PreviewView ownerId={ownerId} slug={slug} pageSlug="home" previewKey={previewKey} />;
}
