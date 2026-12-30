-- AlterTable
ALTER TABLE "DomainOrder" ADD COLUMN     "autoRenewFlag" BOOLEAN,
ADD COLUMN     "contactJson" JSONB,
ADD COLUMN     "languageCode" TEXT;
