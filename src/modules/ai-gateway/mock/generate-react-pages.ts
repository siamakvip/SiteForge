// Deterministic REACT-engine page generator (mock path + per-page fallback).
//
// ENGINE-PIVOT P5: without a real API the mock must produce the SAME artifact
// shape as a real model — here complete, compiling TSX page modules that the
// platform esbuild-bundles and server-renders. The mock showcases the reason
// the react engine exists (an interactive, stateful page: a filterable menu)
// while satisfying the VERIFY gate (semantic HTML, labelled controls, no
// external requests, meaningful SSR output).
//
// Widget slots are placed exactly like the static mock: EMPTY placeholder
// containers — the platform injects the real widget at serve time.

import type { SiteBlueprint } from "@/modules/ai-gateway/blueprint";
import type { SiteSpec } from "@/modules/ai-gateway/spec";
import { localeDir } from "@/i18n/locales";
import { WIDGET_REGISTRY } from "@/widgets/registry";

/** JSON.stringify produces a valid TS/JSX string literal — safe quoting. */
const q = (v: unknown): string => JSON.stringify(String(v ?? ""));

type Item = { id: number; name: string; cat: string; desc: string };

function itemsFor(locale: string): Item[] {
  if (locale === "fa") {
    return [
      { id: 1, name: "سوپ پسته", cat: "پیش‌غذا", desc: "سوپ کرمی پسته با نان تازه" },
      { id: 2, name: "سالاد انار", cat: "پیش‌غذا", desc: "سالاد فصل با رب انار خانگی" },
      { id: 3, name: "قورمه‌سبزی", cat: "غذای اصلی", desc: "خورشت سنتی با برنج ایرانی" },
      { id: 4, name: "کباب بختیاری", cat: "غذای اصلی", desc: "دوراهی ویژه شروع‌کننده" },
      { id: 5, name: "شیرینی زعفرانی", cat: "دسر", desc: "دسر زعفرانی با پسته" },
      { id: 6, name: "چای ماسالا", cat: "دسر", desc: "نوشیدنی گرم فصل" },
    ];
  }
  return [
    { id: 1, name: "Pistachio soup", cat: "Starters", desc: "Creamy pistachio soup with warm bread" },
    { id: 2, name: "Pomegranate salad", cat: "Starters", desc: "Seasonal greens with house molasses" },
    { id: 3, name: "Herb stew", cat: "Mains", desc: "Traditional stew with saffron rice" },
    { id: 4, name: "House grill", cat: "Mains", desc: "Chef's mixed grill platter" },
    { id: 5, name: "Saffron parfait", cat: "Desserts", desc: "Saffron custard with pistachio" },
    { id: 6, name: "Masala chai", cat: "Desserts", desc: "Warm spiced tea of the season" },
  ];
}

const CATS: Record<string, string[]> = {
  fa: ["همه", "پیش‌غذا", "غذای اصلی", "دسر"],
  en: ["all", "Starters", "Mains", "Desserts"],
};

/**
 * One TSX page module. Home carries the interactive filter demo; other pages
 * get a clean content page with the same design contract.
 */
