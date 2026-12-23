import type { NextRequest } from "next/server";
import { db } from "@/lib/db";

/**
 * Phase 5 slice: contact form on PUBLISHED sites. Anonymous by design; the
 * site must be public. Honeypot field `hp` silently drops bots (204 either
 * way so bots learn nothing).
 */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as {
    publicSlug?: string;
    pageSlug?: string;
    name?: string;
    email?: string;
    message?: string;
    hp?: string;
  } | null;

  const okShape =
    body &&
    typeof body.publicSlug === "string" &&
    typeof body.name === "string" &&
    typeof body.email === "string" &&
    typeof body.message === "string" &&
    body.name.trim().length > 0 &&
    body.name.length <= 120 &&
    /.+@.+\..+/.test(body.email) &&
    body.email.length <= 200 &&
    body.message.trim().length > 0 &&
    body.message.length <= 4000;

  if (!okShape) return new Response(null, { status: 204 });

  const site = await db.site.findUnique({
    where: { publicSlug: body!.publicSlug },
    select: { id: true, published: true, status: true },
  });
  if (!site || !site.published || site.status === "DELETED") {
    return new Response(null, { status: 204 });
  }

  // Honeypot: pretend success, store nothing.
  if (typeof body!.hp === "string" && body!.hp.length > 0) {
    return new Response(null, { status: 204 });
  }

  await db.formSubmission.create({
    data: {
      siteId: site.id,
      pageSlug: typeof body!.pageSlug === "string" ? body!.pageSlug.slice(0, 120) : null,
      name: body!.name.trim(),
      email: body!.email.trim(),
      message: body!.message.trim(),
    },
  });
  return new Response(null, { status: 204 });
}
