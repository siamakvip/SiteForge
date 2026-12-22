import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";
import { BuildingProgress } from "@/components/building-progress";

export default async function BuildingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <BuildingProgress siteId={site.id} locale={locale} previewPath={`/preview/${site.ownerId}/${site.slug}`} />
    </div>
  );
}
