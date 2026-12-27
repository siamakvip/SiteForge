import { db } from "@/lib/db";
import { readMedia } from "@/modules/media/store";

/**
 * Public media serving (Phase 2, scenario S4).
 *
 * Site images must render for site VISITORS (preview/published pages), so
 * this route is unauthenticated — by design and safe:
 * - ids are unguessable cuids generated server-side,
 * - only READY assets with a validated stored path are served,
 * - asset content is immutable (replacement creates a NEW id), hence the
 *   long-lived immutable cache header.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const asset = await db.mediaAsset.findUnique({ where: { id } });
  if (!asset || asset.status !== "READY") {
    return new Response(JSON.stringify({ error: "Media not found." }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const bytes = await readMedia(asset.siteId, asset.storedPath);
  if (!bytes) {
    return new Response(JSON.stringify({ error: "Media not found." }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": asset.mime,
      "Content-Disposition": "inline; filename=media",
      // Immutable: an asset's bytes never change under the same id.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
