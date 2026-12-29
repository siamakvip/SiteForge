// Support insights unit tests — the pure halves of support/insights.ts:
// escalation classification, last-user-question extraction, keyword
// extraction (fa/en stop words), repeated-question clustering and the full
// computeSupportInsights aggregation. DB paths are exercised live.
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  computeSupportInsights,
  escalationKind,
  lastUserQuestion,
  topicKeywords,
  type TicketRow,
} from "@/modules/support/insights";

const NOW = new Date("2027-01-15T12:00:00Z");
const WINDOW_START = new Date("2026-12-16T12:00:00Z");
const TREND_START = new Date("2027-01-01T12:00:00Z");

function ticket(partial: Partial<TicketRow>): TicketRow {
  return {
    id: "t1",
    subject: "escalation",
    status: "OPEN",
    resolution: "",
    createdAt: NOW,
    contextJson: null,
    ...partial,
  };
}

function baseInput(tickets: TicketRow[]) {
  return {
    now: NOW,
    windowStart: WINDOW_START,
    trendStart: TREND_START,
    tickets,
    conversations: [],
    messages: [],
    supportTokens: [],
    knowledge: [],
    users: [],
  };
}

// ---------- escalationKind ----------

test("escalationKind classifies ai_escalation kinds and rejects non-AI tickets", () => {
  assert.equal(escalationKind({ source: "ai_escalation", kind: "CANNOT_ANSWER" }), "CANNOT_ANSWER");
  assert.equal(escalationKind({ source: "ai_escalation", kind: "HUMAN_REQUESTED" }), "HUMAN_REQUESTED");
  assert.equal(escalationKind({ source: "ai_escalation", kind: "ABUSE" }), "ABUSE");
  // unknown kind falls back to CANNOT_ANSWER (defensive)
  assert.equal(escalationKind({ source: "ai_escalation", kind: "SOMETHING_ELSE" }), "CANNOT_ANSWER");
  // platform ticket without the source marker is NOT an escalation
  assert.equal(escalationKind({ kind: "ABUSE" }), null);
  assert.equal(escalationKind(null), null);
  assert.equal(escalationKind("junk"), null);
});

// ---------- lastUserQuestion ----------

test("lastUserQuestion returns the LAST user message of the transcript", () => {
  const ctx = {
    source: "ai_escalation",
    transcript: [
      { role: "user", content: "first question" },
      { role: "assistant", content: "answer" },
      { role: "user", content: "چرا دامنه وصل نمی‌شود؟" },
    ],
  };
  assert.equal(lastUserQuestion(ctx), "چرا دامنه وصل نمی‌شود؟");
});

test("lastUserQuestion falls back through whitespace and empty transcripts", () => {
  assert.equal(lastUserQuestion({ transcript: [{ role: "user", content: "   " }] }), null);
  assert.equal(lastUserQuestion({ transcript: [] }), null);
  assert.equal(lastUserQuestion({}), null);
});

// ---------- topicKeywords ----------

test("topicKeywords drops fa/en stop words and keeps content words", () => {
  const words = topicKeywords("چرا دامنه‌ی کاستم وصل نمی‌شود domain not connecting");
  assert.ok(!words.includes("چرا"));
  assert.ok(!words.includes("not"));
  // ZWNJ (U+200C) is stripped: دامنه‌ی → دامنهی
  assert.ok(words.includes("دامنهی"), `got: ${words.join(",")}`);
  assert.ok(words.includes("domain"));
});

test("topicKeywords dedupes and drops short tokens", () => {
  const words = topicKeywords("Upload upload a an of");
  assert.equal(words.filter((w) => w === "upload").length, 1);
  assert.ok(!words.includes("a"));
});

// ---------- repeated questions clustering ----------

