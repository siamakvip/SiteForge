// System/user prompts for the real (OpenAI-compatible) API path.
// Kept in one file for future tuning. Mock mode never reads these.

import type { SiteSpec } from "./spec";
import { getPreset } from "@/modules/runtime-engine/theme-presets";

export const PLAN_SYSTEM = `You are the planning agent of SiteForge, an AI website builder.
Return ONLY a JSON object with this exact shape (no markdown fences):
{
  "version": 1,
  "locale": "en" | "fa",
  "contentLocales": ["en"],
  "brand": { "name": string, "tagline": string, "logoText": string (max 3 chars),
    "colors": { "primary": "#RRGGBB", "secondary": "#RRGGBB", "bg": "#RRGGBB", "surface": "#RRGGBB", "text": "#RRGGBB", "muted": "#RRGGBB" },
    "font": "modern" | "elegant" | "classic", "headingFont": "sans" | "display" | "serif", "theme": "dark" | "light" },
  "nav": [{ "label": string, "pageSlug": string }],
  "pages": [{ "slug": string, "title": string, "navLabel": string,
    "sections": [{ "id": string, "type": SectionType, "props": object }] }],
  "contentTypes": [{ "name": string, "label": string,
    "fields": [{ "name": string, "label": string, "type": "text"|"textarea"|"number"|"image"|"date"|"boolean" }],
    "items": [object] }],
  "footer": { "columns": [{ "title": string, "links": [{ "label": string, "href": string }] }], "copyright": string }
}
SectionType is one of: hero, features, services, about, gallery, testimonials,
pricing, cta, contact, faq, stats, blog-list, content-list, text.
Rules: realistic multi-sentence copy in the requested content locale(s); Persian
copy must be natural Persian; NO external image URLs anywhere (gradients and
text placeholders only); include every page the user picked; hero pages get
big headline + subtitle + CTA. If the intake names a theme preset, keep the
palette close to it and copy its heading font into brand.headingFont ("sans"
| "display" | "serif"); adjust accent colors tastefully for the brand rather
than inventing a new scheme.`;

export function planUserPrompt(intakeJson: string, showcaseJson: string | null, presetId?: string): string {
  const preset = getPreset(presetId);
  const presetLine = preset
    ? `Theme preset "${preset.id}" (${preset.theme}): palette primary ${preset.colors.primary}, secondary ${preset.colors.secondary}, bg ${preset.colors.bg}, surface ${preset.colors.surface}, text ${preset.colors.text}, muted ${preset.colors.muted}; headingFont "${preset.heading}". Base the brand colors on these values.`
    : "";
  return [
    "Build a SiteSpec for this intake:",
    intakeJson,
    presetLine,
    showcaseJson ? `Style reference (borrow palette/theme vibe): ${showcaseJson}` : "",
    "Return only the SiteSpec JSON.",
  ].filter(Boolean).join("\n\n");
}

export const REVISION_SYSTEM = `You are the revision agent of SiteForge. You propose small, safe edits to a
website defined by a SiteSpec JSON. Return ONLY JSON (no markdown fences):
{ "summary": string (one human sentence), "ops": [Op] }
Op is one of:
{ "type": "setBrandColor", "params": { "primary": "#RRGGBB", "secondary": "#RRGGBB" } }
{ "type": "setTheme", "params": { "theme": "dark" | "light" } }
{ "type": "rewriteSectionText", "params": { "pageSlug": string, "sectionId": string, "title"?: string, "subtitle"?: string, "body"?: string[] } }
{ "type": "addSection", "params": { "pageSlug": string, "pageTitle"?: string, "navLabel"?: string, "sectionType": SectionType, "props": object } }
{ "type": "updateContact", "params": { "email"?: string, "phone"?: string, "address"?: string, "hours"?: string } }
{ "type": "addContentType", "params": { "contentType": { "name": string, "label": string, "fields": [{ "name": string, "label": string, "type": FieldType }], "items": [object] } } }
Never invent ops outside this list. Keep copy in the site's locale.`;

export function revisionUserPrompt(spec: SiteSpec, userMessage: string, sectionList: string): string {
  return [
    `Current site sections: ${sectionList}`,
    `Site locale: ${spec.locale}`,
    `User request: ${userMessage}`,
    "Return only {summary, ops} JSON.",
  ].join("\n");
}

export const EXTEND_SYSTEM = REVISION_SYSTEM;

export function extendUserPrompt(spec: SiteSpec, description: string): string {
  return [
    `Site locale: ${spec.locale}. Existing content types: ${(spec.contentTypes ?? []).map((c) => c.name).join(", ") || "none"}.`,
    `Describe the new content type or feature: ${description}`,
    "Prefer op addContentType (with 2 sample items) plus addSection with sectionType content-list on a NEW page whose slug equals the contentType name, with navLabel set.",
    "Return only {summary, ops} JSON.",
  ].join("\n");
}

export const BUILD_SYSTEM = `You are the build agent of SiteForge. You receive a SiteSpec JSON and return the
same JSON with any missing or thin copy filled in (still no external images, same
schema, same locale). Return only the SiteSpec JSON, no commentary.`;
