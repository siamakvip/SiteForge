// Unit tests for the soft-overdraft quota policy (quota.ts).
//
// Production incident 2026-12-26: jobs were killed mid-build when the user's
// monthly quota ran out, repeatedly failing whole builds and giving the admin
// no data to size quotas with. Policy now: calls keep working inside an
// overage grace; only quota + grace blocks; every over-quota call is metered.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { quotaDecision, QuotaExceededError } from "../../src/modules/ai-gateway/quota";

describe("quotaDecision (soft-overdraft policy)", () => {
  it("allows calls below the quota — no overdraft", () => {
    const d = quotaDecision(40_000, 50_000, 500_000);
    assert.equal(d.overdraft, false);
    assert.equal(d.blocked, false);
  });

  it("the call that CROSSES the quota is allowed (natural crossing)", () => {
    const d = quotaDecision(49_999, 50_000, 500_000);
    assert.equal(d.overdraft, false);
    assert.equal(d.blocked, false);
  });

  it("calls inside the overdraft zone are allowed and flagged", () => {
    const d = quotaDecision(120_000, 50_000, 500_000);
    assert.equal(d.overdraft, true);
    assert.equal(d.blocked, false);
  });

  it("blocks only at quota + allowance", () => {
    const d = quotaDecision(550_000, 50_000, 500_000);
    assert.equal(d.overdraft, true);
    assert.equal(d.blocked, true);
    // exactly at the boundary → blocked (>= allowance)
    const edge = quotaDecision(550_000, 50_000, 500_000);
    assert.equal(edge.blocked, true);
    const justInside = quotaDecision(549_999, 50_000, 500_000);
    assert.equal(justInside.blocked, false);
  });

  it("allowance 0 = hard stop at the quota (old behavior)", () => {
    assert.equal(quotaDecision(50_000, 50_000, 0).blocked, true);
    assert.equal(quotaDecision(49_999, 50_000, 0).blocked, false);
  });

  it("negative usage sanity — never blocked below quota", () => {
    const d = quotaDecision(0, 50_000, 500_000);
    assert.equal(d.overdraft, false);
    assert.equal(d.blocked, false);
    assert.equal(d.allowance, 500_000);
  });

  it("negative allowance is clamped to 0", () => {
    const d = quotaDecision(60_000, 50_000, -5);
    assert.equal(d.allowance, 0);
    assert.equal(d.blocked, true);
  });

  it("QuotaExceededError carries used/quota/allowance in the message", () => {
    const e = new QuotaExceededError(550_000, 50_000, 500_000);
    assert.equal(e.code, "QUOTA_EXCEEDED");
    assert.match(e.message, /550000 tokens used against a 50000 quota/);
    assert.match(e.message, /\+500000 overage grace/);
    // no grace configured → no "+N overage grace" suffix, same code
    const e2 = new QuotaExceededError(50_000, 50_000);
    assert.doesNotMatch(e2.message, /overage grace/);
  });
});
