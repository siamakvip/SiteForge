// Widget prop schemas (roadmap V4 — Schema Dashboard).
//
// The engine-pivot widget library already separates DEFINITION (WidgetDef,
// hand-written validate+render) from INSTANCE (BlueprintWidgetRef). V4 adds
// the missing layer between them: a DECLARATIVE prop schema per widget that
// BOTH the dashboard and the validator read, so widget instances can be
// created/edited in the dashboard with ZERO tokens:
//
//   - `validatePropsBySchema` normalizes raw props at the storage boundary
//     (widget CRUD API) with the same never-throw contract as the embeds.
//   - `describePropsSchema` generates the PLAN prompt's props strings, so
//     the prompt, the validator and the dashboard form share one source.
//
// The hand-written validate() inside each embed REMAINS the render-time trust
// boundary (defense in depth). The coherence between this schema layer and
// the embed validators is enforced by tests (widgets-schema.test.ts): both
// must produce canonically-equal props for the same raw input.

import { boolProp, clampInt, mediaPathProp, strProp } from "@/widgets/html";
import { strListProp } from "@/widgets/strlist";
import type { BlueprintWidgetName } from "@/modules/ai-gateway/blueprint";

export type WidgetFieldType =
  | "string"
  | "text"
  | "bool"
  | "int"
  | "media"
  | "list"
  // Roadmap V6 (Visual Editor): a plain list of short strings (section
  // badges/paragraph lists/plan feature lists). Edited as one-item-per-line
  // text; stored as string[]. Never used by widgets today — kept here so the
  // validation machinery stays shared between widget AND section schemas.
  | "stringlist";

export type WidgetFieldSchema = {
  key: string;
  type: WidgetFieldType;
  label: { en: string; fa: string };
  /** string/text: trim + clamp length (default 200 / 2000). */
  maxLength?: number;
  /** int: clamp range. */
  min?: number;
  max?: number;
  /** bool/int fallback (bool default false, int default min ?? 0). */
  defaultValue?: boolean | number;
  /** list item field: the item is dropped when a required field is empty. */
  required?: boolean;
  /** list: nested item fields. */
  itemFields?: WidgetFieldSchema[];
  /** stringlist: maximum entries (default 12). */
  maxEntries?: number;
  /** list keep rule — "any" (keep when ANY field non-empty, slider) or
   *  "all-required" (keep only when ALL required fields non-empty, faq). */
  itemKeep?: "any" | "all-required";
  /** list: maximum item count. */
  maxItems?: number;
};

export type WidgetSchema = {
  fields: WidgetFieldSchema[];
};

const field = (f: WidgetFieldSchema): WidgetFieldSchema => f;

