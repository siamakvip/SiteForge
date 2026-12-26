// Build identity — shown in the admin sidebar so the operator always knows
// WHICH build is running on the server (version + GitHub commit).
//
// The commit hash is resolved at BUILD time by next.config.ts (git rev-parse
// when a .git directory is present — Plesk keeps one in the document root —
// or an explicit SITEFORGE_COMMIT env) and inlined via the Next `env` block,
// so it works in both server and client bundles with zero runtime cost.

export const APP_VERSION = "0.7.0";
export const REPO_URL = "https://github.com/siamakvip/SiteForge";

export function appVersion(): string {
  return process.env.NEXT_PUBLIC_APP_VERSION || APP_VERSION;
}

export function gitCommit(): string {
  return (process.env.NEXT_PUBLIC_GIT_COMMIT || "").trim();
}

/** Full URL of the deployed commit on GitHub ("" when the commit is unknown). */
export function commitUrl(): string {
  const c = gitCommit();
  return c ? `${REPO_URL}/commit/${c}` : "";
}
