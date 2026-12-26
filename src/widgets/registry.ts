// Widget registry (ENGINE-PIVOT §3) — the ONLY place widget v1 is defined.
// The PLAN prompt's widget list and the STATIC page prompt's slot rules are
// GENERATED from this registry (no hand-maintained copies), and serve-time
// injection resolves slots through it.

import type { BlueprintWidgetName, BlueprintWidgetRef } from "@/modules/ai-gateway/blueprint";
import type { SiteLocale } from "@/i18n/locales";
import { contactFormWidget } from "./contact-form/embed";
import { newsletterFormWidget } from "./newsletter-form/embed";
import { sliderWidget } from "./slider/embed";
import { faqAccordionWidget } from "./faq-accordion/embed";
import { rateTableWidget } from "./rate-table/embed";
import { statsStripWidget } from "./stats-strip/embed";
import { describePropsSchema } from "./schema";
import type { WidgetDef, WidgetRenderCtx } from "./types";

export const WIDGET_REGISTRY: Record<BlueprintWidgetName, WidgetDef> = {
  "contact-form": contactFormWidget,
  "newsletter-form": newsletterFormWidget,
  slider: sliderWidget,
  "faq-accordion": faqAccordionWidget,
  "rate-table": rateTableWidget,
  "stats-strip": statsStripWidget,
};

export type { WidgetRenderCtx };

/** Props schema per widget — GENERATED from the declarative prop schemas
 *  (widgets/schema.ts), so the PLAN prompt, the validator and the dashboard
 *  form always agree (roadmap V4). */
export const WIDGET_PLAN_PROPS: Record<BlueprintWidgetName, string> = {
  "contact-form": describePropsSchema("contact-form"),
  "newsletter-form": describePropsSchema("newsletter-form"),
  slider: describePropsSchema("slider"),
  "faq-accordion": describePropsSchema("faq-accordion"),
  "rate-table": describePropsSchema("rate-table"),
  "stats-strip": describePropsSchema("stats-strip"),
};

/**
 * Render one declared widget to a self-contained HTML snippet.
 * Props are re-validated here — the blueprint is model output, the registry
 * is the trust boundary. Unknown names cannot reach this (injection only
 * resolves ids declared in the blueprint, which already whitelists names).
 */
export function renderWidget(ref: BlueprintWidgetRef, ctx: Omit<WidgetRenderCtx, "widgetId">): string {
  const def = WIDGET_REGISTRY[ref.widget];
  if (!def) return "";
  return def.render(ref.props ?? {}, { ...ctx, widgetId: ref.id });
}

/**
 * The prompt section for the STATIC page agent — generated from the site's
 * actual declared widgets (never hand-maintained). The agent only writes
 * placeholder containers; the platform injects the real widget.
 */
export function widgetSlotPromptSection(refs: BlueprintWidgetRef[], locale: SiteLocale): string {
  const head =
    "CONTROLLED WIDGETS — the platform renders these itself; you must NOT reimplement them" +
    " (no forms, carousels or accordions of your own for these purposes). Where a widget" +
    " belongs, write EXACTLY this placeholder container (your own heading/context around it is welcome):";
  const markup = `  <div data-sf-widget="<widget-name>" data-sf-widget-id="<id>"></div>`;
  const list = refs.length
    ? refs
        .map((r) => {
          const def = WIDGET_REGISTRY[r.widget];
          return `  - widget "${r.widget}", slot id "${r.id}", page "${r.pagePath}" — ${def?.label[locale] ?? r.widget}`;
        })
        .join("\n")
    : "  (none declared for this site — do not emit any widget containers)";
  const rules =
    "Rules: one container per declared slot, placed inside a meaningful section; the container" +
    " must be empty; a container with an id/name that is not declared above is silently removed.";
  return `${head}\n${markup}\nDeclared widgets:\n${list}\n${rules}`;
}
