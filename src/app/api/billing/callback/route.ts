import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { verifyCallback } from "@/modules/billing/payment-gateway";

/**
 * Zarinpal redirect-back endpoint (public; GET is a safe method so the CSRF
 * gate never applies). The gateway appends ?Authority=…&Status=OK|NOK.
 * We verify server-side and bounce the user to their billing page with a
 * transparent result flag.
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const authority = url.searchParams.get("Authority") ?? url.searchParams.get("authority") ?? "";
  const status = (url.searchParams.get("Status") ?? url.searchParams.get("status") ?? "").toUpperCase();

  if (!authority || status !== "OK") {
    return NextResponse.redirect(new URL("/dashboard/billing?payment=failed", url.origin));
  }

  const outcome = await verifyCallback(authority).catch(() => "failed" as const);
  return NextResponse.redirect(
    new URL(`/dashboard/billing?payment=${outcome === "ok" ? "ok" : "failed"}`, url.origin)
  );
}
