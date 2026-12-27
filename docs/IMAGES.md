# Image pipeline (Phase 2 — scenario S4)

Every page gets images that match **its own content**, healthy from selection
to render. This document is the architecture reference for the pipeline; the
manual test script lives in `docs/SCENARIOS.md` (S4).

---

## 1. Design in one screen

```
BUILD (runner.ts, new phase "images" between content and assemble)
   │
   ├─ scanImageSlots(spec)            src/modules/media/slots.ts
   │     hero(split) / gallery / content-list thumbs → ImageSlot[]
   │     each slot carries: aspect rule, content-derived prompt, alt,
   │     stable slotKey, contentHash (cache key)
   │
   ├─ cache check (MediaAsset by (siteId, slotKey))
   │     READY + same contentHash → reuse, zero cost
   │     else → generateSlotImage()
   │
   ├─ generateSlotImage()             src/modules/media/generate.ts
   │     imageProvider = "openai" and configured → POST {aiBaseUrl}/images/generations
   │       any failure → per-slot fallback ↓
   │     "local" (default) → deterministic content-derived SVG generator
   │
   ├─ validate (mime, min width 480, dimensions) → save via media store
   │     (storage/media/<siteId>/<uuid>.<ext>, permanent)
   │
   ├─ upsert MediaAsset row (READY/FAILED + error + retryCount + prompt)
   │
   └─ write sf-media:<id> refs into the exact spec spots → commitSpec
```

The renderer (`src/modules/runtime-engine/media.tsx`, `<SfImage>`) resolves
refs to `/api/media/<id>` and paints the brand gradient underneath every
image: a missing, failed or broken asset degrades invisibly to the gradient
the slot had before Phase 2. Rendering can never break because of images.

## 2. Where images are allowed (and where not)

| Slot | Aspect | Source of the prompt |
|---|---|---|
| hero `variant: "split"` panel | 16:9 (1280×720) | page title + seo + hero text, or `props.imageQuery` |
| gallery tile (rows) | 1:1 (800×800) | item caption + page context, or `item.imageQuery` |
| gallery feature tile (mosaic, first) | 4:3 (1200×900) | same |
| content-list thumb (contentType with image field) | 4:3 (640×480) | item title + page context, or `item.imageQuery` |

Everything else (features icons, testimonials, pricing, stats…) intentionally
keeps its icon/gradient design — image placement stays curated, not sprayed.

## 3. Content-aware selection

`scanImageSlots()` walks every page and section and builds the slot's prompt
from **that slot's own text**: keywords (Persian and Latin, stopword-filtered)
of the page title/SEO/section text/item caption. The planner may override the
derivation with a short `imageQuery` hint (PLAN_SYSTEM Phase 2 rule). The
local generator turns the prompt into a category archetype (food / health /
tech / agency / education / fitness / estate / shop / generic) + keyword
wordmark + brand-palette composition — deterministic, offline, zero cost.

**Honesty:** the built-in generator is a *decorative, content-derived SVG* —
it is not an AI photo model and is never presented as one (`provider:
"local-svg"` is recorded on every asset and visible in the admin settings).

## 4. Real provider (OpenAI-compatible images)

Admin settings → Image pipeline: provider `openai` + model name (e.g.
`gpt-image-1`, `dall-e-3`). The call is `POST {aiBaseUrl}/images/generations`
with `response_format: "b64_json"` (a `url` response is also handled). Size
mapping: 16:9→`1792x1024`, 4:3→`1536x1024`, 1:1→`1024x1024`. Any failure
(HTTP error, timeout 120s, non-JSON, empty payload) falls back **per slot**
to the local generator and is logged; the renderer gradient fallback sits on
top of that. Costs are bounded by `maxImagesPerBuild` (default 24, priority
hero > gallery > content-list; deferred slots stay gradients and are retried
on the next build).

## 5. Storage, serving, retention

- Files: `storage/media/<siteId>/<uuid>.<ext>` — server-generated names only
  (same policy as the Phase 0 upload store; user input never touches disk
  paths). 8 MB cap per asset.
- DB: `MediaAsset` rows (kind GENERATED/UPLOADED, status READY/FAILED, slot
  descriptor, contentHash, alt, prompt, provider, dimensions, retryCount).
- Serving: `GET /api/media/<id>` — public (site visitors need images), safe
  (unguessable cuid, only READY assets, validated path), `Cache-Control:
  public, max-age=31536000, immutable` (asset bytes never change under an id;
  replacement creates a new id).
- Retention: media lives exactly as long as its site — deleting a site
  removes the rows (cascade) and the files (`deleteSiteMedia`). Replaced
  assets (content changed → new hash) delete the orphan file immediately.

## 6. Failure policy (acceptance criterion 2)

| Failure | Behaviour |
|---|---|
| Image provider down / API error | per-slot fallback to local generator; if that is impossible → FAILED row + log entry, slot keeps gradient |
| Produced image too small / wrong mime | rejected (`MEDIA_TOO_SMALL` etc.), FAILED row, gradient |
| Individual slot write-back impossible (section deleted mid-build) | slot skipped, logged, build continues |
| Whole pipeline crash | caught in `runImagePipeline`; build continues with zero images |
| Retry | next build automatically retries FAILED/changed slots; the site page "Retry failed" button re-runs the pipeline on demand |

## 7. User uploads (acceptance criterion 4)

Content manager → any `image` field → "Upload image": validates image mime
(PNG/JPEG/WebP/GIF/SVG) **and magic bytes**, size ≤ 8 MB, stores as an
UPLOADED READY asset, writes the `sf-media:` ref into the field. Errors are
transparent and coded (`MEDIA_TYPE_NOT_ALLOWED`, `MEDIA_TOO_LARGE`,
`MEDIA_EMPTY`) and translated in the UI. Uploads never expire and render
exactly like generated images.

## 8. Spec version lock (content edits vs pending AI plans)

A PENDING ChangePlan was computed against the spec BEFORE any new edit; its
rewrite ops carry text derived from that older content. Applying it after a
content save or a version restore would silently overwrite the edit. So:

- content-manager save (`PUT /api/sites/[id]/content`) → **409
  `PENDING_PLAN_LOCK`** while any ChangePlan is PENDING,
- version restore → same lock, same code,
- image retry (`POST /api/sites/[id]/media?retry=1`) → same lock.

The UI explains the lock (amber banner on the content page, specific restore
message, disabled save buttons) and points the user to the chat where the
plan waits for Apply/Discard.
