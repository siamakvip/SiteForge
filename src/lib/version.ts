// Build identity — shown in the admin sidebar so the operator always knows
// WHICH build is running on the server (version + GitHub commit).
//
// Both values are resolved ONCE at BUILD time and inlined via the Next `env`
// block in next.config.ts, so they work in server and client bundles with
// zero runtime cost:
//   - version: package.json "version" — the single source of truth
//     (src/lib/build-identity.ts). A stale NEXT_PUBLIC_APP_VERSION env var
//     used to pin the sidebar to the ancient 0.7.0 literal for months; env
//     overrides are gone.
//   - commit: `git rev-parse` (Plesk keeps the .git dir) or explicit
//     SITEFORGE_COMMIT env for CI/external builders; "" → sidebar hides it.

export const REPO_URL = "https://github.com/siamakvip/SiteForge";

/** package.json version, inlined at build time ("" when unknown). */
export function appVersion(): string {
  return (process.env.NEXT_PUBLIC_APP_VERSION || "").trim();
}

export function gitCommit(): string {
  return (process.env.NEXT_PUBLIC_GIT_COMMIT || "").trim();
}

/** Full URL of the deployed commit on GitHub ("" when the commit is unknown). */
export function commitUrl(): string {
  const c = gitCommit();
  return c ? `${REPO_URL}/commit/${c}` : "";
}