test("repeatedQuestions clusters identical normalized questions with ticket samples", () => {
  const ctx = (q: string) => ({
    source: "ai_escalation",
    kind: "CANNOT_ANSWER",
    transcript: [{ role: "user", content: q }],
  });
  const tickets = [
    ticket({ id: "a", subject: "s1", contextJson: ctx("How do I connect my domain?") }),
    ticket({ id: "b", subject: "s2", contextJson: ctx("how do i connect my DOMAIN ?") }),
    ticket({ id: "c", subject: "s3", contextJson: ctx("unrelated single question") }),
    ticket({ id: "d", subject: "s4", status: "RESOLVED", resolution: "Answer text", contextJson: ctx("How do I connect my domain?") }),
  ];

  const out = computeSupportInsights(baseInput(tickets));
  assert.equal(out.topics.repeatedQuestions.length, 1);
  const cluster = out.topics.repeatedQuestions[0];
  assert.equal(cluster.count, 3);
  assert.deepEqual(cluster.sampleTicketIds, ["d", "b", "a"]); // newest first, max 3
});

test("repeatedQuestions links a matching knowledge draft entry", () => {
  const ctx = {
    source: "ai_escalation",
    kind: "CANNOT_ANSWER",
    transcript: [{ role: "user", content: "Where is my invoice?" }],
  };
  const out = computeSupportInsights({
    ...baseInput([ticket({ id: "a", subject: "inv", contextJson: ctx }), ticket({ id: "b", subject: "inv2", contextJson: ctx })]),
    knowledge: [
      {
        id: "k1",
        status: "DRAFT",
        askCount: 2,
        usageCount: 0,
        question: "Where is my invoice?",
        questionNormalized: "where is my invoice",
        sourceTicketId: "a",
      },
    ],
  });
  const cluster = out.topics.repeatedQuestions[0];
  assert.equal(cluster.draftEntryId, "k1");
});

test("keywordClusters group different wordings sharing a content word", () => {
  const ctx = (q: string) => ({
    source: "ai_escalation",
    kind: "CANNOT_ANSWER",
    transcript: [{ role: "user", content: q }],
  });
  // Same problem, two wordings — no exact repeat, but both share "domain"
  const tickets = [
    ticket({ id: "a", subject: "s1", contextJson: ctx("my domain is not connecting") }),
    ticket({ id: "b", subject: "s2", contextJson: ctx("domain still broken after dns") }),
    ticket({ id: "c", subject: "s3", contextJson: ctx("billing question about invoices") }),
  ];
  const out = computeSupportInsights(baseInput(tickets));
  assert.equal(out.topics.repeatedQuestions.length, 0);
  const domain = out.topics.keywordClusters.find((c) => c.key === "keyword:domain");
  assert.ok(domain, "expected a keyword:domain cluster");
  assert.equal(domain!.count, 2);
  assert.deepEqual(domain!.sampleTicketIds, ["b", "a"]);
  assert.ok(!out.topics.keywordClusters.some((c) => c.key.startsWith("keyword:billing")));
});

// ---------- aggregation ----------

