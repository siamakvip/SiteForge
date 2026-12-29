// Section prop schemas (roadmap V6 — Visual Editor).
//
// The mirror of widgets/schema.ts for PAGE SECTIONS: a declarative prop
// schema per section type so the visual editor can render editing forms and
// the storage boundary can normalize props — ZERO tokens, same contract as
// widget instances (roadmap V4). The de-facto prop contract already existed
// as the runtime-engine section renderers' read set (getStr/getObjList...);
// these schemas lock that contract in ONE place:
//
//   - `validateSectionProps` normalizes raw props at the storage boundary
//     (sections API) with the same never-throw contract as the renderers —
//     unknown scalar keys the agent stored (e.g. gallery "gradient") are
//     preserved untouched, everything else is schema-clamped;
//   - `sectionCatalog` drives the editor UI: type labels, variant choices
//     and per-field forms (labels en/fa, locale-aware at render time).
//
// The renderers stay tolerance-based (they render whatever arrives) — the
// schema layer is the trust check for DASHBOARD edits, defense in depth for
// everything else.

import { strProp, boolProp, clampInt } from "@/widgets/html";
import { strListProp } from "@/widgets/strlist";
import type { WidgetFieldSchema, WidgetSchema } from "@/widgets/schema";
import { SECTION_VARIANTS, SECTION_TYPES, type SiteSpecSectionType } from "@/modules/ai-gateway/spec";
import { isMediaRef } from "@/modules/media/refs";

type L = { en: string; fa: string };
const f = (field: WidgetFieldSchema): WidgetFieldSchema => field;
const str = (key: string, en: string, fa: string, maxLength = 120): WidgetFieldSchema =>
  f({ key, type: "string", maxLength, label: { en, fa } });
/** REQUIRED item field — "all-required" lists keep an item only when these
 *  are non-empty (same semantics as the widget schemas). */
const reqStr = (key: string, en: string, fa: string, maxLength = 120): WidgetFieldSchema =>
  f({ key, type: "string", maxLength, required: true, label: { en, fa } });
const txt = (key: string, en: string, fa: string, maxLength = 800): WidgetFieldSchema =>
  f({ key, type: "text", maxLength, label: { en, fa } });
const strList = (key: string, en: string, fa: string, maxEntries = 12, maxLength = 200): WidgetFieldSchema =>
  f({ key, type: "stringlist", maxEntries, maxLength, label: { en, fa } });
const media = (key: string, en: string, fa: string): WidgetFieldSchema =>
  f({ key, type: "media", label: { en, fa } });
const bool = (key: string, en: string, fa: string, defaultValue = false): WidgetFieldSchema =>
  f({ key, type: "bool", defaultValue, label: { en, fa } });

/** Section image refs use the SPEC contract ("sf-media:<id>") — the same
 *  opaque shape the image pipeline stamps (media/refs.ts). The media-archive
 *  picker's "/api/media/<id>" paths are converted on the fly, so both input
 *  shapes are accepted and the stored value is always a spec ref. */
function sectionMediaProp(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const v = raw.trim();
  if (isMediaRef(v)) return v;
  const m = /^\/api\/media\/([A-Za-z0-9]{10,64})$/.exec(v);
  return m ? `sf-media:${m[1]}` : undefined;
}

// ---------- schemas ----------

