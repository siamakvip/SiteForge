// Middleware — four jobs, in priority order:
//
// 1. HOST BRIDGE (Phase 4): when PLATFORM_ROOT_HOST is configured (e.g.
//    burya.ir), any request arriving on a different host is a public site
//    host — either a platform subdomain ({publicSlug}.burya.ir) or a
//    verified custom domain. Those requests are rewritten to the
//    /site-bridge routes, which resolve the host to a published site.
//    Unset PLATFORM_ROOT_HOST (local dev/sandbox) disables this entirely and
//    everything keeps working through path URLs (/s/{publicSlug}).
// 2. LOCALE PREFIX (0.19.0): on the platform host, "/fa/…" and "/en/…" are
//    rewritten to the plain routes with an x-sf-locale request header so
//    every language has its own indexable URL (SEO). App-internal paths that
//    were prefixed by mistake (/fa/dashboard) bounce to the clean path.
//    Legacy unprefixed public pages redirect at the page layer instead —
//    the target default locale lives in the DB Setting, unreachable here.
// 3. Route protection for /dashboard and /admin (Phase 0).
// 4. Baseline CSRF defense for /api (Phase 0).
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
import { LOCALE_HEADER, isAppPrefixPath, matchLocalePath } from "@/i18n/url";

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

function requestHost(req: NextRequest): string {
  const h = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
  return h.split(":")[0]?.toLowerCase() ?? "";
}

/**
 * Locale-prefix plumbing for the platform surface (0.19.0):
 *   "/fa/showcase/x" → rewrite to "/showcase/x" + x-sf-locale: fa
 *   "/en"            → rewrite to "/"          + x-sf-locale: en
 *   "/fa/dashboard"  → 307 redirect to "/dashboard" (app area, no prefix)
 *   "/pricing"       → null (passes through; the page 308s to the default)
 * Exported for unit tests. Runs only AFTER hostBridgeRewrite returned null,
 * i.e. only for the platform host — customer site hosts never see it.
 */
export function localePrefixResponse(req: NextRequest): NextResponse | null {
  const m = matchLocalePath(req.nextUrl.pathname);
  if (!m) return null;

  // App-internal areas never live under a locale prefix — bounce to the
  // clean path (keeps bookmarks / accidental links working, keeps /fa/api
  // and /fa/admin out of the CSRF + auth surfaces).
  if (m.rest && isAppPrefixPath(m.rest)) {
    return NextResponse.redirect(new URL(`/${m.rest}${req.nextUrl.search}`, req.url), 307);
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set(LOCALE_HEADER, m.locale);
  const target = new URL(`/${m.rest}${req.nextUrl.search}`, req.url);
  return NextResponse.rewrite(target, { request: { headers: requestHeaders } });
}

/**
 * Rewrite site-host traffic to the bridge, or null when the request belongs
 * to the platform itself. Exported for unit tests.
 */
export function hostBridgeRewrite(req: NextRequest): NextResponse | null {
  const root = (process.env.PLATFORM_ROOT_HOST ?? "").trim().toLowerCase();
  if (!root) return null;
  const host = requestHost(req);
  if (!host) return null;
  if (host === root || host === `www.${root}`) return null;

  const url = req.nextUrl.clone();
  const path = url.pathname === "/" ? "" : url.pathname;
  if (host.endsWith(`.${root}`)) {
    const sub = host.slice(0, host.length - root.length - 1);
    if (!sub || sub === "www") return null;
    url.pathname = `/site-bridge/${encodeURIComponent(sub)}${path}`;
  } else {
    // A host that is neither the platform nor a platform subdomain is treated
    // as a custom domain; the bridge resolves it via the SiteDomain table.
    url.pathname = `/site-bridge/_d${path}`;
  }
  return NextResponse.rewrite(url);
}

export async function middleware(req: NextRequest) {
  // 1. Public site hosts → site-bridge (before any auth logic).
  const bridge = hostBridgeRewrite(req);
  if (bridge) return bridge;

  // 2. Locale-prefixed public URLs → rewrite + x-sf-locale header (0.19.0).
  const locale = localePrefixResponse(req);
  if (locale) return locale;

  // 3. Baseline CSRF for API routes.
  if (req.nextUrl.pathname.startsWith("/api/")) {
    if (crossOrigin(req)) {
      return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    }
    // API routes do their own auth via requireApiUser().
    return NextResponse.next();
  }

  // 4. Auth-protected areas only — every other matched path passes through
  //    (the matcher is broad so custom-host requests always reach rule 1).
  const p = req.nextUrl.pathname;
  if (!p.startsWith("/dashboard") && !p.startsWith("/admin")) {
    return NextResponse.next();
  }

  const token = req.cookies.get("sf_session")?.value;
  if (!token) return redirectToLogin(req);

  try {
    const { payload } = await jwtVerify(token, authSecret());
    if (p.startsWith("/admin") && payload.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  } catch {
    return redirectToLogin(req);
  }
}

export const config = {
  // Broad page coverage so site hosts always hit the bridge rewrite; _next
  // assets and the media byte route are excluded (hot path, never a site host).
  matcher: [
    "/api/:path*",
    "/((?!_next/|favicon.ico|robots.txt|sitemap.xml|api/media/).*)",
  ],
};
