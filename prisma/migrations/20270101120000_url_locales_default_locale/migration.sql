-- URL-based locales (0.19.0): deployment default language.
-- Admin-adjustable (Admin → Settings → Localization); drives the root
-- redirect (/ → /{defaultLocale}) and legacy unprefixed public URLs.

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "defaultLocale" TEXT NOT NULL DEFAULT 'en';
