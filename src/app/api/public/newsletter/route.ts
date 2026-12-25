import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { log } from "@/lib/logger";
import { allow, clientIp } from "@/lib/rate-limit";

/**
 * P3 (ENGINE-PIVOT): newsletter-form widget on PUBLISHED sites. Anonymous by
 * design; mirrors /api/public/contact: rate limited per IP, honeypot `hp`,
 * every invalid/duplicate/unpublished case silently returns 204 (bots learn
 * nothing). Duplicate emails are idempotent via the siteId+email unique.
 */
export async function POST(req: NextRequest) {
  if (!allow(`newsletter:${clientIp(req)}`, 5, 10 * 60_000)) {
    return new Response(null, { status: 204 });
  }

  const body = (await req.json().catch(() => null)) as {
    publicSlug?: string;
    pageSlug?: string;
    email?: string;
    hp?: string;
  } | null;

  if (
    !body ||
    typeof body.publicSlug !== "string" ||
    typeof body.email !== "string" ||
    !/.+@.+\..+/.test(body.email) ||
    body.email.length > 200
  ) {
    return new Response(null, { status: 204 });
  }

  const site = await db.site.findUnique({
    where: { publicSlug: body.publicSlug },
    select: { id: true, published: true, status: true },
  });
  if (!site || !site.published || site.status === "DELETED") {
    return new Response(null, { status: 204 });
  }

  // Honeypot: pretend success, store nothing.
  if (typeof body.hp === "string" && body.hp.length > 0) {
    return new Response(null, { status: 204 });
  }

  try {
    await db.newsletterSubscriber.upsert({
      where: { siteId_email: { siteId: site.id, email: body.email.trim().toLowerCase() } },
      create: {
        siteId: site.id,
        email: body.email.trim().toLowerCase(),
        pageSlug: typeof body.pageSlug === "string" ? body.pageSlug.slice(0, 120) : null,
      },
      update: {},
    });
  } catch (e) {
    // Storage must never break the public surface — log and pretend success.
    log.warn("newsletter", "subscription storage failed", { error: String(e) });
  }

  return new Response(null, { status: 204 });
}
