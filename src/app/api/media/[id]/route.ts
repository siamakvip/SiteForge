// Public asset serving — GET /api/media/<assetId>
// Serves content-addressed files from the uploads dir. IDs are unguessable
// cuids, and files are immutable (hash-named), so responses can be cached
// forever. Rendered sites reference /api/media/<id> instead of provider URLs
// that would otherwise expire (Z.ai) or violate hot-linking rules.

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { db } from "@/lib/db";
import { resolveStoredPath } from "@/modules/media/store";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const asset = await db.asset
    .findUnique({ where: { id } })
    .catch(() => null);
  if (!asset) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  let data: Buffer;
  try {
    data = await readFile(resolveStoredPath(asset.storedPath));
  } catch {
    return NextResponse.json({ error: "Asset file is missing on disk." }, { status: 410 });
  }

  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      "Content-Type": asset.mime,
      "Content-Length": String(data.byteLength),
      // hash-addressed + immutable → safe to cache aggressively
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: `"${asset.fileHash}"`,
    },
  });
}
