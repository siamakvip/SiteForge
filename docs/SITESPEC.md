# SiteSpec — the portable JSON contract (Phase B)

A `SiteSpec` is the complete, self-contained description of a generated website.
It is produced by the AI gateway (`purpose="plan"`), stored as JSON in
`Site.specJson`, consumed by the runtime engine (`/preview/{ownerId}/{slug}`),
and mutated only through applied ChangePlan ops (`src/modules/builder/diff.ts`).

Canonical TypeScript: `src/modules/ai-gateway/spec.ts` (with `sanitizeSpec()`
as the validation boundary for both mock and real-API output).

## SiteBlueprint (ENGINE-PIVOT P1, 2026-12-25)

Since the agent-driven pivot, PLAN additionally produces a **SiteBlueprint**
(`blueprintVersion: 1`, canonical type `src/modules/ai-gateway/blueprint.ts`,
stored in `Site.blueprintJson` + `SiteVersion.blueprint`):

```ts
type SiteBlueprint = {
  blueprintVersion: 1,
  engine: "static" | "react",       // build engine — decided by the need
  locale, contentLocales?,
  tokens: { theme, palette, font, design },   // design foundation of the site
  pages: [{ path, title, navLabel?, seo? }],  // mirrors the (repaired) spec pages
  widgets: [{ id, widget, pagePath, props? }],// widget-library refs (v1: 4 widgets)
  brief: string,                    // free-creation guidance for the build agent
  contentTypes?,                    // transitional, carried over from the spec
}
```

- The PLAN prompt returns `{ spec, engine, brief, widgets }`; a bare spec is
  still accepted (blueprint derived with deterministic defaults).
- `deriveBlueprint()` rebuilds the blueprint from the coverage-REPAIRED spec,
  so pages always match what is committed; the model's engine/brief/widgets
  extras are preserved.
- P1 keeps rendering the transitional SiteSpec; P2 swaps the build to the
  agent-written SiteBundle (`Site.bundleJson` column already exists).

## Top-level shape

```ts
type SiteSpec = {
  version: 1,                       // contract version, always 1 today
  locale: "en" | "fa",              // primary content locale (drives dir/rtl)
  contentLocales?: string[],        // e.g. ["en","fa"] when the user picked Both
  design?: DesignTokens,            // Phase 1 — optional, falls back to defaults
  brand: {
    name: string,                   // display name (<=80 chars)
    tagline: string,
    logoText: string,               // 1–3 chars shown in the logo mark
    colors: { primary, secondary, bg, surface, text, muted },  // #RRGGBB each
    font: "modern" | "elegant" | "classic",
    theme: "dark" | "light",
  },
  nav: { label: string, pageSlug: string }[],   // pageSlug is relative ("home")
  pages: Page[],
  contentTypes?: ContentType[],     // added by the extend flow / plan
  footer: { columns: { title, links: { label, href }[] }[], copyright },
}

// Phase 1 — cross-cutting design tokens. Absent on legacy specs →
// DEFAULT_DESIGN at render time ({ density: regular, radius: soft,
// motion: subtle, align: center, buttonStyle: gradient }). Nothing breaks.
type DesignTokens = {
  density:   "compact" | "regular" | "airy",      // section padding scale
  radius:    "sharp" | "soft" | "rounded",        // corner radius scale
  motion:    "none" | "subtle" | "expressive",    // hover/entrance level
  align:     "center" | "start",                  // default heading alignment
  buttonStyle: "solid" | "gradient" | "outline",  // primary CTA treatment
}

type Page = {
  slug: string,
  title: string,
  navLabel?: string,
  seo?: {            // Phase 1 (S1) — per-page metadata, optional
    title?: string,          // <=120 chars; falls back to "<page> | <brand>"
    description?: string,    // <=300 chars; falls back to the tagline
    ogTitle?: string,        // falls back to seo.title
    ogDescription?: string,  // falls back to seo.description
  },
  sections: Section[],
}

type Section = {
  id: string,                       // stable id, referenced by rewriteSectionText
  type: SectionType,
  variant?: string,                 // Phase 1 — layout variant, see table below
  props: Record<string, unknown>,   // free-form, per-type props
}
```

