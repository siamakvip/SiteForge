// Preview access rules + shared render for /preview/[ownerId]/[slug](/[page]).
// Server-side only (uses redirects and the DB).

import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getLocale } from "@/i18n";
import { parseSpec } from "@/modules/builder/site-service";
import { sanitizeSpec, type SiteSpec, type SiteSpecPage } from "@/modules/ai-gateway/spec";
import { sanitizeBlueprint, resolveShell } from "@/modules/ai-gateway/blueprint";
import { sanitizeBundle, bundleHomeSlug } from "@/modules/bundle/contract";
import { BundleSiteView } from "@/modules/bundle/view";
import { SiteRenderer } from "./renderer";
import { RetryBuildButton } from "@/components/retry-build-button";
import { bridgeScriptHtml, bridgeConfigFor } from "@/modules/editor/bridge";
import { en as dictEn } from "@/i18n/en";
import { fa as dictFa } from "@/i18n/fa";
import { AlertTriangle, PenLine } from "lucide-react";

export type PreviewSiteLoad = {
  site: NonNullable<Awaited<ReturnType<typeof db.site.findUnique>>>;
  isOwner: boolean;
  published: boolean;
};

/**
 * Shared loader for the preview routes AND their generateMetadata — one DB
 * round-trip per layer, identical access rules in both.
 */
export async function loadPreviewSite(ownerId: string, slug: string): Promise<PreviewSiteLoad | null> {
  const siteSlug = decodeParam(slug);
  const site = await db.site.findUnique({
    where: { ownerId_slug: { ownerId, slug: siteSlug } },
  });
  if (!site) return null;
  // Management essentials: a soft-deleted site has no preview at all — not
  // even for its owner (restore via /admin/sites). Metadata 404s with it.
  if (site.status === "DELETED") return null;
  const session = await getSession();
  // "Owner" here means "editor member": owner, platform admin, or an accepted
  // site collaborator (EDITOR/MANAGER) — collaborators need the same preview
  // chrome (edit entry + editor bridge) as the owner.
  const isOwner = await isEditorMember(session, site.id, site.ownerId);
  const hasKey = false; // key checks happen in PreviewView (search params)
  void hasKey;
  const allowed = isOwner || site.published;
  if (!allowed) return null;
  return { site, isOwner, published: site.published };
}

/** Build per-page Metadata from the spec (Phase 1, S1: independent SEO). */
export async function buildPreviewMetadata(
  ownerId: string,
  slug: string,
  pageParam: string
): Promise<{ title: string; description: string; openGraph: { title: string; description: string; type: string }; robots: { index: boolean; follow: boolean } } | null> {
  const loaded = await loadPreviewSite(ownerId, slug);
  if (!loaded) return null;
  const requested = decodeParam(pageParam);

  // ENGINE-PIVOT P2: bundle-built sites take their SEO from the blueprint.
  const bundle = sanitizeBundle(loaded.site.bundleJson);
  if (bundle) {
    const bp = sanitizeBlueprint(loaded.site.blueprintJson);
    const pageSlug =
      requested === "home" && !bundle.pages.includes("home") ? bundleHomeSlug(bundle) : requested;
    const page = bp?.pages.find((p) => p.path === pageSlug);
    if (!page) return null;
    const title = page.seo?.title ?? page.title;
    const description = page.seo?.description ?? "";
    return {
      title,
      description,
      openGraph: { title: page.seo?.ogTitle ?? title, description: page.seo?.ogDescription ?? description, type: "website" },
      robots: loaded.published ? { index: true, follow: true } : { index: false, follow: false },
    };
  }

  const spec: SiteSpec | null = sanitizeSpec(loaded.site.specJson);
  if (!spec) return null;
  // The bare home route may fall back to the first page; an explicit unknown
  // slug has no page and therefore no metadata (route 404s anyway).
  const page: SiteSpecPage | undefined =
    requested === "home" && !spec.pages.some((p) => p.slug === "home")
      ? spec.pages[0]
      : spec.pages.find((p) => p.slug === requested);
  if (!page) return null;

  const title = page.seo?.title ?? (page.slug === "home" ? `${spec.brand.name} — ${spec.brand.tagline}` : `${page.title} | ${spec.brand.name}`);
  const description = page.seo?.description ?? spec.brand.tagline;
  const ogTitle = page.seo?.ogTitle ?? title;
  const ogDescription = page.seo?.ogDescription ?? description;
  return {
    title,
    description,
    openGraph: { title: ogTitle, description: ogDescription, type: "website" },
    robots: loaded.published
      ? { index: true, follow: true }
      : { index: false, follow: false },
  };
}

