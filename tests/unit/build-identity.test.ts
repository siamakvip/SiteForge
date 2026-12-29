// Build identity regression guard.
//
// Bug (found 2026-12-30): the admin sidebar showed "SiteForge 0.7.0" for
// months. Root cause: the version lived in THREE places that drifted apart —
// a hardcoded "0.7.0" fallback in next.config.ts, a stale "0.9.0" constant in
// src/lib/version.ts, and the real package.json. package.json is now the
// single source of truth; these tests keep it that way.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveAppVersion } from "../../src/lib/build-identity";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "../..");

test("build identity: resolveAppVersion equals package.json version", () => {
  const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")) as {
    version?: unknown;
  };
  assert.equal(typeof pkg.version, "string");
  assert.match(pkg.version as string, /^\d+\.\d+\.\d+/);
  assert.equal(resolveAppVersion(), pkg.version);
});

test("build identity: next.config inlines package.json version, not a literal", () => {
  const cfg = readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
  // Must use the shared resolver…
  assert.ok(cfg.includes("resolveAppVersion()"), "next.config.ts must inline resolveAppVersion()");
  // …and no hardcoded semver literal may sneak back in.
  assert.ok(!/"\d+\.\d+\.\d+"/.test(cfg), "next.config.ts must not hardcode a version literal");
  // And the env override that once shadowed package.json stays dead.
  assert.ok(
    !cfg.includes("process.env.NEXT_PUBLIC_APP_VERSION"),
    "NEXT_PUBLIC_APP_VERSION must not be read from the environment (stale .env was the bug)"
  );
});

test("build identity: src/lib/version.ts carries no hardcoded version constant", () => {
  const src = readFileSync(path.join(ROOT, "src/lib/version.ts"), "utf8");
  assert.ok(!/"\d+\.\d+\.\d+"/.test(src), "version.ts must not hardcode a version literal");
  assert.ok(!src.includes("APP_VERSION ="), "version.ts must not re-export a version constant");
});
