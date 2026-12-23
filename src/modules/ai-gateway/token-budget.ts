// Output-token budget policy (pure — no DB, unit-testable).
//
// The admin setting (aiMaxTokensPerJob) is the baseline, but it is CLAMPED —
// production incident 2026-12-23: a low setting (3200) truncated the build
// enrich JSON mid-stream (finish_reason=length) → AI_OUTPUT_INVALID on every
// retry, bricking the "Writing content" phase. Floors guarantee a full
// multi-page SiteSpec (+ thinking tokens on reasoning models) always fits;
// ceilings keep a fat-fingered 200000 from unlimited cost.
// - "spec" (plan / build enrich): re-emits a whole SiteSpec JSON → 12K–32K.
// - "diff" (chat revision / extend): small op lists → 4K–16K.

/** Hard ceiling — also bounds the truncation auto-retry in the gateway. */
export const MAX_OUTPUT_TOKENS_HARD_CAP = 32000;

export function effectiveMaxTokens(
  setting: number | null | undefined,
  kind: "spec" | "diff"
): number {
  const s = typeof setting === "number" && setting > 0 ? setting : 4096;
  return kind === "spec"
    ? Math.min(Math.max(s, 12000), 32000)
    : Math.min(Math.max(s, 4000), 16000);
}