```ts
// (continued)
type ContentType = {
  name: string,                     // slug, underscores allowed ("courses")
  label: string,
  fields: { name, label, type: FieldType }[],
  items: Record<string, unknown>[], // values keyed by field.name
}

type FieldType = "text" | "textarea" | "number" | "image" | "date" | "boolean"
```

## Section variants (Phase 1)

Repeated section types have layout variants. Unknown/absent values render the
default (first entry), so legacy specs are unaffected.

| type          | variants                        | default     |
|---------------|---------------------------------|-------------|
| hero          | centered / split / minimal      | centered    |
| features      | grid / list / strip             | grid        |
| gallery       | mosaic / rows                   | rows        |
| testimonials  | cards / quotes                  | cards       |

The mock generator picks a whole per-site design identity (tokens + variants
+ home section order) deterministically from the intake, so two different
intakes produce visibly different sites; the PLAN prompt instructs the real
model to do the same.

## Font stocks (Phase 1 — problem 14 fix)

| font    | headings (en)             | body (en)                    | fa            |
|---------|---------------------------|------------------------------|---------------|
| modern  | Inter, weight 800         | Inter                        | Vazirmatn 800 |
| elegant | Playfair Display, 600     | Inter                        | Vazirmatn 600 |
| classic | Lora, 700                 | Georgia / Lora               | Vazirmatn 700 |

Playfair Display + Lora are loaded via Google Fonts in the root layout.
Persian has one loaded face (Vazirmatn) — the stocks differ by heading
weight/tracking there.

## SectionType → renderer map (`src/modules/runtime-engine/sections/`)

| type          | renderer file  | notable props                                                        |
|---------------|----------------|----------------------------------------------------------------------|
| hero          | hero.tsx       | title, subtitle, ctaLabel, ctaHref, secondaryLabel, secondaryHref, stats?, image? (sf-media ref, split panel), imageQuery? |
| features      | features.tsx   | title, subtitle?, items: { title, desc, icon? }[]                    |
| services      | services.tsx   | title, items: { title, desc, price? }[]                              |
| about         | about.tsx      | title, body: string[] (paragraphs)                                   |
| gallery       | gallery.tsx    | title, items: { caption?, image? (sf-media ref), imageQuery? }[]     |
| testimonials  | testimonials   | title, items: { quote, author, role? }[]                             |
| pricing       | pricing.tsx    | title, plans: { name, price, period?, features[], featured? }[]      |
| cta           | cta.tsx        | title, subtitle, ctaLabel, ctaHref                                   |
| contact       | contact.tsx    | title, subtitle?, email?, phone?, address?, hours?                   |
| faq           | faq.tsx        | title, items: { q, a }[]                                             |
| stats         | stats.tsx      | items: { value, label }[]                                            |
| blog-list     | blog-list.tsx  | title, posts: { title, excerpt?, tag?, date? }[]                     |
| content-list  | content-list   | title, subtitle?, contentType: string (must match a ContentType.name)|
| text          | text.tsx       | title?, body: string[]                                               |

## Images (Phase 2 — scenario S4)

Image slots (hero split panel, gallery tiles, content-list thumbs of types
with an `image` field) are filled by the platform image pipeline during the
build — NEVER by the planner/model. Specs reference images as opaque refs:

```
"image": "sf-media:<id>"        // section prop (hero panel) or item field
"imageQuery": "espresso closeup" // optional planner HINT (motif words only)
```

- `sf-media:<id>` resolves to `GET /api/media/<id>`; the renderer accepts
  ONLY this exact shape — external URLs, data: URIs or legacy labels can
  never render, so a prompt-injected spec cannot smuggle remote content.
