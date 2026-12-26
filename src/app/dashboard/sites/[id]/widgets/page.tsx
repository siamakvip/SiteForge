// Site widgets dashboard (roadmap V4 — Schema Dashboard).
// Zero-token instance management: the panel form is generated from the
// declarative widget schemas; mutations go through
// /api/sites/[id]/widgets and are recorded as MANUAL ledger versions.

import { notFound } from "next/navigation";
import Link from "next/link";
import { History, Layers, Rocket } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin, parseSpec } from "@/modules/builder/site-service";
import { sanitizeBlueprint } from "@/modules/ai-gateway/blueprint";
import { listSiteWidgets } from "@/modules/widgets/service";
import { WidgetsManager } from "@/components/widgets-manager";
import { db } from "@/lib/db";

export default async function WidgetsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();
  const spec = await parseSpec(site);
  if (!spec || site.status !== "READY") notFound();

  // Spec version lock (Phase 2): a PENDING ChangePlan freezes widget edits
  // (same rule as content-manager saves and media retries).
  const pendingPlans = await db.changePlan.count({ where: { siteId: site.id, status: "PENDING" } });
  const payload = await listSiteWidgets(site.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
            <Layers className="h-6 w-6 text-indigo-300" />
            {t("wg.title")} — {site.name}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">{t("wg.subtitle")}</p>
        </div>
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
          className="inline-flex h-10 items-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          {t("sites.preview")}
        </Link>
      </div>
      <WidgetsManager
        siteId={site.id}
        locale={locale}
        pages={payload.pages}
        instances={payload.instances as WidgetsManagerPropsInstances}
        catalog={payload.catalog}
        locked={pendingPlans > 0}
      />
    </div>
  );
}

// The service returns blueprint refs verbatim — the UI shape matches 1:1.
type WidgetsManagerPropsInstances = Parameters<typeof WidgetsManager>[0]["instances"];
