// Deterministic revision planner: keyword-based intents (EN + FA keywords)
// producing ChangePlan diff ops. Real AI (when configured) must return the same
// {summary, ops} JSON shape — see prompts.ts.

import type { ChangePlanDiff, ChangePlanOp, SiteSpec, SiteLocale } from "../spec";
import { hashStr } from "./generate-site-spec";

const COLOR_POOL = ["#6366F1", "#8B5CF6", "#22D3EE", "#C2410C", "#059669", "#DC2626", "#0D9488", "#7C3AED", "#E11D48", "#D97706"];

const HERO_HEADLINES: Record<SiteLocale, string[]> = {
  en: [
    "Made for the way you actually work",
    "Everything you need, nothing you don't",
    "The upgrade your routine was waiting for",
    "Quietly excellent, loudly effective",
    "Where good ideas come to stay",
  ],
  fa: [
    "ساخته‌شده برای شیوه واقعی کار شما",
    "هر چه لازم داری، بدون اضافات",
    "ارتقایی که روتینت منتظرش بود",
    "آرام عالی، پرقدرت مؤثر",
    "جایی که ایده‌های خوب می‌مانند",
  ],
};

const SECTION_HEADLINES: Record<SiteLocale, string[]> = {
  en: [
    "Built on details most people skip",
    "The part that makes the difference",
    "Why this works",
    "A closer look at what we do",
  ],
  fa: [
    "ساخته‌شده روی جزئیاتی که همه از کنارشان می‌گذرند",
    "همان قسمتی که تفاوت می‌سازد",
    "چرا این جواب می‌دهد",
    "نگاهی نزدیک‌تر به کاری که می‌کنیم",
  ],
};

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

