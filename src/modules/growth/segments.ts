// Customer segmentation (spec §3). System segments are defined here as rule
// trees over the REAL customer profile (no parallel financial/subscription
// data) and seeded into GrowthSegment by prisma/seed.ts so admins can inspect
// and duplicate them. Custom segments are arbitrary rule trees of the same
// shape, evaluated identically at serve time.

import { evaluateRules } from "./rules";
import type { GrowthContext, GrowthCustomerProfile, RuleNode, RuleOp } from "./types";

const cond = (field: string, op: RuleOp, value?: unknown): RuleNode => ({
  cond: { field, op, value },
});

export type SystemSegmentDef = {
  slug: string;
  nameEn: string;
  nameFa: string;
  descriptionEn: string;
  descriptionFa: string;
  definition: RuleNode;
};

export const SYSTEM_SEGMENTS: SystemSegmentDef[] = [
  {
    slug: "free-users",
    nameEn: "Free users",
    nameFa: "کاربران رایگان",
    descriptionEn: "No active paid subscription (free plan or no plan).",
    descriptionFa: "بدون اشتراک پولی فعال (پلن رایگان یا بدون پلن).",
    definition: { all: [cond("plan.isFree", "eq", true)] },
  },
  {
    slug: "paid-users",
    nameEn: "Paid users",
    nameFa: "کاربران پولی",
    descriptionEn: "Currently on a paid plan.",
    descriptionFa: "روی یک پلن پولی هستند.",
    definition: { all: [cond("plan.isFree", "eq", false)] },
  },
  {
    slug: "active-subscribers",
    nameEn: "Active subscribers",
    nameFa: "مشترکان فعال",
    descriptionEn: "Subscription status is ACTIVE.",
    descriptionFa: "وضعیت اشتراک ACTIVE است.",
    definition: { all: [cond("subscriptionStatus", "eq", "ACTIVE")] },
  },
  {
    slug: "past-due-customers",
    nameEn: "Past due customers",
    nameFa: "مشتریان پرداخت‌نکرده",
    descriptionEn: "Past-due subscription or unpaid overdue invoices — new-sales offers are suppressed for them.",
    descriptionFa: "اشتراک یا فاکتور عقب‌افتاده — پیشنهاد فروش جدید برای آن‌ها نمایش داده نمی‌شود.",
    definition: {
      any: [cond("subscriptionStatus", "eq", "PAST_DUE"), cond("pastDueInvoices", "gt", 0)],
    },
  },
  {
    slug: "high-usage",
    nameEn: "High AI usage",
    nameFa: "مصرف بالای هوش مصنوعی",
    descriptionEn: "AI token utilization at or above 80% of the monthly quota.",
    descriptionFa: "مصرف توکن هوش مصنوعی ۸۰٪ یا بیشتر از سهمیه ماهانه.",
    definition: { all: [cond("ai.utilizationPct", "gte", 80)] },
  },
  {
    slug: "low-usage",
    nameEn: "Low AI usage",
    nameFa: "مصرف کم هوش مصنوعی",
    descriptionEn: "AI token utilization below 20% of the monthly quota.",
    descriptionFa: "مصرف توکن هوش مصنوعی کمتر از ۲۰٪ سهمیه ماهانه.",
    definition: { all: [cond("ai.utilizationPct", "lt", 20)] },
  },
  {
    slug: "without-custom-domain",
    nameEn: "Without a custom domain",
    nameFa: "بدون دامنه اختصاصی",
    descriptionEn: "No published site uses a custom domain.",
    descriptionFa: "هیچ سایت منتشرشده‌ای دامنه اختصاصی ندارد.",
    definition: { all: [cond("sites.customDomainCount", "eq", 0)] },
  },
  {
    slug: "expiring-domains",
    nameEn: "Domains expiring soon",
    nameFa: "دامنه‌های در حال انقضا",
    descriptionEn: "At least one managed domain expires within 30 days.",
    descriptionFa: "حداقل یک دامنه تا ۳۰ روز آینده منقضی می‌شود.",
    definition: { all: [cond("domains.expiringWithin30", "gt", 0)] },
  },
  {
    slug: "multiple-websites",
    nameEn: "Multiple websites",
    nameFa: "چند وب‌سایت",
    descriptionEn: "Owns three or more sites.",
    descriptionFa: "سه سایت یا بیشتر دارد.",
    definition: { all: [cond("sites.count", "gte", 3)] },
  },
  {
    slug: "ai-frequent",
    nameEn: "Frequent AI users",
    nameFa: "کاربران پرتکرار هوش مصنوعی",
    descriptionEn: "Used the AI this month and is at half quota or more.",
    descriptionFa: "این ماه از هوش مصنوعی استفاده کرده و نیمه سهمیه یا بیشتر مصرف کرده است.",
    definition: { all: [cond("ai.monthTokens", "gt", 0), cond("ai.utilizationPct", "gte", 50)] },
  },
  {
    slug: "never-purchased-addons",
    nameEn: "Never purchased add-ons",
    nameFa: "بدون خرید افزودنی",
    descriptionEn: "No completed finance order (add-on/credit SKU) yet.",
    descriptionFa: "هنوز هیچ سفارش افزودنی/اعتباری ثبت نکرده است.",
    definition: { all: [cond("purchases.skus", "is_empty")] },
  },
  {
    slug: "domain-owners",
    nameEn: "Domain owners",
    nameFa: "مالکان دامنه",
    descriptionEn: "Owns at least one managed domain.",
    descriptionFa: "حداقل یک دامنه مدیریت‌شده دارد.",
    definition: { all: [cond("domains.count", "gt", 0)] },
  },
  {
    slug: "trial-users",
    nameEn: "New accounts (trial-like)",
    nameFa: "حساب‌های تازه",
    descriptionEn: "Account younger than 14 days with no purchases — SiteForge has no paid trials; this approximates an onboarding cohort.",
    descriptionFa: "حساب کمتر از ۱۴ روز با بدون خرید — SiteForge تریال پولی ندارد؛ این تقریب گروه آنبوردینگ است.",
    definition: { all: [cond("accountAgeDays", "lt", 14), cond("purchases.skus", "is_empty")] },
  },
];

export const SYSTEM_SEGMENT_SLUGS = SYSTEM_SEGMENTS.map((s) => s.slug);

/** Segment that marks overdue customers — the engine's past-due gate keys off it. */
export const PAST_DUE_SEGMENT_SLUG = "past-due-customers";

/** Evaluate a stored segment definition against a profile. */
export function matchesSegment(
  definition: RuleNode,
  profile: GrowthCustomerProfile,
  context: GrowthContext
): boolean {
  return evaluateRules(definition, profile, context).ok;
}
