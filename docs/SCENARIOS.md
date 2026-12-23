# Acceptance scenarios — step-by-step (Phase 1)

Manual verification guides for S1 and S2, the two acceptance scenarios
completed in Phase 1. Each scenario lists the exact clicks, the expected
result, and what counts as a failure. Run against a dev server with the
embedded PostgreSQL up (`npm run db:up && npm run dev`) and a seeded database
(`DATABASE_URL=postgresql://siteforge@127.0.0.1:5433/siteforge npm run seed`).

Automation mirrors: `npm run smoke:phase1` (HTTP E2E) and `npm test`
(unit) cover the same assertions programmatically.

---

## S1 — a complete multi-page site ("all confirmed pages, all complete")

**Goal:** an intake with N pages (including a Persian custom page) produces
exactly N independent pages, each with its own route, own content, own SEO
meta, and a nav entry. No page silently falls back to the first page.

### Steps

1. Log in (demo@siteforge.dev / Demo1234!) → **New site**.
2. Wizard intake:
   - Name: `Scenario One Cafe`, business type: Cafe, theme: Dark.
   - Pages: tick **Home, About, Services, Gallery, Contact** AND type the
     custom page `تاریخچه ما` in the custom-pages field.
   - Submit → wait on /planning until the plan is ready (with a real model
     this phase stays RUNNING during generation — that is honest pacing).
3. On the plan review page verify: 6 pages listed (5 fixed + تاریخچه ما) and
   all of them appear in the nav preview. Approve → Build.
4. On the build progress page, open the "technical log": you should see real
   work entries (page/section counts, SEO coverage note) — no artificial
   phase padding.
5. Open the preview. Verify:
   - The nav shows ALL six pages, including «تاریخچه ما».
   - URL of each nav page is its own route
     (`/preview/{owner}/{site}/تاریخچه-ما` etc.).
   - The hero treatment, button style and section paddings follow one
     coherent design (this site's design identity).
6. Visit `/preview/{owner}/{site}/does-not-exist` → must be a 404, NOT the
   home page wearing a wrong URL.
7. View page source (Ctrl+U) per page:
   - `<title>` differs per page (`About | Scenario One Cafe` vs the home
     title) and matches the page.
   - `property="og:title"` / `og:description` present and page-specific.
   - On a fake slug: no metadata (page 404s).
8. Compare with a second site built from a DIFFERENT intake (different
   business type/theme): hero layout variant, button style and motion
   behavior must differ visibly between the two sites.

### Pass criteria

- Exactly 6 pages; all 6 in the nav; all 6 with independent routes.
- Independent per-page `<title>`/description/OG.
- Unknown slug → 404.
- The two sites differ in at least one visible design dimension.

### Fail signals

- A confirmed page missing from the nav or from the routes.
- A wrong slug rendering the home page with a 200.
- Identical heroes/buttons/padding rhythm on both sites.

---

## S2 — the content-aware edit chat ("propose → confirm → apply → see")

**Goal:** the chat sees the site's current text, rewrites THAT text (not
template copy), and the whole cycle works end to end without manual steps.

### Steps

1. Open one of your READY sites' preview (owner session shows the chat
   launcher bottom-corner).
2. Ask: **"make the about text more professional"** (or its Persian
   equivalent «متن درباره ما را حرفه‌ای‌تر کن»).
3. The proposed plan card appears with per-op entries. For the rewrite op,
   confirm the summary mentions the section it will touch.
4. **Apply changes.**
5. Verify immediately:
   - The toast confirms success (or, if some op was rejected, the notice
     lists each rejected op WITH its reason).
   - The preview refreshes on its own (router refresh) — no manual reload.
   - The About page text is a transformation of the PREVIOUS text (same
     meaning, polished wording, brand-tied closing line) — not a canned
     template paragraph.
6. Follow-up message: **"make it shorter"** → the new plan must compress the
   text the previous turn touched (this only works when the chat remembers
   the conversation).
7. Open **Dashboard → your site → Versions**: the apply is recorded as a
   `CHAT_APPLY` version; the "make it shorter" apply adds another. Restore an
   older version (S3 mechanics) and confirm the site reverts; restore back.
8. Negative test (already covered by unit tests, optional in UI): a plan
   whose rewrite targets a deleted section id shows that op as rejected with
   reason in the apply notice instead of silently editing the wrong section.

### Pass criteria