export function planRevision(
  spec: SiteSpec,
  userMessage: string,
  _context: Record<string, unknown> = {}
): ChangePlanDiff {
  const msg = userMessage.toLowerCase();
  const seed = hashStr(userMessage);
  const locale: SiteLocale = spec.locale === "fa" ? "fa" : "en";
  const ops: ChangePlanOp[] = [];

  const wantsLight = hasAny(msg, ["light theme", "light mode", "روشن", "تم روشن", "سفید"]);
  const wantsDark = hasAny(msg, ["dark theme", "dark mode", "تیره", "تم تیره", "شبانه"]);
  const wantsColor = hasAny(msg, ["color", "colour", "palette", "brand color", "رنگ", "پالت"]);
  const wantsHeadline = hasAny(msg, ["headline", "hero title", "hero text", "سرتیتر", "تیتر", "عنوان اصلی"]);
  const wantsText = hasAny(msg, ["rewrite", "copy", "wording", "text", "متن", "بازنویسی", "نگارش"]);
  const wantsSection = hasAny(msg, ["add a section", "add section", "new section", "add a faq", "faq", "testimonials", "pricing section", "gallery", "بخش", "سکشن", "افزودن", "اضافه"]);
  const wantsPricing = hasAny(msg, ["price", "pricing", "قیمت", "تعرفه"]);
  const wantsContact = hasAny(msg, ["contact", "email", "phone", "address", "تماس", "ایمیل", "تلفن", "نشانی", "آدرس"]);

  // 1. theme intent
  if (wantsDark || wantsLight) {
    ops.push({
      type: "setTheme",
      params: { theme: wantsLight ? "light" : "dark" },
    });
  }

  // 2. color intent
  if (wantsColor) {
    ops.push({
      type: "setBrandColor",
      params: {
        primary: COLOR_POOL[seed % COLOR_POOL.length],
        secondary: COLOR_POOL[(seed >> 3) % COLOR_POOL.length],
      },
    });
  }

  // 3. headline intent → rewrite hero
  if (wantsHeadline) {
    const headline = HERO_HEADLINES[locale][seed % HERO_HEADLINES[locale].length];
    const homePage = spec.pages.find((p) => p.slug === "home") ?? spec.pages[0];
    const hero = homePage?.sections.find((s) => s.type === "hero");
    ops.push({
      type: "rewriteSectionText",
      params: {
        pageSlug: homePage?.slug ?? "home",
        sectionId: hero?.id,
        title: headline,
      },
    });
  }

  // 4. add-section intent
  if (wantsSection) {
    let sectionType: "faq" | "testimonials" | "pricing" | "gallery" = "faq";
    if (hasAny(msg, ["testimonial", "نظر", "تجربه"])) sectionType = "testimonials";
    else if (hasAny(msg, ["pricing", "قیمت", "تعرفه"])) sectionType = "pricing";
    else if (hasAny(msg, ["gallery", "گالری", "عکس"])) sectionType = "gallery";

    const props: Record<string, unknown> =
      sectionType === "faq"
        ? {
            title: locale === "fa" ? "پرسش‌های متداول" : "Frequently asked questions",
            items: locale === "fa"
              ? [
                  { q: "چطور شروع کنم؟", a: "کافی است پیام بدهید؛ ظرف یک روز با برنامه‌ی مشخص پاسخ می‌گیرید." },
                  { q: "پشتیبانی چطور است؟", a: "پاسخ‌ها ظرف چند ساعت و تعمیرها ظرف چند روز انجام می‌شود." },
                ]
              : [
                  { q: "How do we start?", a: "Send a short note and you'll get a concrete plan within a day." },
                  { q: "What about support?", a: "Answers within hours, fixes within days — no ticket maze." },
                ],
          }
        : sectionType === "testimonials"
          ? {
              title: locale === "fa" ? "نظر مشتری‌ها" : "What clients say",
              items: locale === "fa"
                ? [{ quote: "کیفیت کار از انتظارم بالاتر بود. دوباره همکاری می‌کنم.", author: "مشتری سال دوم" }]
                : [{ quote: "The quality exceeded what I expected. We'll work together again.", author: "Second-year client" }],
            }
          : sectionType === "pricing"
            ? {
                title: locale === "fa" ? "تعرفه‌ها" : "Pricing",
                plans: [
                  { name: locale === "fa" ? "پایه" : "Starter", price: "$49", period: locale === "fa" ? "ماهانه" : "per month", features: locale === "fa" ? ["شروع سریع", "پشتیبانی ایمیلی"] : ["Quick start", "Email support"] },
                  { name: locale === "fa" ? "حرفه‌ای" : "Pro", price: "$99", period: locale === "fa" ? "ماهانه" : "per month", features: locale === "fa" ? ["همه امکانات", "پشتیبانی اولویت‌دار"] : ["All features", "Priority support"], featured: true },
                ],
              }
            : {
                title: locale === "fa" ? "گالری" : "Gallery",
                items: [{ caption: locale === "fa" ? "نمونه ۱" : "Sample 1" }, { caption: locale === "fa" ? "نمونه ۲" : "Sample 2" }],
              };

    ops.push({
      type: "addSection",
      params: { pageSlug: "home", sectionType, props },
    });
  }

  // 5. pricing intent (without section add)
  else if (wantsPricing && !wantsSection) {
    const pricingPage = spec.pages.find((p) => p.slug === "pricing") ?? spec.pages[0];
    ops.push({
      type: "rewriteSectionText",
      params: {
        pageSlug: pricingPage.slug,
        sectionId: pricingPage.sections.find((s) => s.type === "pricing")?.id,
        title: locale === "fa" ? "تعرفه‌های تازه" : "Fresh pricing",
      },
    });
  }

  // 6. contact intent — self-describing placeholders, never fabricated data
  // (Phase 0, problem 12): the user is meant to replace these right away.
  if (wantsContact) {
    ops.push({
      type: "updateContact",
      params: {
        phone: locale === "fa" ? "شماره تماس شما" : "Your phone number",
        hours: locale === "fa" ? "ساعات کاری خود را وارد کنید" : "Your business hours",
      },
    });
  }

  // 7. generic copy refresh (text intent or nothing matched)
  if (ops.length === 0 || (wantsText && !wantsHeadline)) {
    const headline = HERO_HEADLINES[locale][(seed >> 2) % HERO_HEADLINES[locale].length];
    const homePage = spec.pages.find((p) => p.slug === "home") ?? spec.pages[0];
    const hero = homePage?.sections.find((s) => s.type === "hero");
    ops.push({
      type: "rewriteSectionText",
      params: { pageSlug: homePage?.slug ?? "home", sectionId: hero?.id, title: headline },
    });
    // refresh one section headline per non-home page
    for (const page of spec.pages.slice(1, 4)) {
      const first = page.sections[0];
      ops.push({
        type: "rewriteSectionText",
        params: {
          pageSlug: page.slug,
          sectionId: first?.id,
          title: SECTION_HEADLINES[locale][hashStr(page.slug + userMessage) % SECTION_HEADLINES[locale].length],
        },
      });
    }
  }

  const summary = locale === "fa"
    ? `بر اساس درخواست شما ${ops.length} تغییر پیشنهاد شد: ${ops.map((o) => opNameFa(o)).join("، ")}.`
    : `Based on your request, I propose ${ops.length} change${ops.length > 1 ? "s" : ""}: ${ops.map((o) => opNameEn(o)).join(", ")}.`;

  return { summary, ops };
}

function opNameEn(op: ChangePlanOp): string {
  switch (op.type) {
    case "setBrandColor": return "update the brand palette";
    case "setTheme": return `switch to ${op.params.theme === "light" ? "light" : "dark"} theme`;
    case "rewriteSectionText": return "rewrite section copy";
    case "addSection": return "add a new section";
    case "updateContact": return "update contact details";
    case "addContentType": return "add a new content type";
  }
}
function opNameFa(op: ChangePlanOp): string {
  switch (op.type) {
    case "setBrandColor": return "به‌روزرسانی پالت برند";
    case "setTheme": return `تغییر تم به ${op.params.theme === "light" ? "روشن" : "تیره"}`;
    case "rewriteSectionText": return "بازنویسی متن بخش";
    case "addSection": return "افزودن بخش جدید";
    case "updateContact": return "به‌روزرسانی اطلاعات تماس";
    case "addContentType": return "افزودن نوع محتوای جدید";
  }
}
