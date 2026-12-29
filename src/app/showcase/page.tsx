import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { PubShell } from "@/components/pub-shell";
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
    <PubShell>
      <div className="page-head">
        <span className="kicker">
          <i></i>
          <span>{t("show.kicker")}</span>
        </span>
        <h1>{t("show.h2")}</h1>
        <p>{t("show.sub")}</p>
      </div>
      <ShowcaseGrid items={items} locale={locale} />
    </PubShell>
  );
}
