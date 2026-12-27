-- Learning loop for the AI support agent (support/knowledge.ts).
-- Purely additive: new enums + table, one nullable-safe column on tickets.

-- CreateEnum
CREATE TYPE "SupportKnowledgeSource" AS ENUM ('TICKET', 'MANUAL');

-- CreateEnum
CREATE TYPE "SupportKnowledgeStatus" AS ENUM ('DRAFT', 'APPROVED', 'ARCHIVED');

-- AlterTable
ALTER TABLE "SupportTicket" ADD COLUMN "resolution" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "SupportKnowledgeEntry" (
    "id" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "questionNormalized" TEXT NOT NULL,
    "source" "SupportKnowledgeSource" NOT NULL DEFAULT 'MANUAL',
    "status" "SupportKnowledgeStatus" NOT NULL DEFAULT 'DRAFT',
    "sourceTicketId" TEXT,
    "askCount" INTEGER NOT NULL DEFAULT 1,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupportKnowledgeEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SupportKnowledgeEntry_status_askCount_idx" ON "SupportKnowledgeEntry"("status", "askCount");

-- CreateIndex
CREATE INDEX "SupportKnowledgeEntry_questionNormalized_idx" ON "SupportKnowledgeEntry"("questionNormalized");
