// Unit tests for the Phase 3 queue policy (pure logic):
// - transport vs deterministic error classification (retry decisions)
// - exponential backoff
// - orphan-sweep decisions (requeue vs ORPHAN_SWEPT)
// - stale-heartbeat detection

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AiApiError, AiOutputInvalidError, AiProviderFailedError, MockDisabledError } from "../../src/modules/ai-gateway/errors";
import { QuotaExceededError } from "../../src/modules/ai-gateway/quota";
import {
  isTransientJobError,
  backoffMs,
  decideOrphan,
  isStaleHeartbeat,
} from "../../src/modules/jobs/policy";

describe("isTransientJobError", () => {
  it("classifies gateway transport errors as transient", () => {
    assert.equal(isTransientJobError(new AiApiError("AI API responded 502")), true);
    assert.equal(isTransientJobError(new AiApiError("AI API returned a non-JSON response (HTTP 502)")), true);
    assert.equal(isTransientJobError(new AiApiError("AI API responded 503 — provider overloaded", 503)), true);
  });

  it("classifies AI_PROVIDER_FAILED (provider down + kill-switch on) as transient", () => {
    // Incident 2026-12-25: a provider answering 503 to every completion must
    // be retried with backoff, not fail the job on the first attempt.
    assert.equal(isTransientJobError(new AiProviderFailedError("AI API responded 503")), true);
  });

  it("classifies raw network failures as transient", () => {
    assert.equal(isTransientJobError(new Error("fetch failed")), true);
    assert.equal(isTransientJobError(new Error("ECONNRESET")), true);
    assert.equal(isTransientJobError(new Error("ECONNREFUSED")), true);
    assert.equal(isTransientJobError(new Error("socket hang up")), true);
    assert.equal(isTransientJobError(new Error("This operation was aborted")), true);
  });

  it("classifies deterministic failures as NOT transient", () => {
    assert.equal(isTransientJobError(new AiOutputInvalidError()), false);
    assert.equal(isTransientJobError(new MockDisabledError()), false);
    assert.equal(isTransientJobError(new QuotaExceededError(1000, 500)), false);
    assert.equal(isTransientJobError(new Error("SITE_HAS_NO_SPEC")), false);
    assert.equal(isTransientJobError(new Error("PAGES_COVERAGE_FAILED")), false);
    assert.equal(isTransientJobError(new Error("INVALID_INTAKE")), false);
  });

  it("defaults unknown errors to deterministic (fail fast, no blind retry)", () => {
    assert.equal(isTransientJobError(new Error("something entirely new")), false);
    assert.equal(isTransientJobError("plain string"), false);
    assert.equal(isTransientJobError(undefined), false);
  });
});

describe("backoffMs", () => {
  it("doubles per attempt and caps at the ceiling", () => {
    assert.equal(backoffMs(1), 15_000);
    assert.equal(backoffMs(2), 30_000);
    assert.equal(backoffMs(3), 60_000);
    assert.equal(backoffMs(6), 300_000); // capped: 15000 * 2^5 = 480s → 300s
  });

  it("honors custom base/ceiling and clamps non-positive attempts", () => {
    assert.equal(backoffMs(0, 1000), 1000);
    assert.equal(backoffMs(-3, 1000), 1000);
    assert.equal(backoffMs(2, 1000, 1500), 1500);
  });
});

describe("decideOrphan", () => {
  it("requeues when attempts remain", () => {
    const d = decideOrphan({ attempts: 1, maxAttempts: 2 });
    assert.equal(d.kind, "retry");
    assert.equal(d.kind === "retry" ? d.runAfterMs : -1, 30_000);
  });

  it("fails with ORPHAN_SWEPT when attempts are exhausted", () => {
    const d = decideOrphan({ attempts: 2, maxAttempts: 2 });
    assert.deepEqual(d, { kind: "fail", code: "ORPHAN_SWEPT" });
  });
});

describe("isStaleHeartbeat", () => {
  const now = new Date("2026-01-01T00:05:00Z");

  it("treats RUNNING rows without any stamp as stale (pre-queue era)", () => {
    assert.equal(isStaleHeartbeat({ heartbeatAt: null, lockedAt: null, staleMs: 120_000, now }), true);
  });

  it("treats a fresh heartbeat as alive", () => {
    const hb = new Date("2026-01-01T00:04:50Z");
    assert.equal(isStaleHeartbeat({ heartbeatAt: hb, lockedAt: null, staleMs: 120_000, now }), false);
  });

  it("treats an old heartbeat as stale", () => {
    const hb = new Date("2026-01-01T00:02:00Z");
    assert.equal(isStaleHeartbeat({ heartbeatAt: hb, lockedAt: null, staleMs: 120_000, now }), true);
  });

  it("falls back to lockedAt when no heartbeat exists", () => {
    const locked = new Date("2026-01-01T00:04:30Z");
    assert.equal(isStaleHeartbeat({ heartbeatAt: null, lockedAt: locked, staleMs: 120_000, now }), false);
    const oldLocked = new Date("2026-01-01T00:00:00Z");
    assert.equal(isStaleHeartbeat({ heartbeatAt: null, lockedAt: oldLocked, staleMs: 120_000, now }), true);
  });
});
