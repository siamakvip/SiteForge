import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin, parseSpec } from "@/modules/builder/site-service";
import { db } from "@/lib/db";
import { sanitizeBlueprint } from "@/modules/ai-gateway/blueprint";
import { sanitizeBundle } from "@/modules/bundle/contract";
import { listSiteSections } from "@/modules/sections/service";
import { VisualEditor } from "@/components/visual-editor";
import Link from "next/link";
import { Frame, History, Images, Layers, MousePointerClick, Rocket } from "lucide-react";

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();
  const spec = await parseSpec(site);
  if (!spec || site.status !== "READY") notFound();

  // Spec version lock (Phase 2): a PENDING ChangePlan freezes editor saves —
  // same lock as content-manager / widgets.
  const pendingPlans = await db.changePlan.count({ where: { siteId: site.id, status: "PENDING" } });

  // Live-ness depends on the engine: bundle sites serve built HTML (the
  // editor offers "Apply to live site" = REVISION rebuild); spec-rendered
  // sites go live on save.
  const bp = sanitizeBlueprint(site.blueprintJson);
  const hasBundle = sanitizeBundle(site.bundleJson) !== null;
  const engine = bp?.engine ?? "static";

  const payload = await listSiteSections(site.id);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
            <MousePointerClick className="h-6 w-6 text-indigo-300" />
            {t("sec.titleStructured")} — {site.name}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">{t("sec.subtitle")}</p>
        </div>
        <Link
          href={`/editor/${site.ownerId}/${site.slug}`}
          className="btn-grad inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white"
        >
          <MousePointerClick className="h-4 w-4" />
          {t("ve.editInEditor")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/content`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <Layers className="h-4 w-4" />
          {t("cm.title")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/widgets`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <Frame className="h-4 w-4" />
          {t("wg.title")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/archive`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <Images className="h-4 w-4" />
          {t("med.title")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/versions`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <History className="h-4 w-4" />
          {t("ver.title")}
        </Link>
        <Link
          href={`/dashboard/sites/${site.id}/publish`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white/[0.02] px-4 text-sm text-slate-200 hover:bg-white/[0.06]"
        >
          <Rocket className="h-4 w-4" />
          {t("sites.publish")}
        </Link>
        <Link
          href={`/preview/${site.ownerId}/${site.slug}`}
          className="btn-grad inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold text-white"
        >
          {t("sites.preview")}
        </Link>
      </div>

      <VisualEditor
        siteId={site.id}
        locale={locale}
        pages={payload.pages}
        catalog={payload.catalog}
        spec={spec}
        hasBundle={hasBundle}
        engine={engine}
        locked={pendingPlans > 0}
      />
    </div>
  );
}
