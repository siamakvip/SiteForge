import type { NextConfig } from "next";
import path from "path";
import { execSync } from "child_process";
import { resolveAppVersion } from "./src/lib/build-identity";

// Build identity (roadmap V1 follow-up): the GitHub commit the running app
// was built from, resolved ONCE at build time. Resolution order:
//   1. explicit SITEFORGE_COMMIT env (CI / external builders)
//   2. `git rev-parse --short HEAD` (works on the Plesk server, which keeps
//      the .git directory in the document root)
//   3. "" — unknown; the admin sidebar then shows the version only.
function resolveGitCommit(): string {
  const explicit = (process.env.SITEFORGE_COMMIT ?? "").trim();
  if (explicit) return explicit;
  try {
    return execSync("git rev-parse --short HEAD", { cwd: __dirname, stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "";
  }
}

const nextConfig: NextConfig = {
  // SiteForge lives inside a larger sandbox workspace with multiple lockfiles;
  // pin the tracing root so Next does not infer the parent project's root.
  outputFileTracingRoot: path.join(__dirname),
  // Fonts are loaded via CDN <link> tags in the root layout (no next/font/google,
  // to avoid build-time font fetching in sandboxed environments).
  // ENGINE-PIVOT P4/P5: playwright (VERIFY gate) and esbuild (react engine)
  // must be required from node_modules at runtime — bundling them breaks
  // their native binaries.
  serverExternalPackages: ["playwright", "esbuild"],
  // Security headers (audit 2026-12-30 — docs/SECURITY-AUDIT.md): the app had
  // NO security headers. This baseline is safe for every current page:
  //   - nosniff / referrer-policy / permissions-policy: pure hardening.
  //   - X-Frame-Options SAMEORIGIN: the editor canvas frames /preview from the
  //     SAME origin, so SAMEORIGIN keeps it working while blocking foreign
  //     framing. Published customer sites load as top-level documents and are
  //     unaffected.
  //   - HSTS: browsers ignore it on plain HTTP, so dev stays unaffected.
  //     No includeSubDomains on purpose — platform subdomains host customer
  //     sites and must not be forced until their TLS coverage is guaranteed.
  //   - CSP is Report-Only (zero functional risk) to collect violation data
  //     before tightening with nonces (roadmap item SEC-8).
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=(), payment=()",
        },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        {
          key: "Content-Security-Policy-Report-Only",
          value:
            "default-src 'self'; " +
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; " +
            "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net; " +
            "img-src 'self' data: blob: https:; " +
            "media-src 'self' data: blob: https:; " +
            "connect-src 'self' https:; " +
            "frame-src 'self'; " +
            "object-src 'none'; " +
            "base-uri 'self'; " +
            "form-action 'self'; " +
            "frame-ancestors 'self'",
        },
      ],
    },
  ],
  // Build identity — inlined into both the server and client bundles.
  // Version: ALWAYS package.json (src/lib/build-identity.ts). No env override:
  // a stale NEXT_PUBLIC_APP_VERSION in a server .env pinned the admin sidebar
  // to the ancient 0.7.0 literal for months. Bumping the release = bumping
  // package.json only.
  env: {
    NEXT_PUBLIC_APP_VERSION: resolveAppVersion(),
    NEXT_PUBLIC_GIT_COMMIT: resolveGitCommit(),
  },
};

export default nextConfig;
