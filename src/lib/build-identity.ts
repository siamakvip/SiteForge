// Single source of truth for the app version: package.json "version".
//
// History (bug found 2026-12-30): the admin sidebar showed "SiteForge 0.7.0"
// for months because next.config.ts inlined a hardcoded "0.7.0" fallback and
// src/lib/version.ts carried its own stale "0.9.0" constant. Three version
// literals drifted apart. Fix: package.json is the ONLY version source.
// next.config.ts resolves it at build time and inlines NEXT_PUBLIC_APP_VERSION
// into the server AND client bundles; no env override can shadow it anymore.
//
// Release flow: bump package.json → build → the sidebar shows the new version
// next to the GitHub commit hash (see src/lib/version.ts).

import { readFileSync } from "node:fs";
import path from "node:path";

let cached: string | null = null;

/** Version string from package.json ("" when unreadable — never a guess). */
export function resolveAppVersion(): string {
  if (cached !== null) return cached;
  // package.json sits at the project root. Both call sites (next.config.ts at
  // build time and the unit tests) run with cwd = the project root, so a
  // cwd-based resolve works in CJS AND ESM contexts — no __dirname /
  // import.meta juggling, which was exactly what broke under tsx ESM before.
  try {
    const raw = readFileSync(path.resolve(process.cwd(), "package.json"), "utf8");
    const pkg = JSON.parse(raw) as { version?: unknown };
    cached = typeof pkg.version === "string" ? pkg.version : "";
  } catch {
    cached = "";
  }
  return cached;
}
