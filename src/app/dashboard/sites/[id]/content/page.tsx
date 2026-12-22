import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin, parseSpec } from "@/modules/builder/site-service";
import { ContentManager, type ContentTypeUI } from "@/components/content-manager";
import Link from "next/link";

export default async function ContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();
  const spec = await parseSpec(site);
  if (!spec || site.status !== "READY") notFound();

  const contentTypes: ContentTypeUI[] = (spec.contentTypes ?? []).map((ct) => ({
    name: ct.name,
    label: ct.label,
    fields: ct.fields,
    items: ct.items,
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("cm.title")} — {site.name}</h1>
          <p className="mt-1.5 text-sm text-slate-400">{t("cm.subtitle")}</p>
        </div>
        <Link
          href={`/preview/${site.ownerId}/${site.slug}`}
          className="btn-grad inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold text-white"
        >
          {t("sites.preview")}
        </Link>
      </div>
      <ContentManager siteId={site.id} locale={locale} contentTypes={contentTypes} />
    </div>
  );
}
