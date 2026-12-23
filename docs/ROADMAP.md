# SiteForge — Development Roadmap

Living document. Each "needs discussion" item must be clarified with the
product owner **before implementation starts**.

## Status: shipped (v0.x)

- Wizard (brief → plan → spec → content → build) with staged progress and
  build diagnostics (per-phase pipeline log, friendly error codes, retry).
- Runtime engine: ~15 section types, EN/FA + RTL, preview & publishing paths.
- SiteSpec JSON pipeline (no AI-generated code), AI gateway with adapters,
  monthly token quota, mock fallback when no AI is configured.
- Auth, roles, suspension, admin panel (users, sites, jobs, health, showcase).
- Account self-service (profile/password), admin self-protection.
- Build diagnostics + support tickets (report-to-admin with context snapshot,
  admin ticket queue with status workflow).
- In-app system updater (`/admin/system`) — see "Deployment strategy" below.
- Billing seam (mock provider), usage/token dashboard.
- AI status visibility (`/admin/health` card + `/admin/settings` strip): REAL /
  PARTIAL / MOCK badge, 24h provider breakdown, silent-fallback warning when a
  configured API is actually falling back to mock.
- Theme presets + font pairing: 6 curated presets (palette + light/dark mode +
  heading/body fonts: Inter, Space Grotesk, Playfair Display, Lora; FA always
  Vazirmatn), wired through wizard → intake → mock/AI generation → SiteSpec
  `brand.headingFont` → runtime heading font CSS var.
- Section variants: 2–3 layouts per section type (`SECTION_VARIANTS`), picked
  by the planner (mock = deterministic no-repeat mix; real AI = prompt-driven,
  sanitizer-validated) and rendered per section (`section.variant`).
- Motion library: `brand.motion` (subtle/standard/lively) asked in the wizard
  (default standard), rendered as CSS-only scroll-reveal + hover/idle effects
  with native scroll-driven animations; reduced-motion always disables.

## 1.5 Media pipeline — IN PROGRESS (AI-first pivot, Dec 2026)

Approved decisions (owner, Dec 2026):
- **Stock APIs retired.** Pexels paused new API key issuance; Openverse and
  Pixabay then proved unusable in practice (persistent "Rate limit exceeded"
  / "not allowed" responses) — the free-stock space is drying up across the
  board. Decision: abandon stock imagery entirely and go all-in on AI image
  generation. The Openverse/Pixabay adapters and the
  `/api/admin/media/{search,save}` routes were removed; existing STOCK rows
  in the Asset table stay valid and served as legacy.
- **AI image generation is the single acquisition path** for new imagery:
  `POST /api/admin/media/generate` → `generateAiAsset` → OpenAI-style
  `POST {aiBaseUrl}/images/generations` (model default `glm-image`).
  Endpoint + model configurable in `/admin/settings` → AI Gateway.
- **Asset cache is a hard requirement**: every generated image is kept in the
  `Asset` library with metadata (source, provider/model, license, tags,
  dimensions, mime, sha256 checksum, prompt + model) and reused before any
  new generation. Files are content-addressed under
  `uploads/media/<yyyy>/<mm>/<sha256>.<ext>` and served via `/api/media/<id>`
  (immutable cache headers). Z.ai links expire (~30 days), so generated files
  are always stored locally — never hot-linked.
- User image uploads: store shipped (`saveUploadAsset`, source=UPLOAD,
  sha256 dedupe); UI wiring next.

Build order: (1) ✅ `Asset` model + storage service + metadata, (2) ✅ AI
generation endpoint `/api/admin/media/generate` + settings (stock UI and
routes removed), (3) admin media library UI (prompt → generate → grid, on
`/api/admin/media/generate`), (4) wizard/generator image sourcing (AI + user
uploads, reuse before generating), (5) upload UI.

## 1. Deployment strategy (Plesk) — NOW

Decision: the standard path is **Plesk's own deployment pipeline**, not a
home-grown installer.

- `scripts/deploy.sh` (in repo) = npm ci → prisma db push → next build →
  `touch tmp/restart.txt`. Idempotent, auto-detects Plesk's Node.
- Preferred wiring: Plesk → Git extension → repository `siamakvip/SiteForge`
  → deploy actions: `git pull` handled by Plesk, then `bash scripts/deploy.sh`.
  (If Plesk's git task exits 243 on a given setup, run the two commands via
  SSH — same result.)
- In-app updater (`/admin/system`) **stays as a status/fallback tool**, not the
  primary path: keep the "current vs remote commit" check; treat "Update now"
  as the no-SSH fallback. Feasibility note: it does run the full build
  in-process (Passenger keeps serving the old `.next` until the build ends),
  but on shared hosting memory/timeouts make it the fallback, not the default.