/** Prop schema per section type — mirrors the runtime-engine read set. */
export const SECTION_SCHEMAS: Record<SiteSpecSectionType, WidgetSchema> = {
  hero: {
    fields: [
      str("title", "Title", "عنوان"),
      txt("subtitle", "Subtitle", "زیرعنوان", 300),
      str("ctaLabel", "Primary button label", "برچسب دکمه اصلی", 60),
      str("ctaHref", "Primary button link", "لینک دکمه اصلی", 300),
      str("secondaryLabel", "Secondary button label", "برچسب دکمه دوم", 60),
      str("secondaryHref", "Secondary button link", "لینک دکمه دوم", 300),
      str("imageQuery", "Image description (for AI image picking)", "توصیف تصویر (برای انتخاب تصویر با هوش مصنوعی)", 160),
      media("image", "Image (Split layout)", "تصویر (چیدمان دو ستونه)"),
      strList("badges", "Badges", "برچسب‌های کوچک", 8, 60),
    ],
  },
  features: {
    fields: [
      str("title", "Title", "عنوان"),
      txt("subtitle", "Subtitle", "زیرعنوان", 300),
      f({
        key: "items",
        type: "list",
        maxItems: 12,
        itemKeep: "all-required",
        label: { en: "Feature cards", fa: "کارت‌های ویژگی" },
        itemFields: [
          reqStr("title", "Title", "عنوان", 80),
          txt("desc", "Description", "توضیح", 400),
          str("icon", "Icon (sparkles, shield, globe…)", "آیکون (sparkles، shield، globe…)", 20),
        ],
      }),
    ],
  },
  services: {
    fields: [
      str("title", "Title", "عنوان"),
      txt("subtitle", "Subtitle", "زیرعنوان", 300),
      f({
        key: "items",
        type: "list",
        maxItems: 12,
        itemKeep: "all-required",
        label: { en: "Service cards", fa: "کارت‌های خدمات" },
        itemFields: [
          reqStr("title", "Title", "عنوان", 80),
          txt("desc", "Description", "توضیح", 400),
          str("price", "Price note", "یادداشت قیمت", 60),
        ],
      }),
    ],
  },
  about: {
    fields: [
      str("title", "Title", "عنوان"),
      strList("body", "Paragraphs (one per line)", "پاراگراف‌ها (هر خط یک پاراگراف)", 12, 800),
      strList("points", "Key points (one per line)", "نکات کلیدی (هر خط یک نکته)", 12, 200),
    ],
  },
  gallery: {
    fields: [
      str("title", "Title", "عنوان"),
      txt("subtitle", "Subtitle", "زیرعنوان", 300),
      f({
        key: "items",
        type: "list",
        maxItems: 24,
        itemKeep: "any",
        label: { en: "Images", fa: "تصاویر" },
        itemFields: [
          media("image", "Image", "تصویر"),
          str("caption", "Caption", "کپشن", 120),
          str("imageQuery", "Image description (for AI image picking)", "توصیف تصویر (برای انتخاب تصویر با هوش مصنوعی)", 160),
        ],
      }),
    ],
  },
  testimonials: {
    fields: [
      str("title", "Title", "عنوان"),
      f({
        key: "items",
        type: "list",
        maxItems: 12,
        itemKeep: "all-required",
        label: { en: "Testimonials", fa: "نظرات" },
        itemFields: [
          f({ key: "quote", type: "text", maxLength: 500, required: true, label: { en: "Quote", fa: "متن نظر" } }),
          reqStr("author", "Author", "نام", 80),
          str("role", "Role / company", "سمت / شرکت", 80),
        ],
      }),
    ],
  },
  pricing: {
    fields: [
      str("title", "Title", "عنوان"),
      txt("subtitle", "Subtitle", "زیرعنوان", 300),
      f({
        key: "plans",
        type: "list",
        maxItems: 6,
        itemKeep: "all-required",
        label: { en: "Plans", fa: "پلن‌ها" },
        itemFields: [
          reqStr("name", "Plan name", "نام پلن", 80),
          str("price", "Price", "قیمت", 60),
          str("period", "Period", "دوره", 40),
          strList("features", "Features (one per line)", "ویژگی‌ها (هر خط یک مورد)", 10, 120),
          bool("featured", "Highlight as popular", "برجسته‌سازی به‌عنوان پیشنهاد ما"),
        ],
      }),
    ],
  },
  cta: {
    fields: [
      str("title", "Title", "عنوان"),
      txt("subtitle", "Subtitle", "زیرعنوان", 300),
      str("buttonLabel", "Button label", "برچسب دکمه", 60),
      str("buttonHref", "Button link", "لینک دکمه", 300),
    ],
  },
  contact: {
    fields: [
      str("title", "Title", "عنوان"),
      txt("subtitle", "Subtitle", "زیرعنوان", 300),
      str("email", "Email", "ایمیل", 200),
      str("phone", "Phone", "تلفن", 40),
      str("address", "Address", "نشانی", 300),
      str("hours", "Opening hours", "ساعات کاری", 200),
    ],
  },
  faq: {
    fields: [
      str("title", "Title", "عنوان"),
      f({
        key: "items",
        type: "list",
        maxItems: 20,
        itemKeep: "all-required",
        label: { en: "Questions", fa: "پرسش‌ها" },
        itemFields: [
          reqStr("q", "Question", "پرسش", 200),
          f({ key: "a", type: "text", maxLength: 1000, required: true, label: { en: "Answer", fa: "پاسخ" } }),
        ],
      }),
    ],
  },
  stats: {
    fields: [
      f({
        key: "items",
        type: "list",
        maxItems: 8,
        itemKeep: "all-required",
        label: { en: "Stat items", fa: "آیتم‌های آمار" },
        itemFields: [
          reqStr("value", "Value", "مقدار", 40),
          reqStr("label", "Label", "برچسب", 120),
        ],
      }),
    ],
  },
  "blog-list": {
    fields: [
      str("title", "Title", "عنوان"),
      f({
        key: "posts",
        type: "list",
        maxItems: 12,
        itemKeep: "all-required",
        label: { en: "Posts", fa: "نوشته‌ها" },
        itemFields: [
          reqStr("title", "Post title", "عنوان نوشته", 120),
          str("tag", "Tag", "برچسب", 40),
          str("date", "Date", "تاریخ", 60),
          txt("excerpt", "Excerpt", "چکیده", 300),
        ],
      }),
    ],
  },
  "content-list": {
    fields: [
      str("title", "Title", "عنوان"),
      txt("subtitle", "Subtitle", "زیرعنوان", 300),
      // "options" is injected at catalog-build time (service) from the site's
      // contentTypes — the schema itself stays static.
      str("contentType", "Content type", "نوع محتوا", 60),
    ],
  },
  text: {
    fields: [
      str("title", "Title", "عنوان"),
      strList("body", "Paragraphs (one per line)", "پاراگراف‌ها (هر خط یک پاراگراف)", 12, 800),
    ],
  },
};

