// Deterministic content-type planner ("post-type extension").
// Parses a free-text description (EN or FA) into a contentType + nav + listing
// section ChangePlan. Falls back to sensible defaults when parsing fails.

import type { ChangePlanDiff, ChangePlanOp, SiteSpec, SiteSpecContentTypeField, SiteSpecFieldType } from "../spec";
import { safeSlug } from "../spec";

const TYPE_WORDS: Record<SiteSpecFieldType, string[]> = {
  number: ["price", "cost", "amount", "count", "duration", "score", "rating", "قیمت", "مبلغ", "تعداد", "مدت", "امتیاز", "نمره", "عدد"],
  date: ["date", "deadline", "published", "due", "تاریخ", "مهلت", "زمان"],
  image: ["image", "photo", "cover", "thumbnail", "تصویر", "عکس", "کاور"],
  boolean: ["featured", "published", "active", "available", "boolean", "برجسته", "منتشرشده", "فعال", "موجود"],
  textarea: ["description", "syllabus", "summary", "bio", "body", "content", "توضیح", "شرح", "خلاصه", "متن", "سرفصل", "درباره"],
  text: ["title", "name", "author", "instructor", "label", "slug", "عنوان", "نام", "نویسنده", "مدرس", "برچسب"],
};

const STOPWORDS = new Set([
  "add", "a", "an", "new", "post", "type", "content", "with", "and", "the", "for", "please",
  "create", "make", "feature", "section", "fields", "field", "want", "need", "list", "listing",
  "اضافه", "کن", "یک", "جدید", "نوع", "محتوا", "با", "و", "برای", "لطفا", "بساز", "ایجاد",
  "فیلد", "های", "ها", "بخش", "سکشن", "میخواهم", "می‌خواهم",
]);

function isFa(s: string): boolean {
  return /[\u0600-\u06FF]/.test(s);
}

function detectType(raw: string): SiteSpecFieldType {
  const t = raw.toLowerCase();
  for (const [type, words] of Object.entries(TYPE_WORDS) as [SiteSpecFieldType, string[]][]) {
    if (words.some((w) => t.includes(w))) return type;
  }
  return "text";
}

function cleanLabel(raw: string): string {
  // Strip command words ("Add a Courses" → "Courses").
  const words = raw
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && !STOPWORDS.has(w.toLowerCase().replace(/[^\w\u0600-\u06FF]/g, "")));
  return words.length > 0 ? words.join(" ") : raw.trim();
}

