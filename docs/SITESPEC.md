# SiteSpec — the portable JSON contract (Phase B)

A `SiteSpec` is the complete, self-contained description of a generated website.
It is produced by the AI gateway (`purpose="plan"`), stored as JSON in
`Site.specJson`, consumed by the runtime engine (`/preview/{ownerId}/{slug}`),
and mutated only through applied ChangePlan ops (`src/modules/builder/diff.ts`).

Canonical TypeScript: `src/modules/ai-gateway/spec.ts` (with `sanitizeSpec()`
as the validation boundary for both mock and real-API output).

## Top-level shape

```ts
type SiteSpec = {
  version: 1,                       // contract version, always 1 today
  locale: "en" | "fa",              // primary content locale (drives dir/rtl)
  contentLocales?: string[],        // e.g. ["en","fa"] when the user picked Both
  brand: {
    name: string,                   // display name (<=80 chars)
    tagline: string,
    logoText: string,               // 1–3 chars shown in the logo mark
    colors: { primary, secondary, bg, surface, text, muted },  // #RRGGBB each
    font: "modern" | "elegant" | "classic",
    headingFont?: "sans" | "display" | "serif",   // from a theme preset; overrides font for headings
    theme: "dark" | "light",
    motion?: "subtle" | "standard" | "lively",    // motion intensity (default standard)
  },
  nav: { label: string, pageSlug: string }[],   // pageSlug is relative ("home")
  pages: Page[],
  contentTypes?: ContentType[],     // added by the extend flow / plan
  footer: { columns: { title, links: { label, href }[] }[], copyright },
}

type Page = { slug: string, title: string, navLabel?: string, sections: Section[] }

type Section = {
  id: string,                       // stable id, referenced by rewriteSectionText
  type: SectionType,
  variant?: string,                 // layout id from SECTION_VARIANTS[type]; missing/unknown → default
  props: Record<string, unknown>,   // free-form, per-type props
}

type ContentType = {
  name: string,                     // slug, underscores allowed ("courses")
  label: string,
  fields: { name, label, type: FieldType }[],
  items: Record<string, unknown>[], // values keyed by field.name
}

type FieldType = "text" | "textarea" | "number" | "image" | "date" | "boolean"
```

## SectionType → renderer map (`src/modules/runtime-engine/sections/`)

| type          | renderer file  | notable props                                                        |
|---------------|----------------|----------------------------------------------------------------------|
| hero          | hero.tsx       | title, subtitle, ctaLabel, ctaHref, secondaryLabel, secondaryHref, stats? |
| features      | features.tsx   | title, subtitle?, items: { title, desc, icon? }[]                    |
| services      | services.tsx   | title, items: { title, desc, price? }[]                              |
| about         | about.tsx      | title, body: string[] (paragraphs)                                   |
| gallery       | gallery.tsx    | title, items: { caption? }[] — gradients only, NO external images    |
| testimonials  | testimonials   | title, items: { quote, author, role? }[]                             |
| pricing       | pricing.tsx    | title, plans: { name, price, period?, features[], featured? }[]      |
| cta           | cta.tsx        | title, subtitle, ctaLabel, ctaHref                                   |
| contact       | contact.tsx    | title, subtitle?, email?, phone?, address?, hours?                   |
| faq           | faq.tsx        | title, items: { q, a }[]                                             |
| stats         | stats.tsx      | items: { value, label }[]                                            |
| blog-list     | blog-list.tsx  | title, posts: { title, excerpt?, tag?, date? }[]                     |
| content-list  | content-list   | title, subtitle?, contentType: string (must match a ContentType.name)|
| text          | text.tsx       | title?, body: string[]                                               |

## Hard rules (enforced by sanitizeSpec + diff.ts)

- **No external images anywhere.** Image slots render CSS gradients with a
  first-letter placeholder (`gradientFor()` in runtime-engine/helpers.ts).
