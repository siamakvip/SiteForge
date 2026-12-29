// Serve one upload back to its owner (or an admin).
//
// The e2e smoke has asserted "uploaded file served back byte-identical" since
// Phase 0, but only the POST/DELETE route existed — GET 404'd. This route
// closes that gap (also the missing piece for any future brief-side preview
// of reference files). Bytes are streamed from the server-generated storage
// path; ownership follows the same contract as readUpload.

import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { readUpload } from "@/modules/builder/uploads";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const file = await readUpload(id, guard.user);
    if (!file) return new Response("Not found", { status: 404 });

    return new Response(new Uint8Array(file.bytes), {
      status: 200,
      headers: {
        "Content-Type": file.mime,
        "Content-Length": String(file.bytes.length),
        // Attachments, never inline rendering of user HTML (mime is
        // allowlisted anyway — defense in depth for future types).
        "Content-Disposition": `attachment; filename="${file.filename.replace(/[^\w.-]/g, "_")}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
