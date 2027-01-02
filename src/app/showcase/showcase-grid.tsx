"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { makeT } from "@/i18n/client";
import { localeUrl } from "@/i18n/url";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type ShowcaseItem = {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverGradient: string;
  tags: string;
  featured: boolean;
};

/** Locale-resolved card copy for showcase sites that have an intro JSON
 * (Showcase Factory rows). Community rows keep their DB title/description. */
export type ShowcaseCardMeta = {
  title: string;
  description: string;
  /** Localized tag list for the chips and the tag filter. */
  tags: string[];
  /** Native site language (kept for the chip title). */
  lang: "fa" | "en";
  /** 0.20.0: every language the demo is BUILT in — bilingual demos list both. */
  langs: Array<"fa" | "en">;
};

/** Light-area showcase grid (approved brand language: white cards on cream).
 * Cards with a Showcase Factory detail page (slug in `covers`) link to
 * /showcase/[slug] and show the real browser screenshot as cover. */
export function ShowcaseGrid({
  items,
  locale,
  covers,
  meta,
}: {
  items: ShowcaseItem[];
  locale: string;
  covers: Map<string, string>;
  meta: Map<string, ShowcaseCardMeta>;
}) {
  const t = makeT(locale);
  const [tag, setTag] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const it of items) {
      const m = meta.get(it.slug);
      if (m) {
        m.tags.forEach((v) => v && set.add(v));
      } else {
        it.tags.split(",").forEach((x) => {
          const v = x.trim();
          if (v) set.add(v);
        });
      }
    }
    return Array.from(set).sort();
  }, [items, meta]);

  const tagsOf = (it: ShowcaseItem): string[] => {
    const m = meta.get(it.slug);
    if (m) return m.tags.filter(Boolean);
    return it.tags
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  };

  const filtered = tag ? items.filter((it) => tagsOf(it).includes(tag)) : items;

  if (items.length === 0) {
    return <p className="py-16 text-center text-sm text-muted">{t("show.empty")}</p>;
  }

  const chip = (active: boolean) =>
    cn(
      "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
      active
        ? "border-accent bg-accent/20 text-link"
        : "border-rule bg-paper text-muted hover:text-ink"
    );

  return (
    <div>
      {/* Tag filter chips */}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setTag(null)} className={chip(tag === null)}>
          {t("show.all")}
        </button>
        {allTags.map((x) => (
          <button
            key={x}
            type="button"
            onClick={() => setTag(tag === x ? null : x)}
            className={chip(tag === x)}
          >
            {x}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((it) => {
          const cover = covers.get(it.slug);
          const m = meta.get(it.slug);
          const title = m?.title ?? it.title;
          const description = m?.description ?? it.description;
          const detailHref = localeUrl(locale, `showcase/${it.slug}`);
          const card = (
            <>
              {cover ? (
                <div className="relative h-44 overflow-hidden border-b border-rule bg-soft" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cover}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-300 ease-out hover:scale-[1.03] motion-reduce:transition-none motion-reduce:hover:scale-100"
                  />
                </div>
              ) : (
                <div
                  className="relative h-44"
                  style={{ background: it.coverGradient }}
                  aria-hidden="true"
                >
                  {it.featured ? (
                    <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold text-charcoal">
                      <Sparkles className="h-3 w-3" />
                      {t("show.soon")}
                    </span>
                  ) : null}
                </div>
              )}
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-ink">{title}</h3>
                  {m ? (
                    <span
                      className="mt-0.5 shrink-0 rounded-full border border-rule bg-soft px-2 py-0.5 text-[10px] font-medium text-muted"
                      title={
                        m.langs.length > 1
                          ? t("show.detail.langBoth")
                          : m.lang === "en"
                            ? t("show.detail.langEn")
                            : t("show.detail.langFa")
                      }
                    >
                      {m.langs.length > 1 ? "FA + EN" : m.lang.toUpperCase()}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm text-muted">{description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {tagsOf(it).map((x) => (
                    <span key={x} className="rounded-full border border-rule bg-soft px-2 py-0.5 text-[11px] text-muted">
                      {x}
                    </span>
                  ))}
                </div>
                {cover ? (
                  <span className="mt-4 flex h-10 w-full items-center justify-center rounded-full border border-ink/30 bg-paper text-sm font-medium text-ink transition-colors group-hover:border-ink">
                    {t("show.viewDetail")}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled
                    title={t("show.soon")}
                    className="mt-4 flex h-10 w-full cursor-not-allowed items-center justify-center rounded-full border border-rule bg-soft text-sm font-medium text-muted"
                  >
                    {t("show.startPoint")} · {t("show.soon")}
                  </button>
                )}
              </div>
            </>
          );
          return cover ? (
            <Link key={it.id} href={detailHref} className="card-hover group overflow-hidden rounded-2xl border border-rule bg-paper">
              {card}
            </Link>
          ) : (
            <article key={it.id} className="card-hover overflow-hidden rounded-2xl border border-rule bg-paper">
              {card}
            </article>
          );
        })}
      </div>
      {filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">{t("show.empty")}</p>
      ) : null}
    </div>
  );
}
