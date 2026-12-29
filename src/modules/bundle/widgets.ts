// Serve-time widget injection (ENGINE-PIVOT P3).
//
// The agent's page documents carry EMPTY placeholder containers:
//   <div data-sf-widget="contact-form" data-sf-widget-id="w1"></div>
// Injection runs on the RAW document BEFORE serve-time extraction, so widget
// <style> blocks join the page styles and widget <script> blocks are re-emitted
// as real executable scripts — exactly like bundle-authored scripts.
//
// Guarantees:
//   - only slots whose id matches a blueprint widget ref for THIS page render;
//   - agent-side props are never trusted (registry re-validates);
//   - unknown/garbled slots are neutralized to a comment;
//   - declared widgets WITHOUT a slot on the page are appended before </body>
//     (a "forgotten slot" must never silently drop a working contact form).

import type { BlueprintWidgetRef } from "@/modules/ai-gateway/blueprint";
import type { SiteLocale } from "@/i18n/locales";
import { renderWidget } from "@/widgets/registry";

export type WidgetInjectionCtx = {
  /** Blueprint widget refs ALREADY filtered to the page being served. */
  refs: BlueprintWidgetRef[];
  locale: SiteLocale;
  pageSlug: string;
  publicSlug?: string;
  preview: boolean;
};

export type InjectionResult = {
  doc: string;
  /** Slot ids that were replaced with the real widget. */
  injected: string[];
  /** Declared widgets on this page that had no slot — appended at the end. */
  missing: string[];
  /** Slot containers that matched no declared widget (neutralized). */
  unknown: number;
};

const SLOT_RE =
  /<div\b(?=[^>]*\bdata-sf-widget\s*=\s*["']([\w-]+)["'])(?=[^>]*\bdata-sf-widget-id\s*=\s*["']([^"']*)["'])[^>]*>(?:\s|<!--[\s\S]*?-->)*<\/div\s*>/gi;

export function injectWidgets(doc: string, ctx: WidgetInjectionCtx): InjectionResult {
  const byId = new Map(ctx.refs.map((r) => [r.id, r] as const));
  const used = new Set<string>();
  let unknown = 0;

  let out = doc.replace(SLOT_RE, (m, name: string, id: string) => {
    const ref = byId.get(id);
    if (!ref || ref.widget !== name) {
      unknown += 1;
      return `<!-- sf:widget-slot-removed -->`;
    }
    used.add(id);
    return renderWidget(ref, {
      locale: ctx.locale,
      pageSlug: ctx.pageSlug,
      publicSlug: ctx.publicSlug,
      preview: ctx.preview,
    });
  });

  const missing = ctx.refs.filter((r) => !used.has(r.id));
  if (missing.length > 0) {
    const rendered = missing
      .map((r) =>
        renderWidget(r, {
          locale: ctx.locale,
          pageSlug: ctx.pageSlug,
          publicSlug: ctx.publicSlug,
          preview: ctx.preview,
        })
      )
      .join("\n");
    if (/<\/body\s*>/i.test(out)) {
      out = out.replace(/<\/body\s*>/i, `${rendered}\n</body>`);
    } else {
      out += `\n${rendered}`;
    }
  }

  return { doc: out, injected: [...used], missing: missing.map((r) => r.id), unknown };
}