- A missing/failed/invalid ref falls back to the brand gradient of that slot
  (identical layout, nothing breaks).
- `imageQuery` is free text the planner MAY add; the image pipeline uses it
  as the content-aware selection hint. Models never emit URLs.
- Content-type items: the field with `type: "image"` holds the same ref
  (pipeline writes generated refs there; the content manager can replace
  them with user uploads).

Full pipeline architecture: `docs/IMAGES.md`.

## Hard rules (enforced by sanitizeSpec + diff.ts)

- **Images come from the platform, not from the model.** Models may add
  `imageQuery` motif hints but never URLs; the only renderable image value is
  an `sf-media:<id>` ref produced by the image pipeline or a user upload
  (Phase 2 — see the Images section above).
- Colors must be `#RRGGBB`; invalid values fall back to theme defaults.
- Duplicate page slugs are dropped (later duplicate loses) — slugs can never
  shadow each other at render time.
- `nav[].pageSlug` must reference an existing page slug (links get the preview
  basePath `/preview/{ownerId}/{slug}` prefixed at render time). The PLAN path
  additionally guarantees nav presence for EVERY confirmed intake page
  (coverage validator, `src/modules/builder/coverage.ts`).
- FA locale → `dir="rtl"` + Vazirmatn font stack; en → Inter / Playfair / Lora
  per font (see table above).
- `content-list` sections require a matching contentType (applyOps throws if
  missing, so a plan can never produce a dangling section).
- `rewriteSectionText` with an explicit `sectionId` that does not exist is
  REJECTED (reported in the apply report) — no silent fallback to the hero.
- `addSection` with an unknown `sectionType` is rejected the same way.

## Preview metadata (Phase 1, S1)

Both preview routes export `generateMetadata` reading the page's `seo` fields
(`buildPreviewMetadata` in preview-view.tsx): title/description/openGraph per
page, falling back to brand values. Unpublished sites are served with
`robots: noindex, nofollow`. An unknown page slug 404s — only the bare home
route falls back to the first page.

## ChangePlan diff ops (`ChangePlanDiff = { summary, ops[] }`)

Exactly six op types (validated by `sanitizeDiff`, applied by `applyOps`):

| op                  | params                                                                 |
|---------------------|------------------------------------------------------------------------|
| `setBrandColor`     | `{ primary?: "#RRGGBB", secondary?: "#RRGGBB" }`                       |
| `setTheme`          | `{ theme: "dark" \| "light" }` (also swaps bg/surface/text/muted)      |
| `rewriteSectionText`| `{ pageSlug, sectionId?, title?, subtitle?, body?: string[] }` — explicit sectionIds must resolve |
| `addSection`        | `{ pageSlug, pageTitle?, navLabel?, sectionType, props }` — sectionType must be known |
| `updateContact`     | `{ email?, phone?, address?, hours? }` (hits every contact section)    |
| `addContentType`    | `{ contentType: { name, label, fields[], items? } }` (replaces by name)|

Rejected ops never disappear: `applyOps` returns an `{ applied, failed[] }
report, the apply route surfaces it (`opsApplied` / `opsRejected[{type,
reason}]`) and the chat panel renders the failures with reasons.

## Revision-chat context (Phase 1, S2 — problem 4 fix)

`revisionUserPrompt(spec, message, _sectionList, recentMessages)` embeds a full
content digest (`buildSiteContentDigest`): brand + palette, then EVERY page
with EVERY section's current text (truncated) and its `id`, plus the last ~6
chat messages. The system prompt requires rewrites to improve the EXISTING
text (never template copy) and to only reference real ids. The deterministic
mock planner mirrors this: text-rewrite intents transform the current body
(`professionalizeText`) and honor a "make it shorter" follow-up.

Purpose strings on `AiCall` rows: exactly `plan` | `build` | `chat` | `extend`.
Provider: `mock` or the configured model name.