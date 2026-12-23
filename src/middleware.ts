// Route protection for /dashboard and /admin, plus a baseline CSRF defense for
// /api (Phase 0 — basic security).
//
// Edge runtime: verify the JWT directly with jose (no Prisma here). Suspended
// users are caught server-side in requirePageUser() with a redirect to
// /suspended.
//
// CSRF: browsers attach an Origin header to every cross-site request that
// could carry cookies; same-origin document/fetch requests either omit it or
// send our own host. So for unsafe API methods we reject any request whose
// Origin host differs from ours. Non-browser clients (curl, server-to-server)
// send no Origin and are unaffected; cookie theft via SameSite=Lax stays as
// the second layer.

import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { authSecret } from "@/lib/auth-secret";

function redirectToLogin(req: NextRequest) {
  const url = new URL("/login", req.url);
  url.searchParams.set("next", req.nextUrl.pathname);
  return NextResponse.redirect(url);
}

// GET/HEAD/OPTIONS are safe by definition and never mutate state.
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function crossOrigin(req: NextRequest): boolean {
  if (SAFE_METHODS.has(req.method)) return false;
  const origin = req.headers.get("origin");
  if (!origin) return false; // non-browser client
  const host = req.headers.get("host");
  if (!host) return true;
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/api/")) {
    if (crossOrigin(req)) {
      return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    }
    // API routes do their own auth via requireApiUser().
    return NextResponse.next();
  }

  const token = req.cookies.get("sf_session")?.value;
  if (!token) return redirectToLogin(req);

  try {
    const { payload } = await jwtVerify(token, authSecret());
    if (req.nextUrl.pathname.startsWith("/admin") && payload.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  } catch {
    return redirectToLogin(req);
  }
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/api/:path*"],
};
