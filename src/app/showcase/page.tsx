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
import { localeUrl } from "@/i18n/url";
import Link from "next/link";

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

  // Locale-resolved card copy for Showcase Factory rows (their DB row is
  // single-language; the intro JSONs are bilingual).
  const details = getAllShowcaseDetails();
  const detailBySlug = new Map(details.map((d) => [d.id, d]));
  const meta = new Map<string, ShowcaseCardMeta>();
  for (const base of details) {
    const row = rows.find((r) => r.slug === base.id);
    const d = localizeShowcaseDetail(base, locale);
    meta.set(base.id, {
      title: d.brand,
      description: d.story,
      tags: localizedTags(base, locale, row?.tags ?? ""),
      lang: base.lang,
    });
  }

  // 0.19.3: the grid is per-language. Every demo is BUILT in one language
  // (the demo site itself, not the intro copy, which stays bilingual); a
  // fa demo on /en/showcase would look broken to an English visitor and vice
  // versa. A row shows on the locale it was built for: intro-JSON lang for
  // Factory demos, DB locale for community rows, unknown → shown everywhere.
  const langOfRow = (slug: string, rowLocale: string): "fa" | "en" | null =>
    detailBySlug.get(slug)?.lang ?? (rowLocale === "fa" || rowLocale === "en" ? rowLocale : null);
  const visible = rows.filter((r) => {
    const l = langOfRow(r.slug, r.locale);
    return l === null || l === locale;
  });
  const hidden = rows.length - visible.length;

  const items: ShowcaseItem[] = visible.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    description: r.description,
    coverGradient: r.coverGradient,
    tags: r.tags,
    featured: r.featured,
  }));

  const other = locale === "fa" ? "en" : "fa";
  return (
    <PubShell>
      <div className="page-head">
        <span className="kicker">
          <i></i>
          <span>{t("show.kicker")}</span>
        </span>
        <h1>{t("show.h2")}</h1>
        <p>{t("show.sub")}</p>
        {hidden > 0 ? (
          <p className="mt-2 text-sm text-muted">
            {t("show.langNote")}{" "}
            <Link href={localeUrl(other, "showcase")} className="font-medium text-link hover:underline">
              {t("show.langNoteLink")}
            </Link>
          </p>
        ) : null}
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
