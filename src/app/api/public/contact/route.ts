import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { notifyOwnerOfSubmission } from "@/modules/notify/mailer";
import { log } from "@/lib/logger";
import { allow, clientIp } from "@/lib/rate-limit";

/**
 * Phase 5 slice: contact form on PUBLISHED sites. Anonymous by design; the
 * site must be public. Honeypot field `hp` silently drops bots (204 either
 * way so bots learn nothing).
 */
export async function POST(req: NextRequest) {
  // Rate limit: anonymous public endpoint — throttle form spam per IP.
  // Over-limit and invalid submissions both get a silent 204 (bots learn
  // nothing, same philosophy as the honeypot below).
  if (!allow(`contact:${clientIp(req)}`, 10, 10 * 60_000)) {
    return new Response(null, { status: 204 });
  }

  const body = (await req.json().catch(() => null)) as {
    publicSlug?: string;
    pageSlug?: string;
    name?: string;
    email?: string;
    message?: string;
    hp?: string;
  } | null;

  if (
    !body ||
    typeof body.publicSlug !== "string" ||
    typeof body.name !== "string" ||
    typeof body.email !== "string" ||
    typeof body.message !== "string" ||
    body.name.trim().length === 0 ||
    body.name.length > 120 ||
    !/.+@.+\..+/.test(body.email) ||
    body.email.length > 200 ||
    body.message.trim().length === 0 ||
    body.message.length > 4000
  ) {
    return new Response(null, { status: 204 });
  }

  const site = await db.site.findUnique({
    where: { publicSlug: body.publicSlug },
    select: { id: true, published: true, status: true, name: true, owner: { select: { email: true } } },
  });
  if (!site || !site.published || site.status === "DELETED") {
    return new Response(null, { status: 204 });
  }

  // Honeypot: pretend success, store nothing.
  if (typeof body.hp === "string" && body.hp.length > 0) {
    return new Response(null, { status: 204 });
  }

  await db.formSubmission.create({
    data: {
      siteId: site.id,
      pageSlug: typeof body.pageSlug === "string" ? body.pageSlug.slice(0, 120) : null,
      name: body.name.trim(),
      email: body.email.trim(),
      message: body.message.trim(),
    },
  });

  // Phase 5: best-effort owner notification over SMTP. Email failure never
  // affects the submission (stored above) or the public response.
  void notifyOwnerOfSubmission({
    ownerEmail: site.owner.email,
    siteName: site.name,
    fromName: body.name.trim(),
    fromEmail: body.email.trim(),
    message: body.message.trim(),
    pageSlug: typeof body.pageSlug === "string" ? body.pageSlug.slice(0, 120) : null,
  })
    .then((r) => {
      if (!r.sent && r.reason !== "not_configured") {
        log.warn("contact", "owner notification email failed", { siteId: site.id, reason: r.reason });
      }
    })
    .catch((e) => log.warn("contact", "owner notification crashed", { siteId: site.id, error: String(e) }));

  return new Response(null, { status: 204 });
}