// ---------- catalog (editor UI) ----------

export const SECTION_TYPE_LABELS: Record<SiteSpecSectionType, L> = {
  hero: { en: "Hero", fa: "بنر اصلی" },
  features: { en: "Features", fa: "امکانات" },
  services: { en: "Services", fa: "خدمات" },
  about: { en: "About", fa: "درباره ما" },
  gallery: { en: "Gallery", fa: "گالری" },
  testimonials: { en: "Testimonials", fa: "نظرات مشتریان" },
  pricing: { en: "Pricing", fa: "تعرفه‌ها" },
  cta: { en: "Call to action", fa: "دعوت به اقدام" },
  contact: { en: "Contact", fa: "تماس با ما" },
  faq: { en: "FAQ", fa: "سوالات متداول" },
  stats: { en: "Stats", fa: "آمار" },
  "blog-list": { en: "Blog", fa: "وبلاگ" },
  "content-list": { en: "Content list", fa: "فهرست محتوا" },
  text: { en: "Text block", fa: "بلوک متنی" },
};

const VARIANT_LABELS: Record<string, Record<string, L>> = {
  hero: {
    centered: { en: "Centered", fa: "وسط‌چین" },
    split: { en: "Split (with image)", fa: "دو ستونه (با تصویر)" },
    minimal: { en: "Minimal", fa: "مینیمال" },
  },
  features: {
    grid: { en: "Card grid", fa: "شبکه کارت" },
    list: { en: "List", fa: "فهرستی" },
    strip: { en: "Strip", fa: "نواری" },
  },
  gallery: {
    mosaic: { en: "Mosaic", fa: "موزاییک" },
    rows: { en: "Rows", fa: "سطری" },
  },
  testimonials: {
    cards: { en: "Cards", fa: "کارت" },
    quotes: { en: "Quotes", fa: "نقل‌قول" },
  },
};

export type SectionCatalogEntry = {
  type: SiteSpecSectionType;
  label: L;
  fields: WidgetFieldSchema[];
  variants: { value: string; label: L }[];
};

/** Editor catalog — one entry per section type (registry order). */
export function sectionCatalog(): SectionCatalogEntry[] {
  return SECTION_TYPES.map((type) => ({
    type,
    label: SECTION_TYPE_LABELS[type],
    fields: SECTION_SCHEMAS[type].fields,
    variants: variantsOf(type),
  }));
}

/** Variant choices for one type (whitelisted per SECTION_VARIANTS). */
export function variantsOf(type: SiteSpecSectionType): { value: string; label: L }[] {
  return (SECTION_VARIANTS[type] ?? []).map((v) => ({
    value: v,
    label: VARIANT_LABELS[type]?.[v] ?? { en: v, fa: v },
  }));
}

// ---------- storage-boundary validator ----------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Validate one list item against `itemFields`; null = drop the item.
 *  Section flavor of the widget rule: media uses the sf-media spec-ref
 *  contract; bool/int carry defaults but never satisfy the keep rule. */
