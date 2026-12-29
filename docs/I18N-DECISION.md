# Decision: site languages (roadmap Phase 2, activity «تصمیم دوزبانگی»)

**Decision: lock each site to ONE content locale in the MVP.**

## What this means concretely

- A site renders exactly in `spec.locale` (`"en"` or `"fa"`). UI chrome,
  copy, nav, seo — all single-locale, decided in the wizard.
- The wizard's language choice remains the site's language; nothing changes
  for the user.
- `spec.contentLocales` (a legacy optional field) stays **accepted but
  ignored**: `sanitizeSpec` tolerates old specs that carry it, the renderer
  never branches on it, and generation always produces a single content
  locale. Documented in SITESPEC.md so nobody reintroduces a half-language.

## Why single-locale (and not a translation layer)

1. The audit showed «هر دو زبان» was never real: `contentLocales` existed but
   all copy was written once, in English, regardless. A translation layer
   without translation memory, per-locale SEO and editor UX would be a new
   half-working feature on top of an honest gap — exactly what the roadmap
   bans («قابلیت‌های ناتمام» must not multiply).
2. S4 acceptance requires a *clear, executed* language policy. A single,
   truthful locale per site is testable: render a Persian site → every string
   is Persian; render an English site → every string is English.
3. Persian needs its own typography stack (Vazirmatn, RTL) — a per-locale
   render path is already locale-specific in practice; the second locale
   doubles QA surface for every future feature (images alt, seo, footer…).

## Consequences

- PLAN/BUILD prompts already demand copy «in the requested content locale» —
  unchanged.
- The renderer keeps RTL/LTR handling per `spec.locale` (images included:
  `alt` text follows the site locale).
- Future multi-locale support = a real project (translation layer + per-locale
  render + editor) and needs its own roadmap phase; it is NOT a Phase 2 item.

## Multi-language readiness (2026-12-25)

Requirement from the product owner: full EN + FA support today; ar/fr/es
plausible later. Audit result per layer:

1. **Generated sites (static engine)** — locale-ready by construction:
   - `dir`/`lang` are taken from the generated `<html>` document, and the
     STATIC_PAGE prompt requires a full document per locale; RTL-safe CSS
     (`margin-inline`, logical properties) is part of the tokens contract.
   - Font per locale comes from the registry (`siteFont`), not a `=== "fa"`
     branch — a future RTL locale inherits correct direction + font.
2. **Platform UI (dashboard/wizard/public pages)** — bilingual via the
   `src/i18n/` dictionaries (en/fa) + `sf_locale` cookie + `<html lang dir>`
   in the root layout. The **admin area is intentionally English-only**
   (internal operator tool; revisit only if asked).
3. **Single source of truth** — `src/i18n/locales.ts` (`LOCALES` registry):
   code, dir, Intl tag, native name, site font, `enabled` flag. `en`/`fa`
   enabled; `ar` (RTL!), `fr`, `es` pre-registered with `enabled: false`.
   All locale validation (`sanitizeSpec`, blueprint, cookie) and dir/Intl/
   font lookups read this registry — no scattered `=== "fa"` checks remain
   in shared modules.

**To enable a future locale** (e.g. `ar`): 1) add dictionaries in `src/i18n/`,
2) flip `enabled: true` in the registry, 3) add content branches in the mock
gateway + locale copy guidance in prompts, 4) add its webfont to the root
layout font links (generated sites load the registry stack). No render,
serve, sanitize or bundle code changes — direction/Intl/font are data.