- Rewrite output derives from the site's current text.
- propose → confirm → apply → preview update works without manual reload.
- Rejected ops (if any) are listed with reasons.
- Version history shows CHAT_APPLY rows; rollback still works (S3 green).

### Fail signals

- The "rewritten" text equals a fixed template regardless of what the page
  said before.
- Preview not updating after apply.
- A failing op disappearing silently (success toast + nothing changed).

---

## S4 — the image pipeline ("content-matched, healthy from selection to render")

**Goal:** hero/gallery/content-list slots carry real image files that match
the page's own topic, with correct aspect ratios; failures degrade to
gradients without ever breaking the page; images persist across restarts;
user uploads land in the same pipeline.

Run with the dev DB up; the built-in (offline) image generator needs no API
key, so S4 is fully testable in mock mode.

### Steps

1. Build a new site (or rebuild an existing one) whose intake gives it a
   split hero and a gallery — e.g. the S1 cafe intake. Watch the build
   progress page: there is now a **"Generating images"** phase; the technical
   log shows `Image pipeline done: N slots — X generated, Y reused, …`.
2. Open the preview and check the images:
   - Hero split panel (home) shows an image (decorative, brand-colored,
     with the site's own keyword wordmark) — not a plain gradient.
   - Gallery tiles each show an image; in `mosaic`, the first tile is 4:3 and
     the rest are 1:1; in `rows`, all are 1:1 (inspect with devtools:
     `aspect-ratio` + `object-cover`, `loading="lazy"` on non-hero images).
   - If the site has a content-list with an image field: thumbnails are 4:3.
   - **Content-match check (human evaluation, documented):** open the gallery
     captions and look at the corresponding images — a caption like «قهوه» /
     "coffee" produces a food/café composition with that wordmark; a
     different topic produces a different composition. Two different pages
     must NOT share one generic image.
   - Hover/alt: right-click → inspect → the `img` has a meaningful
     content-derived `alt` (e.g. the caption or page title).
3. Persistence (acceptance criterion 3): `npm run db:stop && npm run db:up`
   (or restart `npm run dev`) → reload the preview → every image still loads
   (files on disk under `storage/media/<siteId>/`, immutable cache headers).
4. Fallback (acceptance criterion 2): in admin settings switch the image
   provider to `openai` with a model name but a BROKEN base URL, then rebuild
   the site → the build still completes; the log shows per-slot fallback
   (`openai-images failed for slot … falling back to local generator`). For a
   full failure test set `maxImagesPerBuild` to a very low budget → deferred
   slots render as gradients, the page has no broken images, and the content
   page's **Site images** chip shows the counts.
5. Retry: press **Retry failed** on the content page (or rebuild) → previously
   failed/deferred slots get real images when the service is healthy again.
6. Uploads (acceptance criterion 4): Dashboard → site → Content → edit an
   item with an image field → **Upload image**:
   - a PNG/JPEG < 8 MB is accepted, a thumbnail preview appears, save → the
     site renders YOUR image in that slot;
   - a non-image file (e.g. a .pdf renamed to .png is still rejected via
     magic-byte check — try a text file) → transparent error toast;
   - an 8 MB+ file → clear size error.
7. Spec version lock (activity 9): in the preview chat propose a change but
   DO NOT apply it (leave it PENDING) → go to Content → try to save an item:
   - the amber banner explains the save is locked; the Save button is
     disabled and the API returns `PENDING_PLAN_LOCK`;
   - Versions → Restore shows the specific "pending plan" message;
   - Apply (or discard) the plan in the chat → the lock lifts and the save
     goes through.
8. Regression: re-run S1 (pages/SEO intact) and S3 (rollback intact) — the
   image phase must not have altered either. Note the version history: the
   build is one version whose spec now contains `sf-media:` refs.

### Pass criteria

- Hero/gallery/content-list images match their page topic (documented human
  evaluation) and follow the per-slot aspect rules.
- With the image service broken/unbudgeted: render stays intact (gradients),
  failures are logged and visible in the status chip; retry replaces them.
- Images survive restarts and later visits (permanent, not expiring links).
- User upload renders correctly; junk/oversized uploads are rejected with a
  transparent message.
- S1 and S3 still pass.

### Fail signals

- One generic image shared across pages/topics.
- A broken image icon or a failed page render when the image service is down.
- Images disappearing after a server restart (expiring/relative temp links).
- A save succeeding silently while a plan is pending (lock bypassed).
