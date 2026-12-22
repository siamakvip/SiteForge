import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/footer";
import { ShowcaseGrid, type ShowcaseItem } from "./showcase-grid";

export default async function ShowcasePage() {
  const { t, locale } = await getT();
  const rows = await db.showcase.findMany({
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
  });

  const items: ShowcaseItem[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    coverGradient: r.coverGradient,
    tags: r.tags,
    featured: r.featured,
  }));

  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {t("show.title")}
          </h1>
          <p className="mt-4 text-base text-slate-400">{t("show.sub")}</p>
        </div>
        <div className="mt-12">
          <ShowcaseGrid items={items} locale={locale} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
