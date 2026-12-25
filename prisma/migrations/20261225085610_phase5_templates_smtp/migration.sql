-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "smtpFrom" TEXT,
ADD COLUMN     "smtpHost" TEXT,
ADD COLUMN     "smtpPass" TEXT,
ADD COLUMN     "smtpPort" INTEGER,
ADD COLUMN     "smtpSecure" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "smtpUser" TEXT;

-- AlterTable
ALTER TABLE "Showcase" ADD COLUMN     "bizType" TEXT,
ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'sample',
ADD COLUMN     "templatePages" TEXT;
