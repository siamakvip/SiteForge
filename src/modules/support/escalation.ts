// Escalation: AI support conversation → human SupportTicket.
//
// The admin-facing surface stays the EXISTING /admin/tickets system (product
// decision: no separate conversations page) — escalation creates a real
// SupportTicket whose contextJson carries the transcript tail + the reason,
// rendered by the existing admin panel's "Automatic context" block. The
// context shape extends the user-reported ticket context with
// source:"ai_escalation" so the admin list can filter "needs my action"
// tickets separately from user-reported ones.

import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import type { SupportConversation, SupportMessage } from "@/generated/prisma/client";
import { markEscalated } from "./conversation";
import type { SupportCategory } from "./agent";

export type EscalationKind = "CANNOT_ANSWER" | "HUMAN_REQUESTED" | "ABUSE";

export const KIND_LABELS: Record<EscalationKind, string> = {
  CANNOT_ANSWER: "Agent could not answer",
  HUMAN_REQUESTED: "User asked for a human",
  ABUSE: "Repeated prompt-injection attempts",
};

const TRANSCRIPT_TAIL = 12;

export type EscalationTicketPayload = {
  userId: string;
  siteId: string | null;
  subject: string;
  message: string;
  context: Record<string, unknown>;
};

export type EscalationInput = {
  conversation: Pick<SupportConversation, "id" | "userId" | "siteId" | "title">;
  user: { id: string; name: string; email: string };
  kind: EscalationKind;
  reason: string | null;
  category: SupportCategory;
  /** Full conversation history (the tail is embedded in the context). */
  messages: Pick<SupportMessage, "role" | "content" | "createdAt">[];
  model: string | null;
  strikes?: number;
};

/**
 * PURE builder (unit-tested): the exact ticket payload an escalation stores.
 * Kept free of DB calls so the contract can be tested without a database.
 */
export function buildEscalationTicket(input: EscalationInput): EscalationTicketPayload {
  const title = input.conversation.title ?? "Support chat";
  const transcript = input.messages.slice(-TRANSCRIPT_TAIL).map((m) => ({
    role: m.role,
    content: m.content.slice(0, 1500),
    at: m.createdAt,
  }));
  const lastUser = [...input.messages].reverse().find((m) => m.role === "user");

  const subject = `[AI support] ${input.category} — ${title}`.slice(0, 140);
  const message = [
    KIND_LABELS[input.kind],
    input.reason ? `Agent note: ${input.reason}` : null,
    lastUser ? `Last user message: ${lastUser.content.slice(0, 800)}` : null,
    input.kind === "ABUSE" && input.strikes
      ? `Conversation LOCKED after ${input.strikes} guard strikes — review before contacting the user.`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const context: Record<string, unknown> = {
    source: "ai_escalation",
    kind: input.kind,
    category: input.category,
    reason: input.reason,
    conversationId: input.conversation.id,
    model: input.model,
    strikes: input.strikes ?? null,
    site: input.conversation.siteId ? { id: input.conversation.siteId } : null,
    reportedBy: { id: input.user.id, name: input.user.name, email: input.user.email },
    transcript,
  };

  return {
    userId: input.user.id,
    siteId: input.conversation.siteId,
    subject,
    message,
    context,
  };
}

/**
 * Creates the admin ticket + flips the conversation to ESCALATED (read-only).
 * Returns the ticket id — surfaced to the user as "پیگیری انسانی" reference.
 */
export async function escalateConversation(input: EscalationInput): Promise<string> {
  const payload = buildEscalationTicket(input);
  const ticket = await db.supportTicket.create({
    data: {
      userId: payload.userId,
      siteId: payload.siteId,
      subject: payload.subject,
      message: payload.message,
      status: "OPEN",
      contextJson: payload.context as Prisma.InputJsonValue,
    },
    select: { id: true },
  });
  await markEscalated(input.conversation.id, ticket.id);
  return ticket.id;
}
