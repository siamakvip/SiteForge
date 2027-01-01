// Absolute platform origin for SEO surfaces (canonical, hreflang, OG, sitemap).
//
// PUBLIC_BASE_URL (env, per deployment — .env on Plesk) wins when set so the
// canonical URLs stay stable regardless of proxy Host headers (the domain is
// NOT final yet — burya.ir is a test domain). Without the env it falls back
// to the request headers, which keeps local dev and preview servers working.
//
// Moved out of modules/publish/public-view.tsx (0.19.0) so the i18n/SEO layer
// can use it without touching the published-site view module.

import { headers } from "next/headers";

/** Absolute platform origin: PUBLIC_BASE_URL env, else derived from request headers. */
export async function absoluteBaseUrl(): Promise<string> {
  const env = (process.env.PUBLIC_BASE_URL ?? "").trim().replace(/\/+$/, "");
  if (env) return env;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}
