// Central AUTH_SECRET resolution (Phase 0 — basic security).
//
// The JWT signing secret previously had a hardcoded fallback duplicated in
// auth.ts and middleware.ts, which silently made every deployment forgeable
// when the env var was missing. Rules now:
// - AUTH_SECRET set and >= 16 chars  → use it (auth.ts + middleware.ts share
//   this exact function so both always agree).
// - Missing/short in production       → hard error at first use (fail fast).
// - Missing/short in development      → loud warning + fixed dev fallback so
//   a fresh clone boots with zero configuration.

const DEV_FALLBACK = "siteforge-dev-only-insecure-secret-change-me";

export function authSecret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (value && value.length >= 16) return new TextEncoder().encode(value);

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET is missing or too short (>= 16 chars required). Refusing to sign sessions with a guessable secret."
    );
  }
  console.warn(
    "[auth] AUTH_SECRET not set — using an insecure development fallback. Sessions reset on secret change; NEVER run like this in production."
  );
  return new TextEncoder().encode(DEV_FALLBACK);
}
