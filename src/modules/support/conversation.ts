// Conversation data access for the AI support agent (modules/support).
//
// The conversation is the unit of user support history (per the product
// decision): page chat and floating widget share ONE ACTIVE conversation per
// user, so history survives reloads and device switches. Escalation flips
// the conversation to ESCALATED (read-only) and links the SupportTicket.

import { db } from "@/lib/db";
import type { SupportConversation, SupportMessage } from "@/generated/prisma/client";
import { deriveTitle } from "./guard";

export class ConversationNotActiveError extends Error {
  code = "CONVERSATION_NOT_ACTIVE";
  constructor() {
    super("CONVERSATION_NOT_ACTIVE");
  }
}

export async function getActiveConversation(userId: string): Promise<SupportConversation | null> {
  return db.supportConversation.findFirst({
    where: { userId, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * The conversation the UI should DISPLAY: the ACTIVE one, or — when none is
 * active (e.g. it just got ESCALATED) — the most recent one of any status,
 * so the user's support history never silently disappears from the chat view.
 */
export async function getDisplayConversation(userId: string): Promise<SupportConversation | null> {
  const active = await getActiveConversation(userId);
  if (active) return active;
  return db.supportConversation.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getConversationForUser(
  userId: string,
  conversationId: string
): Promise<SupportConversation | null> {
  return db.supportConversation.findFirst({ where: { id: conversationId, userId } });
}

/**
 * The conversation this message belongs to: the given one (ownership +
 * ACTIVE enforced) or the user's current ACTIVE one; a fresh one is created
 * when none exists. Optionally attaches the related site (informational —
 * it lands in the escalation ticket context).
 */
export async function ensureConversation(
  userId: string,
  conversationId: string | null,
  siteId: string | null
): Promise<SupportConversation> {
  if (conversationId) {
    const conv = await getConversationForUser(userId, conversationId);
    if (!conv) throw new ConversationNotActiveError();
    if (conv.status !== "ACTIVE") throw new ConversationNotActiveError();
    return conv;
  }
  const existing = await getActiveConversation(userId);
  if (existing) return existing;
  return db.supportConversation.create({
    data: { userId, siteId: siteId ?? null, status: "ACTIVE" },
  });
}

/** Start fresh: archive all ACTIVE conversations, create one new. */
export async function startNewConversation(userId: string): Promise<SupportConversation> {
  await db.supportConversation.updateMany({
    where: { userId, status: "ACTIVE" },
    data: { status: "CLOSED" },
  });
  return db.supportConversation.create({ data: { userId, status: "ACTIVE" } });
}

export async function listConversations(userId: string, take = 20): Promise<SupportConversation[]> {
  return db.supportConversation.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
  });
}

export async function getMessages(conversationId: string, take = 100): Promise<SupportMessage[]> {
  return db.supportMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    take,
  });
}

export async function appendMessage(
  conversationId: string,
  role: "user" | "assistant" | "system",
  content: string,
  opts: { flagged?: boolean; inputTokens?: number; outputTokens?: number } = {}
): Promise<SupportMessage> {
  return db.supportMessage.create({
    data: {
      conversationId,
      role,
      content,
      flagged: opts.flagged ?? false,
      inputTokens: opts.inputTokens ?? null,
      outputTokens: opts.outputTokens ?? null,
    },
  });
}

export async function incrementStrikes(conversationId: string): Promise<number> {
  const conv = await db.supportConversation.update({
    where: { id: conversationId },
    data: { injectionStrikes: { increment: 1 } },
    select: { injectionStrikes: true },
  });
  return conv.injectionStrikes;
}

export async function markEscalated(conversationId: string, ticketId: string): Promise<void> {
  await db.supportConversation.update({
    where: { id: conversationId },
    data: { status: "ESCALATED", escalatedTicketId: ticketId },
  });
}

/** Title stamp: once, from the first user message (drives the ticket subject). */
export async function stampTitleIfEmpty(conversationId: string, firstUserMessage: string): Promise<void> {
  const conv = await db.supportConversation.findUnique({
    where: { id: conversationId },
    select: { title: true },
  });
  if (conv && !conv.title) {
    await db.supportConversation.update({
      where: { id: conversationId },
      data: { title: deriveTitle(firstUserMessage) },
    });
  }
}
