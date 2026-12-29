// Support quota tests — precedence (override > plan > default), the
// plan-null-means-disabled rule, and the hard-stop gate for the live chat.
import { test } from "node:test";
import assert from "node:assert/strict";

import { decideQuotaAllowed, decideSupportLimits, SUPPORT_DEFAULTS } from "@/modules/support/config";

const defaults = { monthlyMessages: 10, monthlyTokens: 100_000 };

test("decideSupportLimits: plan quota wins over default", () => {
  const limits = decideSupportLimits({ supportQuota: 30, supportTokenQuota: 50_000 }, null, defaults);
  assert.equal(limits.messagesQuota, 30);
  assert.equal(limits.messagesSource, "plan");
  assert.equal(limits.tokensQuota, 50_000);
  assert.equal(limits.tokensSource, "plan");
});

test("decideSupportLimits: override beats the plan (both directions)", () => {
  const overrides = { supportQuotaOverride: 5, supportTokenQuotaOverride: 9_000 };
  const limits = decideSupportLimits({ supportQuota: 30, supportTokenQuota: 50_000 }, overrides, defaults);
  assert.equal(limits.messagesQuota, 5);
  assert.equal(limits.messagesSource, "override");
  assert.equal(limits.tokensQuota, 9_000);
  assert.equal(limits.tokensSource, "override");
});

test("decideSupportLimits: plan.supportQuota null = chat DISABLED for that plan", () => {
  const limits = decideSupportLimits({ supportQuota: null, supportTokenQuota: null }, null, defaults);
  assert.equal(limits.messagesQuota, null);
  // But an admin override re-enables it for that single user (trial grant).
  const granted = decideSupportLimits({ supportQuota: null, supportTokenQuota: null }, { supportQuotaOverride: 3, supportTokenQuotaOverride: null }, defaults);
  assert.equal(granted.messagesQuota, 3);
  assert.equal(granted.messagesSource, "override");
});

test("decideSupportLimits: token fallback follows the platform default", () => {
  const limits = decideSupportLimits({ supportQuota: 30, supportTokenQuota: null }, null, defaults);
  assert.equal(limits.tokensQuota, defaults.monthlyTokens);
  assert.equal(limits.tokensSource, "default");
});

test("decideSupportLimits: plan-less users fall back to the platform default", () => {
  const limits = decideSupportLimits(null, null, defaults);
  assert.equal(limits.messagesQuota, defaults.monthlyMessages);
  assert.equal(limits.messagesSource, "default");
});

test("decideQuotaAllowed: hard stop on messages quota", () => {
  const limits = { ...decideSupportLimits({ supportQuota: 5, supportTokenQuota: 100_000 }, null, defaults), planName: "Starter" };
  assert.equal(decideQuotaAllowed({ messagesUsed: 4, tokensUsed: 10_000 }, limits).allowed, true);
  const blocked = decideQuotaAllowed({ messagesUsed: 5, tokensUsed: 10_000 }, limits);
  assert.equal(blocked.allowed, false);
  assert.ok(!blocked.allowed && blocked.code === "SUPPORT_QUOTA_MESSAGES");
});

test("decideQuotaAllowed: hard stop on token quota (independent of messages)", () => {
  const limits = { ...decideSupportLimits({ supportQuota: 100, supportTokenQuota: 50_000 }, null, defaults), planName: "Pro" };
  const blocked = decideQuotaAllowed({ messagesUsed: 10, tokensUsed: 50_000 }, limits);
  assert.equal(blocked.allowed, false);
  assert.ok(!blocked.allowed && blocked.code === "SUPPORT_QUOTA_TOKENS");
});

test("decideQuotaAllowed: disabled plan reports SUPPORT_DISABLED", () => {
  const limits = { ...decideSupportLimits({ supportQuota: null, supportTokenQuota: null }, null, defaults), planName: "Free" };
  const blocked = decideQuotaAllowed({ messagesUsed: 0, tokensUsed: 0 }, limits);
  assert.equal(blocked.allowed, false);
  assert.ok(!blocked.allowed && blocked.code === "SUPPORT_DISABLED");
});

test("SUPPORT_DEFAULTS: strike + repeat budgets are strict enough to matter", () => {
  assert.equal(SUPPORT_DEFAULTS.maxStrikes, 3);
  assert.equal(SUPPORT_DEFAULTS.maxIdenticalRepeats, 3);
});
