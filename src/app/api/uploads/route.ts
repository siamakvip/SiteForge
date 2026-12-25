import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { saveUpload, deleteUpload } from "@/modules/builder/uploads";

/**
 * Wizard brief uploads (Phase 0 upload pipeline).
 *
 * POST   /api/uploads       multipart/form-data with a "file" field
 *                           → 200 { upload: { id, filename, mime, size } }
 * DELETE /api/uploads?id=…  remove an unattached upload the user owns
 *                           → 200 { removed: true }
 *
 * The wizard (src/components/wizard.tsx) posts the brief's reference files
 * here BEFORE the site exists, so ownership is user-scoped (not site-scoped);
 * the plan runner attaches them to the site at plan time (plan-runner.ts →
 * readUpload). Validation (mime allowlist, 5 MB cap, per-user limit) and the
 * error codes consumed by the client (UPLOAD_TYPE_NOT_ALLOWED,
 * UPLOAD_TOO_LARGE, UPLOAD_LIMIT_REACHED, UPLOAD_EMPTY) live in
 * src/modules/builder/uploads.ts; errorResponse maps them to HTTP statuses.
 */
export async function POST(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return bad("No file received.", 400);

    // Optional brand-asset role from the wizard brief: "logo" (image) or
    // "brandguide" (txt/md/pdf). Anything else / missing → generic reference.
    const rawKind = form?.get("kind");
    const kind = rawKind === "logo" || rawKind === "brandguide" ? rawKind : null;

    const upload = await saveUpload(guard.user.id, file, kind);
    return ok({ upload });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const id = new URL(req.url).searchParams.get("id") ?? "";
  const removed = await deleteUpload(id, guard.user.id);
  if (!removed) return bad("Upload not found.", 404, "UPLOAD_NOT_FOUND");
  return ok({ removed: true });
}