function extractName(description: string): { label: string; name: string } | null {
  // Quoted name: "Courses" or «دوره‌ها»
  const quoted = description.match(/["“»]([^"”«]{2,30})["“»]/) ?? description.match(/«([^»]{2,30})»/);
  if (quoted) {
    const label = cleanLabel(quoted[1].trim());
    return { label, name: safeSlug(label).replace(/-/g, "_") };
  }
  // "X post type" / "X content type" / "نوع محتوای X"
  const pt = description.match(/([A-Za-z\u0600-\u06FF][\w\u0600-\u06FF\s-]{1,24})\s+(post type|content type|نوع محتوا)/i);
  if (pt) {
    const label = cleanLabel(pt[1].trim());
    return { label, name: safeSlug(label).replace(/-/g, "_") };
  }
  // "Add a Courses ..." → first meaningful word(s)
  const words = description
    .split(/[\s,،.]+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 1 && !STOPWORDS.has(w.toLowerCase()));
  if (words.length > 0) {
    const label = words.slice(0, 2).join(" ");
    return { label, name: safeSlug(label).replace(/-/g, "_") };
  }
  return null;
}

function extractFields(description: string): SiteSpecContentTypeField[] {
  const fields: SiteSpecContentTypeField[] = [];
  const seen = new Set<string>();

  // "field X" / "فیلد X" mentions
  const fieldMatches = description.matchAll(/(?:field|فیلد)\s+["“«]?([\w\u0600-\u06FF][\w\u0600-\u06FF\s-]{1,20})["”»]?/gi);
  for (const m of fieldMatches) {
    const raw = m[1].trim();
    const name = safeSlug(raw).replace(/-/g, "_");
    if (!name || seen.has(name)) continue;
    seen.add(name);
    fields.push({ name, label: raw, type: detectType(raw) });
  }

  // "with A, B and C" tail
  const withMatch = description.match(/with\s+(.+)$/i) ?? description.match(/با\s+(.+)$/);
  if (withMatch) {
    const tail = withMatch[1]
      .replace(/\b(field|fields|فیلد|های|ها)\b/gi, "")
      .split(/,|،|\band\b|\bو\b/)
      .map((s) => s.trim())
      .filter((s) => s.length > 1 && s.length < 30);
    for (const raw of tail) {
      const name = safeSlug(raw).replace(/-/g, "_");
      if (!name || seen.has(name)) continue;
      seen.add(name);
      fields.push({ name, label: raw, type: detectType(raw) });
    }
  }

  if (fields.length === 0) {
    // Fallback: sensible defaults
    return [
      { name: "title", label: isFa(description) ? "عنوان" : "Title", type: "text" },
      { name: "description", label: isFa(description) ? "توضیحات" : "Description", type: "textarea" },
      { name: "image", label: isFa(description) ? "تصویر" : "Image", type: "image" },
      { name: "date", label: isFa(description) ? "تاریخ" : "Date", type: "date" },
    ];
  }

  // Always ensure a title-ish first field
  if (!fields.some((f) => f.type === "text" || f.name.includes("title") || f.name.includes("name"))) {
    fields.unshift({ name: "title", label: isFa(description) ? "عنوان" : "Title", type: "text" });
  }
  return fields.slice(0, 8);
}

function sampleItems(
  locale: "en" | "fa",
  fields: SiteSpecContentTypeField[],
  seed: number
): Record<string, unknown>[] {
  const fa = locale === "fa";
  const titlesEn = ["First entry", "Second entry", "Third entry"];
  const titlesFa = ["مورد اول", "مورد دوم", "مورد سوم"];
  return [0, 1].map((i) => {
    const item: Record<string, unknown> = {};
    for (const f of fields) {
      switch (f.type) {
        case "text":
          item[f.name] = `${fa ? titlesFa[i] : titlesEn[i]} ${i + 1}`;
          break;
        case "textarea":
          item[f.name] = fa
            ? "این یک نمونه‌ی محتواست؛ آن را از مدیریت محتوا ویرایش کنید."
            : "This is sample content — edit it from the content manager.";
          break;
        case "number":
          item[f.name] = (seed % 90 + 10) * (i + 1);
          break;
        case "image":
          item[f.name] = `${fa ? "نمونه" : "Sample"} ${i + 1}`;
          break;
        case "date":
          item[f.name] = new Date(Date.now() + i * 86400000).toISOString().slice(0, 10);
          break;
        case "boolean":
          item[f.name] = i === 0;
          break;
      }
    }
    return item;
  });
}

export function planContentType(spec: SiteSpec, description: string): ChangePlanDiff {
  const parsed = extractName(description);
  const label = parsed?.label ?? (isFa(description) ? "محتوای جدید" : "New Content");
  const name = parsed?.name ?? "new_content";
  const fields = extractFields(description);
  const fa = spec.locale === "fa";

  const contentType = {
    name,
    label,
    fields,
    items: sampleItems(spec.locale, fields, description.length),
  };

  const ops: ChangePlanOp[] = [
    { type: "addContentType", params: { contentType } },
    {
      type: "addSection",
      params: {
        pageSlug: name,
        pageTitle: label,
        navLabel: label,
        sectionType: "content-list",
        props: {
          title: label,
          subtitle: fa
            ? "همه موارد این بخش را این‌جا ببینید."
            : `Browse everything in ${label.toLowerCase()}.`,
          contentType: name,
        },
      },
    },
  ];

  const summary = fa
    ? `پیشنهاد می‌کنم نوع محتوای «${label}» با فیلدهای ${fields.map((f) => f.label).join("، ")} اضافه شود؛ یک صفحه‌ی لیست با همان نام و یک لینک در منو هم ساخته می‌شود.`
    : `I propose adding a "${label}" content type with fields ${fields.map((f) => f.label).join(", ")}. It comes with a listing page of the same name and a nav link.`;

  return { summary, ops };
}