test("computeSupportInsights aggregates volume, resolution kinds, tokens and trend", () => {
  const esc = (kind: string, dayOffset: number, status = "OPEN") =>
    ticket({
      id: `t-${kind}-${dayOffset}`,
      subject: "escalation",
      status,
      resolution: status === "RESOLVED" ? "Answer text" : "",
      contextJson: { source: "ai_escalation", kind },
      createdAt: new Date(NOW.getTime() - dayOffset * 86400000),
    });
  const tickets = [
    esc("CANNOT_ANSWER", 0),
    esc("HUMAN_REQUESTED", 2),
    esc("ABUSE", 3, "RESOLVED"),
    ticket({ id: "platform", subject: "build failed", contextJson: { source: "platform" } }), // NOT an escalation
  ];

  const conversations = [
    { id: "c1", status: "ACTIVE", injectionStrikes: 0, createdAt: NOW },
    { id: "c2", status: "ESCALATED", injectionStrikes: 2, createdAt: new Date(NOW.getTime() - 86400000) },
    { id: "c3", status: "CLOSED", injectionStrikes: 3, createdAt: new Date(NOW.getTime() - 2 * 86400000) },
  ];
  const messages = [
    { conversationId: "c1", role: "user", flagged: false, inputTokens: null, outputTokens: null, createdAt: NOW },
    { conversationId: "c1", role: "assistant", flagged: false, inputTokens: 100, outputTokens: 50, createdAt: NOW },
    { conversationId: "c2", role: "user", flagged: true, inputTokens: null, outputTokens: null, createdAt: NOW },
  ];
  const supportTokens = [
    { userId: "u1", inputTokens: 500, outputTokens: 300, createdAt: NOW },
    { userId: "u2", inputTokens: 100, outputTokens: 100, createdAt: new Date(NOW.getTime() - 86400000) },
    { userId: "u1", inputTokens: 10, outputTokens: 5, createdAt: new Date("2020-01-01") }, // outside window
  ];

  const out = computeSupportInsights({
    ...baseInput(tickets),
    conversations,
    messages,
    supportTokens,
    users: [
      { id: "u1", name: "Alice", email: "a@x.dev" },
      { id: "u2", name: "Bob", email: "b@x.dev" },
    ],
    knowledge: [
      { id: "k1", status: "APPROVED", askCount: 1, usageCount: 3, question: "q", questionNormalized: "q", sourceTicketId: null },
      { id: "k2", status: "DRAFT", askCount: 4, usageCount: 0, question: "d", questionNormalized: "d", sourceTicketId: null },
    ],
  });

  // volume
  assert.equal(out.conversations.total, 3);
  assert.equal(out.conversations.active, 1);
  assert.equal(out.conversations.escalated, 1);
  // messages
  assert.equal(out.messages.userMessages, 2);
  assert.equal(out.messages.aiAnswers, 1);
  assert.equal(out.messages.flagged, 1);
  assert.equal(out.messages.answeredRatePct, 50);
  // escalations: 3 AI tickets in window; platform ticket counted separately
  assert.equal(out.escalations.total, 3);
  assert.equal(out.escalations.regularTickets, 1);
  assert.equal(out.escalations.open, 2);
  assert.equal(out.escalations.resolved, 1);
  assert.equal(out.escalations.resolvedWithAnswer, 1);
  assert.equal(out.escalations.byKind.CANNOT_ANSWER, 1);
  assert.equal(out.escalations.byKind.HUMAN_REQUESTED, 1);
  assert.equal(out.escalations.byKind.ABUSE, 1);
  // tokens: only in-window rows (800 + 200; the 2020 row is excluded)
  assert.equal(out.tokens.total, 1000);
  assert.equal(out.tokens.avgPerAnswer, 1000);
  assert.equal(out.tokens.topUsers[0].label, "Alice (a@x.dev)");
  // abuse
  assert.equal(out.abuse.conversationsWithStrikes, 2);
  assert.equal(out.abuse.lockedConversations, 1);
  assert.equal(out.abuse.abuseTickets, 1);
  // knowledge
  assert.equal(out.knowledge.drafts, 1);
  assert.equal(out.knowledge.approved, 1);
  assert.equal(out.knowledge.topDrafts[0].id, "k2");
  // trend covers 14 days, today has 1 conversation / 1 escalation / 800 tokens
  assert.equal(out.trend.length, 14);
  assert.equal(out.trend[13].day, "01-15");
  assert.equal(out.trend[13].escalations, 1);
  assert.equal(out.trend[13].conversations, 1);
  assert.equal(out.trend[13].tokens, 800);
});

test("computeSupportInsights handles an empty database", () => {
  const out = computeSupportInsights(baseInput([]));
  assert.equal(out.conversations.total, 0);
  assert.equal(out.escalations.total, 0);
  assert.equal(out.tokens.total, 0);
  assert.equal(out.messages.answeredRatePct, 0);
  assert.equal(out.topics.repeatedQuestions.length, 0);
  assert.equal(out.topics.keywords.length, 0);
  assert.equal(out.trend.length, 14);
});