function validateSectionListItem(field: WidgetFieldSchema, raw: unknown): Record<string, unknown> | null {
  const o = isRecord(raw) ? raw : {};
  const out: Record<string, unknown> = {};
  let any = false;
  let allRequired = true;
  for (const it of field.itemFields ?? []) {
    if (it.type === "media") {
      const v = sectionMediaProp(o[it.key]);
      if (v !== undefined) {
        out[it.key] = v;
        any = true;
      } else if (it.required) {
        allRequired = false;
      }
    } else if (it.type === "stringlist") {
      const list = strListProp(o[it.key], it.maxLength ?? 200, it.maxEntries ?? 10);
      if (list.length > 0) {
        out[it.key] = list;
        any = true;
      } else if (it.required) {
        allRequired = false;
      }
    } else if (it.type === "bool") {
      out[it.key] = boolProp(o[it.key], it.defaultValue === true);
    } else if (it.type === "int") {
      out[it.key] = clampInt(
        o[it.key],
        it.min ?? 0,
        it.max ?? Number.MAX_SAFE_INTEGER,
        typeof it.defaultValue === "number" ? it.defaultValue : (it.min ?? 0)
      );
    } else {
      const v = strProp(o[it.key], it.maxLength ?? (it.type === "text" ? 2000 : 200));
      if (v !== undefined) {
        out[it.key] = v;
        any = true;
      } else if (it.required) {
        allRequired = false;
      }
    }
  }
  const keep = field.itemKeep === "all-required" ? allRequired : any;
  if (!keep) return null;
  // Item-level unknown-key passthrough — e.g. the gallery "gradient" the
  // agent generated is not schema-visible but the renderer reads it.
  const known = new Set((field.itemFields ?? []).map((x) => x.key));
  for (const [k, v] of Object.entries(o)) {
    if (known.has(k)) continue;
    if (typeof v === "string") {
      const s = v.trim().slice(0, 500);
      if (s) out[k] = s;
    } else if (typeof v === "number" && Number.isFinite(v)) {
      out[k] = v;
    } else if (typeof v === "boolean") {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Schema-driven prop normalizer for dashboard-edited sections — never
 * throws. Known keys are clamped per the schema; UNKNOWN scalar keys the
 * agent stored (gallery "gradient", future renderer extensions) are
 * preserved untouched (strings ≤500, finite numbers, booleans); everything
 * else is dropped.
 */
export function validateSectionProps(schema: WidgetSchema, raw: unknown): Record<string, unknown> {
  const r = isRecord(raw) ? raw : {};
  const out: Record<string, unknown> = {};
  for (const field of schema.fields) {
    switch (field.type) {
      case "string":
      case "text": {
        const v = strProp(r[field.key], field.maxLength ?? (field.type === "text" ? 2000 : 200));
        if (v !== undefined) out[field.key] = v;
        break;
      }
      case "media": {
        const v = sectionMediaProp(r[field.key]);
        if (v !== undefined) out[field.key] = v;
        break;
      }
      case "stringlist": {
        const list = strListProp(r[field.key], field.maxLength ?? 200, field.maxEntries ?? 12);
        if (list.length > 0) out[field.key] = list;
        break;
      }
      case "bool":
        out[field.key] = boolProp(r[field.key], field.defaultValue === true);
        break;
      case "int":
        out[field.key] = clampInt(
          r[field.key],
          field.min ?? 0,
          field.max ?? Number.MAX_SAFE_INTEGER,
          typeof field.defaultValue === "number" ? field.defaultValue : (field.min ?? 0)
        );
        break;
      case "list": {
        const arr = Array.isArray(r[field.key]) ? (r[field.key] as unknown[]).slice(0, field.maxItems ?? 50) : [];
        out[field.key] = arr
          .map((it) => validateSectionListItem(field, it))
          .filter((it): it is Record<string, unknown> => it !== null);
        break;
      }
    }
  }
  // Unknown-key passthrough — the agent-owned extras survive dashboard edits.
  const known = new Set(schema.fields.map((x) => x.key));
  for (const [k, v] of Object.entries(r)) {
    if (known.has(k)) continue;
    if (typeof v === "string") {
      const s = v.trim().slice(0, 500);
      if (s) out[k] = s;
    } else if (typeof v === "number" && Number.isFinite(v)) {
      out[k] = v;
    } else if (typeof v === "boolean") {
      out[k] = v;
    }
  }
  return out;
}

/** One-line props summary for the editor list (locale-aware). */
export function summarizeSection(type: SiteSpecSectionType, props: unknown, locale: "en" | "fa"): string {
  const l = locale === "fa" ? "fa" : "en";
  const r = isRecord(props) ? props : {};
  const parts: string[] = [];
  for (const field of SECTION_SCHEMAS[type].fields) {
    if (field.type === "list" || field.type === "stringlist") {
      const n = Array.isArray(r[field.key]) ? (r[field.key] as unknown[]).length : 0;
      if (n > 0) parts.push(`${field.label[l]}: ${n}`);
    } else if ((field.type === "string" || field.type === "text") && typeof r[field.key] === "string" && r[field.key]) {
      parts.push(String(r[field.key]).slice(0, 40));
    }
    if (parts.length >= 2) break;
  }
  return parts.join(" · ");
}
