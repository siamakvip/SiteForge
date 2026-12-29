-- CreateEnum
CREATE TYPE "SupportConversationStatus" AS ENUM ('ACTIVE', 'ESCALATED', 'CLOSED');

-- CreateEnum
CREATE TYPE "SupportMessageRole" AS ENUM ('user', 'assistant', 'system');

-- CreateEnum
CREATE TYPE "SupportEscalationKind" AS ENUM ('CANNOT_ANSWER', 'HUMAN_REQUESTED', 'ABUSE');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "supportQuotaOverride" INTEGER,
ADD COLUMN     "supportTokenQuotaOverride" INTEGER;

-- AlterTable
ALTER TABLE "Plan" ADD COLUMN     "supportQuota" INTEGER,
ADD COLUMN     "supportTokenQuota" INTEGER;

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "supportEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "supportHistoryTurns" INTEGER NOT NULL DEFAULT 12,
ADD COLUMN     "supportHourlyLimit" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "supportKnowledgeExtra" TEXT,
ADD COLUMN     "supportMaxMsgChars" INTEGER NOT NULL DEFAULT 2000,
ADD COLUMN     "supportMaxReplyTokens" INTEGER NOT NULL DEFAULT 900,
ADD COLUMN     "supportModel" TEXT,
ADD COLUMN     "supportMonthlyTokens" INTEGER NOT NULL DEFAULT 100000,
ADD COLUMN     "supportSystemPrompt" TEXT;

-- CreateTable
CREATE TABLE "SupportConversation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "siteId" TEXT,
    "status" "SupportConversationStatus" NOT NULL DEFAULT 'ACTIVE',
    "title" TEXT,
    "escalatedTicketId" TEXT,
    "injectionStrikes" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupportConversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportMessage" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "role" "SupportMessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "flagged" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SupportConversation_userId_status_idx" ON "SupportConversation"("userId", "status");

-- CreateIndex
CREATE INDEX "SupportConversation_userId_createdAt_idx" ON "SupportConversation"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "SupportMessage_conversationId_createdAt_idx" ON "SupportMessage"("conversationId", "createdAt");

-- CreateIndex
CREATE INDEX "SupportMessage_createdAt_idx" ON "SupportMessage"("createdAt");

-- AddForeignKey
ALTER TABLE "SupportConversation" ADD CONSTRAINT "SupportConversation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportConversation" ADD CONSTRAINT "SupportConversation_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportMessage" ADD CONSTRAINT "SupportMessage_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "SupportConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Backfill per-plan support quotas (product decision: the ADMIN decides per
-- plan; Starter/Pro ship with a working budget, Free ships DISABLED (NULL)
-- and can be enabled by the admin at any time — User.supportQuotaOverride
-- can still grant a single Free user access).
UPDATE "Plan" SET "supportQuota" = 30  WHERE "slug" = 'starter' AND "supportQuota" IS NULL;
UPDATE "Plan" SET "supportQuota" = 100 WHERE "slug" = 'pro' AND "supportQuota" IS NULL;
