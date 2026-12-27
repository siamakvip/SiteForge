"use client";

import { useMemo, useState } from "react";
import { makeT } from "@/i18n/client";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type ShowcaseItem = {
  id: string;
  title: string;
  description: string;
  coverGradient: string;
  tags: string;
  featured: boolean;
};

export function ShowcaseGrid({
  items,
  locale,
}: {
  items: ShowcaseItem[];
  locale: string;
}) {
  const t = makeT(locale);
  const [tag, setTag] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const it of items) {
      it.tags.split(",").forEach((x) => {
        const v = x.trim();
        if (v) set.add(v);
      });
    }
    return Array.from(set).sort();
  }, [items]);

  const filtered = tag
    ? items.filter((it) => it.tags.split(",").map((x) => x.trim()).includes(tag))
    : items;

  if (items.length === 0) {
    return <p className="py-16 text-center text-sm text-slate-400">{t("show.empty")}</p>;
  }

  return (
    <div>
      {/* Tag filter chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTag(null)}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
            tag === null
              ? "border-accent/50 bg-accent/15 text-indigo-200"
              : "border-line bg-white/[0.03] text-slate-400 hover:text-white"
          )}
        >
          {t("show.all")}
        </button>
        {allTags.map((x) => (
          <button
            key={x}
            type="button"
            onClick={() => setTag(tag === x ? null : x)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              tag === x
                ? "border-accent/50 bg-accent/15 text-indigo-200"
                : "border-line bg-white/[0.03] text-slate-400 hover:text-white"
            )}
          >
            {x}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((it) => (
          <article key={it.id} className="card-hover rounded-2xl border border-line bg-surface/60 p-3">
            <div
              className="relative h-44 rounded-xl"
              style={{ background: it.coverGradient }}
              aria-hidden="true"
            >
              {it.featured ? (
                <span className="btn-grad absolute top-3 end-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white">
                  <Sparkles className="h-3 w-3" />
                  {t("show.soon")}
                </span>
              ) : null}
            </div>
            <div className="p-3">
              <h3 className="text-base font-semibold text-white">{it.title}</h3>
              <p className="mt-1.5 line-clamp-2 text-sm text-slate-400">{it.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {it.tags.split(",").map((x) =>
                  x.trim() ? (
                    <span key={x} className="rounded-full border border-line bg-white/5 px-2 py-0.5 text-[11px] text-slate-400">
                      {x.trim()}
                    </span>
                  ) : null
                )}
              </div>
              <button
                type="button"
                disabled
                title={t("show.soon")}
                className="mt-4 flex h-10 w-full cursor-not-allowed items-center justify-center rounded-xl border border-line bg-white/[0.03] text-sm font-medium text-slate-500"
              >
                {t("show.startPoint")} · {t("show.soon")}
              </button>
            </div>
          </article>
        ))}
      </div>
      {filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">{t("show.empty")}</p>
      ) : null}
    </div>
  );
}
