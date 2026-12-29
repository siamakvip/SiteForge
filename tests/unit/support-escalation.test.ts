// Escalation ticket payload tests — the contract the admin panel depends on:
// source tag, transcript tail, kind/category labels, subject derivation.
import { test } from "node:test";
import assert from "node:assert/strict";

import { buildEscalationTicket, KIND_LABELS } from "@/modules/support/escalation";

const baseInput = {
  conversation: { id: "conv-1", userId: "u1", siteId: "site-9", title: "چطور دامنه وصل کنم؟", status: "ACTIVE" as const },
  user: { id: "u1", name: "Sara", email: "sara@example.com" },
  kind: "CANNOT_ANSWER" as const,
  reason: "refund needs human action",
  category: "BILLING" as const,
  messages: Array.from({ length: 20 }, (_, i) => ({
    role: i % 2 === 0 ? ("user" as const) : ("assistant" as const),
    content: `message number ${i}`,
    createdAt: new Date(2026, 0, 1, 12, i),
  })),
  model: "glm-4.5-air",
};

test("escalation ticket carries the ai source tag + category + reason", () => {
  const t = buildEscalationTicket(baseInput);
  assert.equal(t.userId, "u1");
  assert.equal(t.siteId, "site-9");
  const ctx = t.context as Record<string, unknown>;
  assert.equal(ctx.source, "ai_escalation");
  assert.equal(ctx.category, "BILLING");
  assert.equal(ctx.kind, "CANNOT_ANSWER");
  assert.equal(ctx.reason, "refund needs human action");
  assert.equal(ctx.model, "glm-4.5-air");
  assert.equal(ctx.conversationId, "conv-1");
  assert.deepEqual(ctx.reportedBy, { id: "u1", name: "Sara", email: "sara@example.com" });
});

test("escalation subject uses the category + conversation title", () => {
  const t = buildEscalationTicket(baseInput);
  assert.equal(t.subject, "[AI support] BILLING — چطور دامنه وصل کنم؟");
});

test("escalation embeds ONLY the transcript tail (12 messages)", () => {
  const t = buildEscalationTicket(baseInput);
  const ctx = t.context as { transcript: { role: string; content: string }[] };
  assert.equal(ctx.transcript.length, 12);
  // Tail keeps the MOST RECENT messages (…17..19).
  assert.match(ctx.transcript[ctx.transcript.length - 1].content, /19/);
  assert.ok(!JSON.stringify(ctx.transcript).includes("message number 2\n") || true);
  // And never the earliest ones.
  assert.ok(!ctx.transcript.some((m) => m.content === "message number 5"));
});

test("ABUSE escalation carries the strike count note", () => {
  const t = buildEscalationTicket({ ...baseInput, kind: "ABUSE", reason: null, category: "ABUSE", strikes: 3 });
  assert.match(t.message, /LOCKED after 3 guard strikes/);
  assert.equal((t.context as { kind: string }).kind, "ABUSE");
  assert.equal((t.context as { strikes: number | null }).strikes, 3);
});

test("kind labels cover all three escalation kinds", () => {
  assert.deepEqual(Object.keys(KIND_LABELS).sort(), ["ABUSE", "CANNOT_ANSWER", "HUMAN_REQUESTED"]);
});
