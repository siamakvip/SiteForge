import type { NextConfig } from "next";
import path from "path";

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
};

export default nextConfig;
