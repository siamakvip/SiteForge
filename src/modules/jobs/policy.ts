// Job queue policy — pure decision logic (no DB, no I/O) so it stays unit
// testable. Phase 3 (roadmap): retry/backoff and orphan-sweep decisions live
// here; queue.ts only executes what this module decides.
//
// Retry philosophy (mirrors the gateway failure policy — do not regress):
// - A job whose work failed at the TRANSPORT level (AI API timeout / 5xx /
//   DNS / connection reset / process crash) is worth another attempt.
// - A DETERMINISTIC failure (invalid model output, quota, missing spec,
//   coverage contract) would fail again identically — fail immediately and
//   transparently instead of burning attempts.

/** Job executor failure codes that never benefit from a retry. */
const DETERMINISTIC_CODES = new Set([
  "AI_OUTPUT_INVALID",
  "AI_MOCK_DISABLED",
  "QUOTA_EXCEEDED",
  "INVALID_INTAKE",
  "SITE_HAS_NO_SPEC",
  "PAGES_COVERAGE_FAILED",
  "SITE_NOT_FOUND",
  "BUILD_IN_PROGRESS",
  "PLAN_IN_PROGRESS",
]);

/** Error patterns produced by transport-level failures (gateway + fetch). */
const TRANSIENT_PATTERNS = [
  "AI API", // AiApiError messages: "AI API responded 502", "AI API returned a non-JSON response…"
  "fetch failed",
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EAI_AGAIN",
  "socket hang up",
  "aborted", // AbortController-triggered TimeoutError / AbortError
];

/**
 * True when re-running the job has a realistic chance of succeeding.
 * Unknown errors are treated as deterministic (fail fast, stay transparent).
 */
export function isTransientJobError(e: unknown): boolean {
  if (e instanceof Error) {
    // Domain adapter errors (Domain Management System) carry an explicit
    // retryable verdict computed by the adapter — trust it first.
    const retryable = (e as { retryable?: unknown }).retryable;
    if (typeof retryable === "boolean") return retryable;
    // The gateway's transport-error class (timeout, 5xx, DNS, non-JSON envelope).
    if (e.name === "AiApiError") return true;
    if (typeof (e as { code?: unknown }).code === "string") {
      // Provider failed while the mock kill-switch is on: the provider itself
      // is the transient part (outage/overload), so retry with backoff instead
      // of failing the job on the first 503 (incident 2026-12-25).
      if ((e as { code?: unknown }).code === "AI_PROVIDER_FAILED") return true;
      return false; // other coded errors are classified
    }
    const msg = e.message;
    if (DETERMINISTIC_CODES.has(msg)) return false;
    return TRANSIENT_PATTERNS.some((p) => msg.includes(p));
  }
  return false;
}

/** Exponential backoff for retry N (1-based): base * 2^(n-1), capped. */
export function backoffMs(attempt: number, baseMs = 15_000, maxMs = 300_000): number {
  const n = Math.max(1, Math.floor(attempt));
  return Math.min(baseMs * 2 ** (n - 1), maxMs);
}

export type OrphanAction =
  | { kind: "retry"; runAfterMs: number }
  | { kind: "fail"; code: "ORPHAN_SWEPT" };

/**
 * Decision for a RUNNING job whose worker lost heartbeat (crashed web/worker
 * process, deploy restart…). Acceptance criterion 1 of Phase 3: after a
 * restart + sweep no job stays orphaned — it either gets another attempt or
 * is FAILED transparently with ORPHAN_SWEPT.
 */
export function decideOrphan(args: { attempts: number; maxAttempts: number; baseMs?: number }): OrphanAction {
  if (args.attempts < args.maxAttempts) {
    return { kind: "retry", runAfterMs: backoffMs(args.attempts + 1, args.baseMs) };
  }
  return { kind: "fail", code: "ORPHAN_SWEPT" };
}

/** True when a RUNNING row counts as orphaned (heartbeat older than staleMs). */
export function isStaleHeartbeat(args: { heartbeatAt: Date | null; lockedAt: Date | null; staleMs: number; now?: Date }): boolean {
  const now = (args.now ?? new Date()).getTime();
  const last = args.heartbeatAt ?? args.lockedAt;
  if (!last) return true; // RUNNING without any stamp = pre-queue era row
  return now - last.getTime() > args.staleMs;
}
