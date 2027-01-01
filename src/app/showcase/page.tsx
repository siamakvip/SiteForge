import { getT } from "@/i18n";
import { requireLocalePrefix, publicPageMetadata } from "@/i18n/public-page";
import { db } from "@/lib/db";
import { PubShell } from "@/components/pub-shell";
import {
  getShowcaseCovers,
  getAllShowcaseDetails,
  getShowcaseDetailSlugs,
  localizeShowcaseDetail,
  localizedTags,
} from "@/lib/showcase-content";
import { ShowcaseGrid, type ShowcaseCardMeta, type ShowcaseItem } from "./showcase-grid";

/** Locale-prefixed public page (0.19.0): /en/showcase, /fa/showcase. The bare
 *  /showcase is a legacy URL → permanent redirect to the default locale. */
export default async function ShowcasePage() {
  await requireLocalePrefix("showcase");
  const { t, locale } = await getT();
  // 0.19.1: internal wizard industry templates (kind:"template" WITHOUT an
  // intro JSON — tpl-*) are not public demos: no pages, no screenshots, no
  // demo URL. They rendered as imageless "Coming soon" cards in mixed
  // languages. The grid shows Factory demos (template + JSON) and community
  // samples (kind:"sample") only; the wizard keeps all kind:"template" rows.
  const detailSlugs = Array.from(getShowcaseDetailSlugs());
  const [rows, covers] = await Promise.all([
    db.showcase.findMany({
      where: { OR: [{ kind: { not: "template" } }, { slug: { in: detailSlugs } }] },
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

export async function generateMetadata(): Promise<ReturnType<typeof publicPageMetadata>> {
  const { t, locale } = await getT();
  return publicPageMetadata({
    locale,
    path: "showcase",
    title: t("seo.showcase.title"),
    description: t("show.sub"),
  });
}
