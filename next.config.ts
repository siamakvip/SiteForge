import type { NextConfig } from "next";
import path from "path";
import { execSync } from "child_process";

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
  // Build identity — inlined into both the server and client bundles.
  env: {
    NEXT_PUBLIC_APP_VERSION: process.env.NEXT_PUBLIC_APP_VERSION || "0.7.0",
    NEXT_PUBLIC_GIT_COMMIT: resolveGitCommit(),
  },
};

export default nextConfig;
