// faq-accordion widget — controlled FAQ list (ENGINE-PIVOT §3 v1).
// Native <details>/<summary>: accessible, keyboard-operable and fully static
// (no JS at all). Content comes from the blueprint props, escaped on render.

import { escapeHtml, strProp } from "@/widgets/html";
import type { WidgetDef, WidgetRenderCtx } from "@/widgets/types";

type Item = { q: string; a: string };
type Props = { items: Item[] };

function validate(raw: unknown): Props {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rawItems = Array.isArray(r.items) ? r.items.slice(0, 20) : [];
  const items: Item[] = rawItems
    .map((it) => {
      const o = (it ?? {}) as Record<string, unknown>;
      return { q: strProp(o.q, 200) ?? "", a: strProp(o.a, 1000) ?? "" };
    })
    .filter((it) => it.q && it.a);
  return { items };
}

function render(props: Props, _ctx: WidgetRenderCtx): string {
  const items = props.items;
  if (items.length === 0) return "";
  const list = items
    .map(
      (it) => `<details class="sfw-faq-item">
  <summary>${escapeHtml(it.q)}</summary>
  <div class="sfw-faq-a">${escapeHtml(it.a)}</div>
</details>`
    )
    .join("\n");
  return `<div class="sfw-faq">
${list}
</div>
<style>
.sfw-faq{display:grid;gap:10px;max-width:760px;margin-inline:auto}
.sfw-faq-item{border:1px solid color-mix(in srgb,var(--sf-text,#e2e8f0) 18%,transparent);border-radius:var(--sf-radius,10px);background:color-mix(in srgb,var(--sf-surface,#ffffff) 85%,transparent);overflow:hidden}
.sfw-faq-item summary{cursor:pointer;padding:.9em 1.1em;font-weight:600;color:var(--sf-text,#0f172a);list-style:none;position:relative;padding-inline-end:2.2em}
.sfw-faq-item summary::-webkit-details-marker{display:none}
.sfw-faq-item summary::after{content:"+";position:absolute;inset-inline-end:1em;top:50%;transform:translateY(-50%);color:var(--sf-primary,#6366f1);font-weight:700}
.sfw-faq-item[open] summary::after{content:"\\2212"}
.sfw-faq-a{padding:0 1.1em 1em;color:var(--sf-muted,#64748b);line-height:1.7}
</style>`;
}

export const faqAccordionWidget: WidgetDef = {
  name: "faq-accordion",
  label: { en: "FAQ accordion", fa: "آکاردئون پرسش‌های متداول" },
  planHint: {
    en: "An expandable FAQ list — questions/answers come from the blueprint props.",
    fa: "فهرست پرسش و پاسخ بازشو — پرسش‌ها و پاسخ‌ها از props بلوپرینت می‌آیند.",
  },
  validateProps: validate as unknown as WidgetDef["validateProps"],
  render: (props, ctx) => render(validate(props) as Props, ctx),
};
