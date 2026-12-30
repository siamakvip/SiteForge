// Domain lifecycle transitions + registration decision logic + queue-policy
// integration (spec §2-D) — pure, no DB.

import { test } from "node:test";
import assert from "node:assert/strict";
import { canTransition, applyProviderState } from "../../src/modules/domains/lifecycle";
import { decideRegisterNext } from "../../src/modules/domains/order-service";
import { DomainAdapterError } from "../../src/modules/domains/types";
import { isTransientJobError } from "../../src/modules/jobs/policy";

test("transition table: happy path and terminal states", () => {
  assert.equal(canTransition("PENDING_REGISTRATION", "REGISTERING"), true);
  assert.equal(canTransition("REGISTERING", "ACTIVE"), true);
  assert.equal(canTransition("ACTIVE", "EXPIRING"), true);
  assert.equal(canTransition("EXPIRING", "EXPIRED"), true);
  assert.equal(canTransition("EXPIRED", "RENEWAL_PENDING"), true);
  assert.equal(canTransition("RENEWAL_PENDING", "ACTIVE"), true);
  assert.equal(canTransition("CANCELLED", "ACTIVE"), false, "cancelled is terminal");
  assert.equal(canTransition("ACTIVE", "PENDING_REGISTRATION"), false, "no rewind to pre-registration");
});

test("UNKNOWN is reachable from every live state (reconciliation latch)", () => {
  for (const s of ["PENDING_REGISTRATION", "REGISTERING", "ACTIVE", "EXPIRING", "RENEWAL_PENDING", "TRANSFER_PENDING", "SUSPENDED"] as const) {
    assert.equal(canTransition(s, "UNKNOWN"), true, `${s} → UNKNOWN`);
  }
});

test("applyProviderState: never guesses — unknown provider answer → UNKNOWN", () => {
  assert.equal(applyProviderState("ACTIVE", { known: false }), "UNKNOWN");
  assert.equal(applyProviderState("ACTIVE", { known: true, pending: true }), "UNKNOWN");
  assert.equal(applyProviderState("REGISTERING", { known: true, active: true, expired: false }), "ACTIVE");
  assert.equal(applyProviderState("ACTIVE", { known: true, active: false, expired: true }), "EXPIRED");
  assert.equal(applyProviderState("ACTIVE", { known: true, active: false, expired: false, suspended: true }), "SUSPENDED");
  assert.equal(applyProviderState("REDEMPTION", { known: true, active: false, expired: true, suspended: true }), "REDEMPTION", "redemption survives provider suspension flags");
});

test("decideRegisterNext maps provider status kinds to actions", () => {
  assert.equal(decideRegisterNext({ kind: "completed" }), "finalize");
  assert.equal(decideRegisterNext({ kind: "pending" }), "reschedule-sync");
  assert.equal(decideRegisterNext({ kind: "failed", errorCode: "X" }), "fail");
  assert.equal(decideRegisterNext({ kind: "unknown" }), "stay-unknown");
});

test("queue policy: adapter retryable verdict drives job retry (outage = retry)", () => {
  const transient = new DomainAdapterError("RATE_LIMITED", "hit", { retryable: true });
  const terminal = new DomainAdapterError("UNAVAILABLE", "gone", { retryable: false });
  assert.equal(isTransientJobError(transient), true, "provider outage → retry with backoff");
  assert.equal(isTransientJobError(terminal), false, "deterministic provider answer → fail fast");
});
