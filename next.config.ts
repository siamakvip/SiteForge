import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // SiteForge lives inside a larger sandbox workspace with multiple lockfiles;
  // pin the tracing root so Next does not infer the parent project's root.
  outputFileTracingRoot: path.join(__dirname),
  // Fonts are loaded via CDN <link> tags in the root layout (no next/font/google,
  // to avoid build-time font fetching in sandboxed environments).
};

export default nextConfig;