- Colors must be `#RRGGBB`; invalid values fall back to theme defaults.
- `nav[].pageSlug` must reference an existing page slug (links get the preview
  basePath `/preview/{ownerId}/{slug}` prefixed at render time).
- FA locale → `dir="rtl"` + Vazirmatn font stack; en → per `font`/`headingFont`:
  body sans = Inter, heading display = Space Grotesk, serif = Playfair Display
  (headings) / Lora (body). Fonts load via Google Fonts CDN (no build fetch).
- `content-list` sections require a matching contentType (applyOps throws if
  missing, so a plan can never produce a dangling section).
- `section.variant` must appear in `SECTION_VARIANTS[type]` (spec.ts); anything
  else is dropped and the renderer falls back to the first (default) layout.
- `brand.motion` must be `subtle` | `standard` | `lively`; anything else is
  dropped (render-time default = standard).

## Section variants

Every section type ships 2–3 layouts (`SECTION_VARIANTS` in spec.ts). The
planner (mock or real AI) picks one per section; `sanitizeSection` validates it.
The first id per type is the pre-variants default, so older specs render
unchanged:

| type         | variants (first = default)          |
|--------------|--------------------------------------|
| hero         | centered, split, minimal             |
| features     | grid, rows, mosaic                   |
| services     | cards, rows                          |
| about        | panel, split                         |
| gallery      | grid, masonry                        |
| testimonials | cards, quotes                        |
| pricing      | cards, table                         |
| cta          | banner, inline                       |
| contact      | form, split                          |
| faq          | accordion, columns                   |
| stats        | band, plain                          |
| blog-list    | grid, list                           |
| content-list | cards, rows                          |
| text         | card, narrow                         |

## Motion library

`brand.motion` drives a CSS-only effect layer (`runtime-engine/motion.ts`):
scroll-reveal per section (`.sf-rv`) and staggered fades on cards (`.sf-rv-i`),
implemented with native scroll-driven animations behind `@supports
(animation-timeline: view())` — no JS, and browsers without support (or users
with reduced-motion) just see static content. `lively` additionally drifts the
hero gradient (`sf-drift`) and pulses the primary button glow (`sf-btn-glow`).
Mock assigns motion from the wizard intake (default standard); PLAN_SYSTEM
copies it into the spec.

## Theme presets

The wizard offers 6 curated presets (`src/modules/runtime-engine/theme-presets.ts`):
`tech-dark`, `bold-vivid`, `clean-light`, `corporate`, `editorial`, `warm-craft`.
Each preset fixes a palette (6 colors), a light/dark affinity and a font pairing
(heading + body). Selection priority in generation: preset > vibe > showcase
reference > business-type defaults. A preset whose light/dark mode matches the
selected theme also supplies the neutral surfaces; otherwise only its two accent
colors are applied. Persian sites always render Vazirmatn (pairing applies to
Latin content only).

## ChangePlan diff ops (`ChangePlanDiff = { summary, ops[] }`)

Exactly six op types (validated by `sanitizeDiff`, applied by `applyOps`):

| op                  | params                                                                 |
|---------------------|------------------------------------------------------------------------|
| `setBrandColor`     | `{ primary?: "#RRGGBB", secondary?: "#RRGGBB" }`                       |
| `setTheme`          | `{ theme: "dark" \| "light" }` (also swaps bg/surface/text/muted)      |
| `rewriteSectionText`| `{ pageSlug, sectionId?, title?, subtitle?, body?: string[] }`         |
| `addSection`        | `{ pageSlug, pageTitle?, navLabel?, sectionType, variant?, props }`    |
| `updateContact`     | `{ email?, phone?, address?, hours? }` (hits every contact section)    |
| `addContentType`    | `{ contentType: { name, label, fields[], items? } }` (replaces by name)|

Purpose strings on `AiCall` rows: exactly `plan` | `build` | `chat` | `extend`.
Provider: `mock` or the configured model name.