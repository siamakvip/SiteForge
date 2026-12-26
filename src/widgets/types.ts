// Widget library contracts (ENGINE-PIVOT §3) — the single source of truth for
// the controlled widgets. The agent CALLS widgets (a placeholder container in
// the page HTML); the platform renders the real widget at serve time from the
// blueprint's props, so form submissions ALWAYS flow into the platform's
// standard endpoints + dashboard (the agent can never redirect them).

import type { SiteLocale } from "@/i18n/locales";

export type WidgetRenderCtx = {
  /** Site content locale (blueprint.locale) — widget copy follows the SITE. */
  locale: SiteLocale;
  /** Page the widget renders on (recorded with submissions). */
  pageSlug: string;
  /** Widget slot handle (blueprint.widgets[].id) — unique per site. */
  widgetId: string;
  /** Set ONLY on the public surface; the POST endpoints require it. */
  publicSlug?: string;
  /** Preview surface: forms render disabled with an honest notice. */
  preview: boolean;
};

export type WidgetDef = {
  name: string;
  label: Record<SiteLocale, string>;
  /** Registry category (roadmap V5 groundwork): "content" widgets are declared
   *  per-page by PLAN/build agents; "shell" widgets (V1: shared header/footer/
   *  nav) will be site-level definitions rendered once per site. Defaults to
   *  "content"; nothing shell-category exists until the Shared Shell (V1). */
  category?: "content" | "shell";
  /** Validate + normalize model-supplied props. ALWAYS returns safe props
   *  (invalid values fall back to defaults — never throws). */
  validateProps(raw: unknown): Record<string, unknown>;
  /** Self-contained snippet: <style> + markup + optional inline <script>.
   *  Scripts injected before serve-time extraction run like bundle scripts. */
  render(props: Record<string, unknown>, ctx: WidgetRenderCtx): string;
  /** One-line description used by the PLAN prompt (registry-generated list). */
  planHint: Record<SiteLocale, string>;
};
