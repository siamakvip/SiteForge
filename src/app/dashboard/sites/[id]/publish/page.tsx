// Phase 4 (roadmap, acceptance 1+3): the owner-facing publish hub.
// One page brings together everything "going live" means:
//   - publish / unpublish toggle (guard: READY site with a valid spec)
//   - the public URLs that publishing activates (path mode + platform
//     subdomain when PLATFORM_ROOT_HOST is configured)
//   - custom domains: add → TXT verification → verified → live
//   - link to the per-site visitor analytics

import { notFound } from "next/navigation";
import Link from "next/link";
import { BarChart3, Inbox } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin, parseSpec } from "@/modules/builder/site-service";
import { listDomains, txtRecordName, txtRecordValue } from "@/modules/publish/domains";
import { PublishActions, type PublicUrls } from "@/components/publish-actions";
import { DomainManager, type DomainRowUI } from "@/components/domain-manager";

export default async function PublishPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();

  const [spec, domains] = await Promise.all([
    parseSpec(site),
    listDomains(site.id, user).catch(() => []),
  ]);

  // Publish guard mirrors publish-service: READY + valid committed spec.
  const canPublish = site.status === "READY" && !!spec;

  const publicSlug = site.publicSlug;
  const platformRoot = (process.env.PLATFORM_ROOT_HOST ?? "").trim().toLowerCase();

  const urls: PublicUrls = {
    publicSlug,
    pathUrl: publicSlug ? `/s/${publicSlug}` : null,
    subdomainUrl: publicSlug && platformRoot ? `https://${publicSlug}.${platformRoot}` : null,
  };

  const domainRows: DomainRowUI[] = domains.map((d) => ({
    id: d.id,
    domain: d.domain,
    status: d.status,
    verifiedAt: d.verifiedAt ? d.verifiedAt.toISOString() : null,
    txtName: txtRecordName(d.domain),
    txtValue: txtRecordValue(d.verificationToken),
  }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("pub.title")}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("pub.subtitle")}</p>
      </div>

      <PublishActions
        siteId={site.id}
        locale={locale}
        siteName={site.name}
        siteStatus={site.status}
        initialPublished={site.published}
        canPublish={canPublish}
        urls={urls}
      />

      <DomainManager siteId={site.id} locale={locale} initialDomains={domainRows} />

      <div className="rounded-2xl border border-line bg-surface/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <BarChart3 className="h-4 w-4 text-indigo-300" />
              {t("pub.analytics.title")}
            </h2>
            <p className="mt-1 text-xs text-slate-400">{t("pub.analytics.desc")}</p>
          </div>
          <Link
            href={`/dashboard/sites/${site.id}/analytics`}
            className="inline-flex h-9 items-center rounded-xl border border-line bg-white/[0.02] px-4 text-xs font-medium text-slate-200 hover:bg-white/[0.06]"
          >
            {t("pub.analytics.open")}
          </Link>
        </div>
      </div>

      {/* P3: widget inbox — contact submissions + newsletter subscribers. */}
      <div className="rounded-2xl border border-line bg-surface/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Inbox className="h-4 w-4 text-indigo-300" />
              {t("ib.title")}
            </h2>
            <p className="mt-1 text-xs text-slate-400">{t("ib.subtitle")}</p>
          </div>
          <Link
            href={`/dashboard/sites/${site.id}/inbox`}
            className="inline-flex h-9 items-center rounded-xl border border-line bg-white/[0.02] px-4 text-xs font-medium text-slate-200 hover:bg-white/[0.06]"
          >
            {t("ib.tabMessages")}
          </Link>
        </div>
      </div>
    </div>
  );
}
