// stats-strip widget — controlled numbers highlight row (roadmap V5,
// Component Registry rollout). Second rollout widget: proves the V4 panel
// engine generalizes beyond the v1 library with ZERO new dashboard code.
// Native flex strip — no JS. Values are dashboard-managed site data; the
// TRUTH RULE keeps the AI from inventing numbers (prefills only from the
// outline, the dashboard has the final word).

import { escapeHtml, strProp } from "@/widgets/html";
import type { WidgetDef, WidgetRenderCtx } from "@/widgets/types";

type Item = { value: string; label: string };
type Props = { stats: Item[] };

function validate(raw: unknown): Props {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rawItems = Array.isArray(r.stats) ? r.stats.slice(0, 8) : [];
  const stats: Item[] = rawItems
    .map((it) => {
      const o = (it ?? {}) as Record<string, unknown>;
      return { value: strProp(o.value, 40), label: strProp(o.label, 120) };
    })
    .filter((it) => it.value && it.label)
    .map((it) => ({ value: it.value as string, label: it.label as string }));
  return { stats };
}

function render(props: Props, _ctx: WidgetRenderCtx): string {
  const items = props.stats;
  if (items.length === 0) return "";
  const blocks = items
    .map(
      (it, i) => `<div class="sfw-stat" data-sf-stat="${i}">
  <div class="sfw-stat-value">${escapeHtml(it.value)}</div>
  <div class="sfw-stat-label">${escapeHtml(it.label)}</div>
</div>`
    )
    .join("\n");
  return `<div class="sfw-stats">
${blocks}
</div>
<style>
.sfw-stats{display:flex;flex-wrap:wrap;gap:1px;border-radius:var(--sf-radius,10px);overflow:hidden;background:color-mix(in srgb,var(--sf-text,#e2e8f0) 14%,transparent);max-width:760px;margin-inline:auto}
.sfw-stat{flex:1 1 120px;padding:1.1em 1em;text-align:center;background:color-mix(in srgb,var(--sf-surface,#ffffff) 92%,transparent)}
.sfw-stat-value{font-size:1.45rem;font-weight:800;color:var(--sf-primary,#6366f1);font-variant-numeric:tabular-nums}
.sfw-stat-label{margin-top:.15em;font-size:.85em;color:var(--sf-muted,#64748b)}
</style>`;
}

export const statsStripWidget: WidgetDef = {
  name: "stats-strip",
  label: { en: "Stats strip", fa: "نوار آمار" },
  planHint: {
    en: "A row of number highlights — values are site data, editable in the dashboard at any time without AI.",
    fa: "ردیف اعداد برجسته — مقادیر داده سایت هستند و هر زمان در داشبورد و بدون هوش مصنوعی قابل ویرایش‌اند.",
  },
  validateProps: validate as unknown as WidgetDef["validateProps"],
  render: (props, ctx) => render(validate(props) as Props, ctx),
};
