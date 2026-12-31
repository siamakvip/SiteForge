import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { PubShell } from "@/components/pub-shell";
import { getShowcaseCovers } from "@/lib/showcase-content";
import { ShowcaseGrid, type ShowcaseItem } from "./showcase-grid";

export default async function ShowcasePage() {
  const { t, locale } = await getT();
  const [rows, covers] = await Promise.all([
    db.showcase.findMany({
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    }),
    Promise.resolve(getShowcaseCovers()),
  ]);

  const items: ShowcaseItem[] = rows.map((r) => ({
    id: r.id,
    slug: r.slug,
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
      <ShowcaseGrid items={items} locale={locale} covers={covers} />
    </PubShell>
  );
}