export function mockReactPage(bp: SiteBlueprint, spec: SiteSpec, slug: string): string {
  const locale = bp.locale;
  const rtl = localeDir(locale) === "rtl";
  const brand = String(spec.brand?.name ?? "Site");
  const page = bp.pages.find((p) => p.path === slug);
  const title = page?.title ?? slug;
  const slots = bp.widgets.filter((w) => w.pagePath === slug);

  const slotJsx = slots
    .map((w) => {
      const label = WIDGET_REGISTRY[w.widget]?.label[locale] ?? w.widget;
      return `      <section className="sf-section" key=${q(w.id)}>
        <div className="sf-container">
          <h2>{${q(label)}}</h2>
          <div data-sf-widget=${q(w.widget)} data-sf-widget-id=${q(w.id)} />
        </div>
      </section>`;
    })
    .join("\n");

  const homeJsx = slug === (bp.pages[0]?.path ?? "home");
  const cats = CATS[locale] ?? CATS.en;
  const items = itemsFor(locale);

  const filtersBlock = homeJsx
    ? `      <section className="sf-section">
        <div className="sf-container">
          <h2>{${q(rtl ? "منوی فصلی — با فیلتر زنده" : "Seasonal menu — live filter")}}</h2>
          <div className="rf-filters" role="group" aria-label={${q(rtl ? "فیلتر منو" : "Filter the menu")}}>
            {CATS.map((c) => (
              <button
                key={c}
                type="button"
                className={"sf-btn rf-chip" + (cat === c ? " rf-chip-active" : "")}
                data-testid={"rf-chip-" + c}
                onClick={() => setCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <ul className="rf-list" data-testid="rf-list">
            {visible.map((it) => (
              <li key={it.id} className="sf-card rf-item" data-testid={"rf-item-" + it.id}>
                <h3>{it.name}</h3>
                <p>{it.desc}</p>
              </li>
            ))}
          </ul>
          {visible.length === 0 ? <p>{${q(rtl ? "موردی در این دسته نیست." : "Nothing in this category.")}}</p> : null}
        </div>
      </section>`
    : `      <section className="sf-section">
        <div className="sf-container">
          <h2>{page.title}</h2>
          <p>{${q(
            rtl
              ? "این بخش به‌صورت زنده از موتور react رندر می‌شود — محتوای واقعی با داده‌های پلن."
              : "This section renders live from the react engine — real content from the plan data."
          )}}</p>
          <ul className="rf-list">
            {ITEMS.slice(0, 3).map((it) => (
              <li key={it.id} className="sf-card rf-item">
                <h3>{it.name}</h3>
                <p>{it.desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>`;

  return `import { useState } from "react";

type Item = { id: number; name: string; cat: string; desc: string };

const ITEMS: Item[] = ${JSON.stringify(items, null, 2)};
const CATS: string[] = ${JSON.stringify(cats)};

export default function Page() {
  const page = { title: ${q(title)} };
  const [cat, setCat] = useState(${q(cats[0])});
  const visible = ITEMS.filter((it) => cat === ${q(cats[0])} || it.cat === cat);
  return (
    <div className="rf-page">
      <section className="sf-hero">
        <div className="sf-container">
          <h1>{${q(brand)}}</h1>
          <p>{${q(spec.brand?.tagline ?? title)}}</p>
        </div>
      </section>
      <main>
${filtersBlock}
${slotJsx}
      </main>
      <footer className="sf-footer">
        <div className="sf-container">
          <div>© {new Date().getFullYear()} {${q(brand)}}</div>
        </div>
      </footer>
    </div>
  );
}

export const css = [
  // dvh, not vh — the DESIGN FLOOR (F6): 100vh jumps on mobile URL-bar collapse.
  ".rf-page{min-height:100dvh;display:flex;flex-direction:column}",
  ".rf-filters{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}",
  ".rf-chip-active{outline:2px solid var(--sf-primary);outline-offset:2px}",
  ".rf-list{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:12px}",
  ".rf-item h3{margin:0 0 6px}",
  ".rf-item p{margin:0;color:var(--sf-muted)}"
].join("\\n");
`;
}

export type MockReactBundle = { css: string; pageTsx: Record<string, string> };

/** Full deterministic react "agent output": one TSX module per blueprint page. */
export function generateReactPagesMock(bp: SiteBlueprint, spec: SiteSpec | null): MockReactBundle {
  const pageTsx: Record<string, string> = {};
  for (const pg of bp.pages) {
    pageTsx[pg.path] = mockReactPage(bp, spec as SiteSpec, pg.path);
  }
  // The mock's page-level css IS the shared stylesheet supplement; shared
  // design CSS still comes from the DESIGN phase (token css) like statics.
  return { css: "", pageTsx };
}