## 2. Visual richness of generated sites — quality leap

Goal: generated sites should not look template-flat. Levers:

1. **Theme presets + font pairing in the wizard** — SHIPPED (see status above).
   Remaining: let users customize colors/fonts after picking a preset.
2. **Section variants** — SHIPPED (see status above).
3. **Imagery** — AI-generated (moved to "Media pipeline" §1.5 with the
   asset-cache requirement; stock APIs retired Dec 2026).
4. **SVG & iconography** — decorative SVG shapes (blobs, waves, grids),
   per-niche illustration packs, icon sets matched to the theme.
5. **Motion & effects library** — SHIPPED (see status above; CSS-only, three
   intensity levels, wizard-selectable).
6. **Release quality gate** — automated checks before a site is marked DONE:
   meta/OG tags, favicon, contrast/a11y basics, image alt texts, Lighthouse
   smoke score.

> Needs discussion before build: whether users can upload their own images
> and how that interacts with storage/quota — RESOLVED: uploads are in the
> media pipeline (§1.5). Image sourcing per server vs global: the owner
> configures one AI gateway (base URL + key + image model) in admin settings;
> generated assets are cached per server.
> Motion intensity levels and defaults: RESOLVED — three levels, asked in the
> wizard, default standard.

## 3. Inline page editor — edit-on-click

User opens their published/preview site, hits an "Edit" button, and edits
content in place.

- Candidate scope (to confirm): texts, buttons/links, images, show/hide and
  reorder sections, palette swap. Layout/structure stays inside SiteSpec —
  the editor writes SiteSpec **patches** → stored as a revision → re-render
  (no rebuild needed since rendering is runtime).
- Implementation shape: edit overlay in preview routes, click-to-select
  element (data-spec-path attributes), side drawer with the field editor,
  Save/Discard, revision history with undo.

> Needs discussion: exact edit scope for v1 (text+image only? or layout too?),
> which roles can edit, whether edits need approval workflow, mobile editing.

## 4. Ready-made form templates (NOT a form builder)

A curated library of ~10 pre-designed forms covering the most common SMB
use cases. Research reference: contact forms dominate the web (Contact Form 7
alone holds >50% of the form-builder market); the rest below follow standard
SMB demand.

Candidate starter set (final pick = discussion):

1. Contact us — name, email/phone, message (+subject preset)
2. Newsletter subscription — email only, consent checkbox
3. Request a quote / price inquiry — service, budget range, description
4. Booking / appointment request — date, time slot, service, contact info
5. Callback request — phone number + preferred time
6. Feedback / satisfaction survey — rating + optional comment
7. Job application — position, CV link/upload, cover note
8. Event / webinar registration — attendee info, session choice
9. Support request — order/issue reference, category, description
10. Order / service inquiry — item/service, quantity, delivery details

Shape: each template = fixed field schema (name, type, required, label EN/FA)
stored as a SiteSpec `form` section config; submissions land in the site's
inbox (see §5) and trigger a dashboard badge. Anti-spam: honeypot + rate
limit in v1; captcha optional later.

> Needs discussion: final template list & fields; email notification
> (which SMTP); file uploads and storage quota; per-form success messages.

## 5. Task kanban in the user dashboard

A deliberately simple 3-column board (per site): **Inbox → In progress →
Done**, plus archive.

- Cards auto-created in Inbox for every inbound request (form submission,
  later: other modules' events).
- Manual card creation; open card → status change, notes, move between
  columns; archive to empty Done.
- Built as a small `tasks` module (Task: siteId, title, body, status,
  sourceRef, notes[], archivedAt) so future modules can raise tasks too.
- Roadmap within the feature: assign card to a team member, then to an
  **AI agent** (e.g., auto-draft a reply) — the module seam is designed for
  this from day one but not built in v1.

> Needs discussion: one board per site or per user; notification behavior;
> who sees the board (owner only? staff later?).

## 6. Later / production hardening

- PostgreSQL migration (done on the live server, Dec 2026); introduce versioned
  `prisma migrate` instead of `db push` once the schema stabilizes.
- Redis/BullMQ worker for builds (queue interface is ready). Redis is
  installed on the server (Dec 2026) but not yet consumed by the app; wire it
  when builds move out of process. Configure before production: bind
  127.0.0.1, `requirepass`, `maxmemory` + `maxmemory-policy allkeys-lru`.
- Real payment provider behind the billing seam.
- Custom domains + Let's Encrypt, CDN for `public/`.
- Email sending module (forms notifications, password reset) — SMTP seam.
- AI prompt tuning driven by real ticket/build-failure data (root cause of
  `AI_OUTPUT_INVALID` events).
