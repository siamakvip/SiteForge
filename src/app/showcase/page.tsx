import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { PubShell } from "@/components/pub-shell";
import {
  getShowcaseCovers,
  getAllShowcaseDetails,
  localizeShowcaseDetail,
  localizedTags,
} from "@/lib/showcase-content";
import { ShowcaseGrid, type ShowcaseCardMeta, type ShowcaseItem } from "./showcase-grid";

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

  // Locale-resolved card copy for Showcase Factory rows (their DB row is
  // single-language; the intro JSONs are bilingual).
  const meta = new Map<string, ShowcaseCardMeta>();
  for (const base of getAllShowcaseDetails()) {
    const row = rows.find((r) => r.slug === base.id);
    const d = localizeShowcaseDetail(base, locale);
    meta.set(base.id, {
      title: d.brand,
      description: d.story,
      tags: localizedTags(base, locale, row?.tags ?? ""),
      lang: base.lang,
    });
  }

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
      <ShowcaseGrid items={items} locale={locale} covers={covers} meta={meta} />
    </PubShell>
  );
}
