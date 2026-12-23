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
