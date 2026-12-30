import { NextResponse } from "next/server";
import { settleByAuthority } from "@/modules/domains/order-service";

/**
 * Zarinpal redirect-back endpoint for DOMAIN orders (public; GET is safe so
 * the CSRF gate never applies — mirrors /api/billing/callback). Verifies
 * server-side, flips the order to PAID + enqueues the registrar job, then
 * bounces the user to their domains page with a transparent result flag.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const authority = url.searchParams.get("Authority") ?? url.searchParams.get("authority") ?? "";
  const status = (url.searchParams.get("Status") ?? url.searchParams.get("status") ?? "").toUpperCase();

  if (!authority || status !== "OK") {
    return NextResponse.redirect(new URL("/dashboard/domains?purchase=failed", url.origin));
  }

  const outcome = await settleByAuthority(authority).catch(() => ({ ok: false }) as const);
  return NextResponse.redirect(
    new URL(`/dashboard/domains?purchase=${outcome.ok ? "ok" : "failed"}`, url.origin)
  );
}
