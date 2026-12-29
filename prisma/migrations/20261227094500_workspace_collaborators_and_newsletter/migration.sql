-- CreateEnum
CREATE TYPE "SiteCollaboratorRole" AS ENUM ('EDITOR', 'MANAGER');

-- CreateEnum
CREATE TYPE "SiteCollaboratorStatus" AS ENUM ('INVITED', 'ACCEPTED');

-- AlterTable
ALTER TABLE "AiCall" ADD COLUMN     "finishReason" TEXT,
ADD COLUMN     "jobId" TEXT,
ADD COLUMN     "overdraft" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "MediaAsset" ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "quotaOverdraftTokens" INTEGER NOT NULL DEFAULT 500000;

-- AlterTable
ALTER TABLE "Upload" ADD COLUMN     "kind" TEXT;

-- CreateTable
CREATE TABLE "NewsletterSubscriber" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "pageSlug" TEXT,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NewsletterSubscriber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteCollaborator" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "SiteCollaboratorRole" NOT NULL DEFAULT 'EDITOR',
    "status" "SiteCollaboratorStatus" NOT NULL DEFAULT 'ACCEPTED',
    "invitedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteCollaborator_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NewsletterSubscriber_siteId_createdAt_idx" ON "NewsletterSubscriber"("siteId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_siteId_email_key" ON "NewsletterSubscriber"("siteId", "email");

-- CreateIndex
CREATE INDEX "SiteCollaborator_userId_idx" ON "SiteCollaborator"("userId");

-- CreateIndex
CREATE INDEX "SiteCollaborator_siteId_idx" ON "SiteCollaborator"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "SiteCollaborator_siteId_userId_key" ON "SiteCollaborator"("siteId", "userId");

-- CreateIndex
CREATE INDEX "AiCall_jobId_idx" ON "AiCall"("jobId");

-- AddForeignKey
ALTER TABLE "NewsletterSubscriber" ADD CONSTRAINT "NewsletterSubscriber_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteCollaborator" ADD CONSTRAINT "SiteCollaborator_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteCollaborator" ADD CONSTRAINT "SiteCollaborator_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