// Next.js App Router delivers dynamic route params percent-encoded, so a
// Persian slug arrives as "%DA%A7..." — decode before every DB/spec match.
// Idempotent for ASCII; malformed escapes fall back to the raw value.
function decodeParam(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

/** Owner/admin/accepted-collaborator check for the preview editor chrome. */
async function isEditorMember(session: { sub?: string; role?: string } | null, siteId: string, ownerId: string): Promise<boolean> {
  if (!session?.sub) return false;
  if (session.sub === ownerId || session.role === "ADMIN") return true;
  const row = await db.siteCollaborator.findFirst({
    where: { siteId, userId: session.sub, status: "ACCEPTED" },
    select: { id: true },
  });
  return row !== null;
}

/** Owner-only floating entry into the preview Visual Editor (roadmap V8). */
function EditInEditorButton({ ownerId, slug, pageSlug, label, accent }: { ownerId: string; slug: string; pageSlug: string; label: string; accent: string }) {
  return (
    <a
      href={`/editor/${ownerId}/${slug}?page=${encodeURIComponent(pageSlug)}`}
      className="fixed bottom-5 start-5 z-[80] inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-white shadow-2xl"
      style={{ background: accent }}
    >
      <PenLine className="h-4 w-4" />
      {label}
    </a>
  );
}

export async function PreviewView({
  ownerId,
  slug,
  pageSlug,
  previewKey,
  sfedit,
}: {
  ownerId: string;
  slug: string;
  pageSlug: string;
  previewKey?: string;
  /** Roadmap V8: ?sfedit=1 arms the editor bridge (owner sessions only). */
  sfedit?: boolean;
}) {
  const siteSlug = decodeParam(slug);
  const session = await getSession();
  const site = await db.site.findUnique({
    where: { ownerId_slug: { ownerId, slug: siteSlug } },
  });
  if (!site) notFound();
  // Management essentials: a soft-deleted site 404s for everyone — owners and
  // admins included — so no /preview surface leaks deleted content.
  if (site.status === "DELETED") notFound();

  const isOwner = await isEditorMember(session, site.id, site.ownerId);

  if (site.status === "BUILDING") {
    if (isOwner) redirect(`/dashboard/sites/${site.id}/building`);
    notFound();
  }
  if (site.status === "DRAFT") {
    if (isOwner) redirect("/dashboard/sites");
    notFound();
  }
  if (site.status === "PLANNING") {
    if (isOwner && site.specJson) redirect(`/dashboard/sites/${site.id}/plan`);
    if (isOwner) redirect("/dashboard/new");
    notFound();
  }

  const hasKey = typeof previewKey === "string" && previewKey.length > 0 && previewKey === site.previewToken;
  const allowed = isOwner || site.published || hasKey;
  if (!allowed) notFound();

  // Hrefs keep the encoded param values (valid URLs); page matching uses the
  // decoded page slug so Persian pages resolve inside the spec.
  const basePath = `/preview/${ownerId}/${slug}`;
  const activePageSlug = decodeParam(pageSlug);

  if (site.status === "FAILED") {
    const spec = await parseSpec(site);
    return (
      <div className="grid min-h-screen place-items-center px-4" style={{ background: "#0A0A12" }}>
        <div className="glass w-full max-w-md rounded-2xl p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-red-500/25 bg-red-500/10 text-red-300">
            <AlertTriangle className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-xl font-bold text-white">
            {spec?.locale === "fa" ? "ساخت سایت ناموفق بود" : "Build failed"}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
            {spec?.locale === "fa"
              ? "خطایی هنگام ساخت سایت رخ داد. می‌توانید دوباره تلاش کنید."
              : "Something went wrong while building this site. You can retry the build."}
          </p>
          {isOwner ? (
            <div className="mt-6 flex justify-center">
              <RetryBuildButton siteId={site.id} label={spec?.locale === "fa" ? "تلاش دوباره" : "Retry build"} />
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // AI-chrome note (workspace redesign): the floating preview ChatPanel was
  // REMOVED — it duplicated the Visual Editor's integrated AI chat and its
  // pending-plan gate blocked editor saves. ALL AI interaction now lives in
  // the editor rail (/editor/...): context-aware chat, task queue and the
  // extend-site flow. The preview keeps only the "Edit in preview" entry.
  const uiLocale = await getLocale();

  // Mock transparency (Phase 0, problem 5): when this site's content came from
  // the deterministic sample generator, the owner sees an honest banner. The
  // ledger row always exists for mock-generated sites (provider = "mock").
  // PROVENANCE, not history: the banner tracks the LATEST generation ledger
  // row for the site. A historical mock row must NOT brand a site forever —
  // once a later plan/build/chat ran on the real model, the current content
  // is real AI output and the banner clears (e.g. admin configured the API
  // key after an earlier mock build, then rebuilt).
  const mockGenerated = isOwner
    ? (await db.aiCall.findFirst({
        where: { siteId: site.id },
        orderBy: { createdAt: "desc" },
        select: { provider: true },
      }))?.provider === "mock"
    : false;

  // ENGINE-PIVOT P2: a committed static bundle is the PRIMARY artifact — the
  // agent-written HTML is extracted and served inside the platform shell
  // (chat chrome for the owner keeps working unchanged).
  const bundle = sanitizeBundle(site.bundleJson);
  if (bundle) {
    const pageExistsInBundle =
      bundle.pages.includes(activePageSlug) ||
      (pageSlug === "home" && !bundle.pages.includes("home"));
    if (!pageExistsInBundle) notFound();
    const bp = sanitizeBlueprint(site.blueprintJson);
    const bundleSlug =
      activePageSlug === "home" && !bundle.pages.includes("home")
        ? bundleHomeSlug(bundle)
        : activePageSlug;
    const accent = bp?.tokens.palette.primary ?? "#6366F1";
    // Shared Shell (roadmap V1): static-engine bundles get the platform shell
    // injected at serve time (react pages render their own chrome).
    const shellCtx =
      bp && bundle.engine === "static"
        ? { shell: resolveShell(bp, sanitizeSpec(site.specJson)), locale: bp.locale, currentSlug: bundleSlug }
        : undefined;
    // Roadmap V8: the editor iframe arms the selection bridge for OWNER
    // sessions only — public surfaces never serve the script.
    const armBridge = sfedit === true && isOwner;
    const t = (key: keyof typeof dictEn) => (uiLocale === "fa" ? dictFa[key] : dictEn[key]) as string;
    return (
      <>
        {mockGenerated ? (
          <div className="sticky top-0 z-40 border-b border-amber-400/25 bg-amber-500/[0.08] px-4 py-2 text-center text-xs font-medium text-amber-200 backdrop-blur">
            {uiLocale === "fa"
              ? "این محتوا با مولد نمونه‌ی داخلی ساخته شده است، نه هوش مصنوعی واقعی."
              : "This content was produced by the built-in sample generator, not a real AI model."}
          </div>
        ) : null}
        <BundleSiteView
          bundle={bundle}
          requestedPage={bundleSlug}
          basePath={basePath}
          widgets={bp ? { refs: bp.widgets, locale: bp.locale, preview: true } : undefined}
          shell={shellCtx}
        />
        {armBridge ? (
          <script dangerouslySetInnerHTML={{ __html: bridgeScriptHtml(bridgeConfigFor(activePageSlug, uiLocale, {
            markerPlaceholder: t("ve.markerPlaceholder"),
            markerSave: t("common.save"),
            markerCancel: t("common.cancel"),
            selected: t("ve.selectedElement"),
          })) }} />
        ) : null}
        {isOwner && !armBridge ? <EditInEditorButton ownerId={ownerId} slug={slug} pageSlug={activePageSlug} label={t("ve.editInEditor")} accent={accent} /> : null}
      </>
    );
  }

  const spec = await parseSpec(site);
  if (!spec) notFound();

  // Phase 1 (S1): a slug that matches NO page is a hard 404 — the previous
  // `?? spec.pages[0]` fallback silently rendered the first page for any
  // garbage slug (bad for SEO and confusing for the user). Only the bare
  // home route is allowed to fall back to the first page.
  const pageExists =
    spec.pages.some((p) => p.slug === activePageSlug) ||
    (pageSlug === "home" && !spec.pages.some((p) => p.slug === "home"));
  if (!pageExists) notFound();

  return (
    <>
      {mockGenerated ? (
        <div className="sticky top-0 z-40 border-b border-amber-400/25 bg-amber-500/[0.08] px-4 py-2 text-center text-xs font-medium text-amber-200 backdrop-blur">
          {uiLocale === "fa"
            ? "این محتوا با مولد نمونه‌ی داخلی ساخته شده است، نه هوش مصنوعی واقعی."
            : "This content was produced by the built-in sample generator, not a real AI model."}
        </div>
      ) : null}
      <SiteRenderer spec={spec} activeSlug={activePageSlug} basePath={basePath} />
      {isOwner ? <EditInEditorButton ownerId={ownerId} slug={slug} pageSlug={activePageSlug} label={uiLocale === "fa" ? dictFa["ve.editInEditor"] as string : dictEn["ve.editInEditor"] as string} accent={spec.brand.colors.primary} /> : null}
    </>
  );
}