/** Prop schema per widget — mirrors each embed's validate() exactly. */
export const WIDGET_SCHEMAS: Record<BlueprintWidgetName, WidgetSchema> = {
  "contact-form": {
    fields: [
      field({ key: "heading", type: "string", maxLength: 200, label: { en: "Heading", fa: "تیتر" } }),
      field({ key: "submitLabel", type: "string", maxLength: 100, label: { en: "Submit label", fa: "برچسب دکمه ارسال" } }),
      field({ key: "successMessage", type: "string", maxLength: 300, label: { en: "Success message", fa: "پیام موفقیت" } }),
    ],
  },
  "newsletter-form": {
    fields: [
      field({ key: "heading", type: "string", maxLength: 200, label: { en: "Heading", fa: "تیتر" } }),
      field({ key: "placeholder", type: "string", maxLength: 120, label: { en: "Input placeholder", fa: "متن راهنما" } }),
      field({ key: "submitLabel", type: "string", maxLength: 100, label: { en: "Submit label", fa: "برچسب دکمه ارسال" } }),
    ],
  },
  slider: {
    fields: [
      field({
        key: "slides",
        type: "list",
        maxItems: 12,
        itemKeep: "any",
        label: { en: "Slides", fa: "اسلایدها" },
        itemFields: [
          field({ key: "image", type: "media", label: { en: "Image", fa: "تصویر" } }),
          field({ key: "title", type: "string", maxLength: 120, label: { en: "Title", fa: "عنوان" } }),
          field({ key: "caption", type: "string", maxLength: 300, label: { en: "Caption", fa: "کپشن" } }),
        ],
      }),
      field({ key: "autoplay", type: "bool", defaultValue: true, label: { en: "Autoplay", fa: "پخش خودکار" } }),
      field({
        key: "interval",
        type: "int",
        min: 3000,
        max: 10_000,
        defaultValue: 5000,
        label: { en: "Interval (ms)", fa: "فاصله (میلی‌ثانیه)" },
      }),
    ],
  },
  "faq-accordion": {
    fields: [
      field({
        key: "items",
        type: "list",
        maxItems: 20,
        itemKeep: "all-required",
        label: { en: "Questions", fa: "پرسش‌ها" },
        itemFields: [
          field({ key: "q", type: "string", maxLength: 200, required: true, label: { en: "Question", fa: "پرسش" } }),
          field({ key: "a", type: "text", maxLength: 1000, required: true, label: { en: "Answer", fa: "پاسخ" } }),
        ],
      }),
    ],
  },
  "rate-table": {
    fields: [
      field({ key: "title", type: "string", maxLength: 120, label: { en: "Title", fa: "عنوان" } }),
      field({
        key: "rates",
        type: "list",
        maxItems: 30,
        itemKeep: "all-required",
        label: { en: "Rate rows", fa: "سطرهای نرخ" },
        itemFields: [
          field({ key: "symbol", type: "string", maxLength: 40, required: true, label: { en: "Symbol", fa: "نماد" } }),
          field({ key: "price", type: "string", maxLength: 40, required: true, label: { en: "Price", fa: "قیمت" } }),
          field({ key: "change", type: "string", maxLength: 20, label: { en: "Change (+x% / -x%)", fa: "تغییر (+x٪ / -x٪)" } }),
          field({ key: "note", type: "string", maxLength: 120, label: { en: "Note", fa: "یادداشت" } }),
        ],
      }),
    ],
  },
  "stats-strip": {
    fields: [
      field({
        key: "stats",
        type: "list",
        maxItems: 8,
        itemKeep: "all-required",
        label: { en: "Stats", fa: "آمارها" },
        itemFields: [
          field({ key: "value", type: "string", maxLength: 40, required: true, label: { en: "Value", fa: "مقدار" } }),
          field({ key: "label", type: "string", maxLength: 120, required: true, label: { en: "Label", fa: "برچسب" } }),
        ],
      }),
    ],
  },
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Validate one list item against `itemFields`; null = drop the item.
 *  Empty optional values are omitted (JSON-equal to the embeds' undefined).
 *  bool/int item fields always produce a value (their default) but — being
 *  non-content — never satisfy the keep rule on their own. */
function validateListItem(field: WidgetFieldSchema, raw: unknown): Record<string, unknown> | null {
  const o = isRecord(raw) ? raw : {};
  const out: Record<string, unknown> = {};
  let any = false;
  let allRequired = true;
  for (const f of field.itemFields ?? []) {
    if (f.type === "stringlist") {
      const list = strListProp(o[f.key], f.maxLength ?? 200, f.maxEntries ?? 10);
      if (list.length > 0) {
        out[f.key] = list;
        any = true;
      } else if (f.required) {
        allRequired = false;
      }
    } else if (f.type === "bool") {
      out[f.key] = boolProp(o[f.key], f.defaultValue === true);
    } else if (f.type === "int") {
      out[f.key] = clampInt(
        o[f.key],
        f.min ?? 0,
        f.max ?? Number.MAX_SAFE_INTEGER,
        typeof f.defaultValue === "number" ? f.defaultValue : (f.min ?? 0)
      );
    } else {
      let v: string | undefined;
      if (f.type === "media") v = mediaPathProp(o[f.key]);
      else if (f.type === "string" || f.type === "text") v = strProp(o[f.key], f.maxLength ?? (f.type === "text" ? 2000 : 200));
      if (v !== undefined) {
        out[f.key] = v;
        any = true;
      } else if (f.required) {
        allRequired = false;
      }
    }
  }
  const keep = field.itemKeep === "all-required" ? allRequired : any;
  return keep ? out : null;
}

/**
 * Generic schema-driven prop validator — the storage-boundary trust check
 * for dashboard-edited widget instances. Same contract as the embeds:
 * ALWAYS returns safe props, never throws, invalid values fall back to
 * defaults. Output is canonically equal to the per-widget validateProps.
 */
export function validatePropsBySchema(schema: WidgetSchema, raw: unknown): Record<string, unknown> {
  const r = isRecord(raw) ? raw : {};
  const out: Record<string, unknown> = {};
  for (const f of schema.fields) {
    switch (f.type) {
      case "string":
      case "text": {
        const v = strProp(r[f.key], f.maxLength ?? (f.type === "text" ? 2000 : 200));
        if (v !== undefined) out[f.key] = v;
        break;
      }
      case "media": {
        const v = mediaPathProp(r[f.key]);
        if (v !== undefined) out[f.key] = v;
        break;
      }
      case "stringlist": {
        const list = strListProp(r[f.key], f.maxLength ?? 200, f.maxEntries ?? 12);
        if (list.length > 0) out[f.key] = list;
        break;
      }
      case "bool":
        out[f.key] = boolProp(r[f.key], f.defaultValue === true);
        break;
      case "int":
        out[f.key] = clampInt(
          r[f.key],
          f.min ?? 0,
          f.max ?? Number.MAX_SAFE_INTEGER,
          typeof f.defaultValue === "number" ? f.defaultValue : (f.min ?? 0)
        );
        break;
      case "list": {
        const arr = Array.isArray(r[f.key]) ? (r[f.key] as unknown[]).slice(0, f.maxItems ?? 50) : [];
        const items = arr
          .map((it) => validateListItem(f, it))
          .filter((it): it is Record<string, unknown> => it !== null);
        out[f.key] = items;
        break;
      }
    }
  }
  return out;
}

/**
 * Human-readable props string for the PLAN prompt — GENERATED from the
 * schema (the hand-maintained WIDGET_PLAN_PROPS strings are retired).
 */
export function describePropsSchema(name: BlueprintWidgetName): string {
  const parts = WIDGET_SCHEMAS[name].fields.map((f) => {
    switch (f.type) {
      case "string":
        return `"${f.key}"?: string`;
      case "text":
        return `"${f.key}"?: string (≤${f.maxLength ?? 2000})`;
      case "bool":
        return `"${f.key}"?: boolean${f.defaultValue !== undefined ? ` (default ${f.defaultValue})` : ""}`;
      case "int":
        return `"${f.key}"?: number (${f.min ?? 0}–${f.max ?? "∞"}${f.defaultValue !== undefined ? `, default ${f.defaultValue}` : ""})`;
      case "media":
        return `"${f.key}"?: "/api/media/<id>"`;
      case "stringlist":
        return `"${f.key}"?: string[] (≤${f.maxEntries ?? 12} × ≤${f.maxLength ?? 200})`;
      case "list": {
        const items = (f.itemFields ?? [])
          .map((it) => {
            const type =
              it.type === "media"
                ? `"/api/media/<id>"`
                : it.type === "bool"
                  ? "boolean"
                  : it.type === "int"
                    ? "number"
                    : it.type === "stringlist"
                      ? "string[]"
                      : "string";
            const optional = it.required ? "" : "?";
            const len = it.maxLength ? ` (≤${it.maxLength})` : "";
            return `"${it.key}"${optional}: ${type}${len}`;
          })
          .join(", ");
        return `"${f.key}"?: [{ ${items} }]${f.maxItems ? ` (≤${f.maxItems})` : ""}`;
      }
    }
  });
  return `{ ${parts.join(", ")} }`;
}

/** One-line props summary for the dashboard list (locale-aware). */
export function summarizeProps(name: BlueprintWidgetName, props: unknown, locale: "en" | "fa"): string {
  const l = locale === "fa" ? "fa" : "en";
  const r = isRecord(props) ? props : {};
  const parts: string[] = [];
  for (const f of WIDGET_SCHEMAS[name].fields) {
    if (f.type === "list") {
      const n = Array.isArray(r[f.key]) ? (r[f.key] as unknown[]).length : 0;
      parts.push(`${f.label[l]}: ${n}`);
    } else if ((f.type === "string" || f.type === "text") && typeof r[f.key] === "string" && r[f.key]) {
      parts.push(String(r[f.key]).slice(0, 40));
    }
  }
  return parts.join(" · ");
}
