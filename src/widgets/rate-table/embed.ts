// rate-table widget — controlled market/exchange-rate table (roadmap V5,
// Component Registry rollout). Named by the manager as a required reusable
// component: a currency/crypto site's rates are DASHBOARD-managed data
// (zero-token edits), the AI only prefills rows from the brief.
// Fully static: a <table> with theme variables, no JS at all. Change text
// starting with "+" renders bullish-green, "-" bearish-red — deterministic
// string inspection, never interpolated raw.

import { escapeHtml, strProp } from "@/widgets/html";
import type { WidgetDef, WidgetRenderCtx } from "@/widgets/types";

type Row = { symbol: string; price: string; change?: string; note?: string };
type Props = { title?: string; rates: Row[] };

function validate(raw: unknown): Props {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rawRows = Array.isArray(r.rates) ? r.rates.slice(0, 30) : [];
  const rates: Row[] = rawRows
    .map((row) => {
      const o = (row ?? {}) as Record<string, unknown>;
      return {
        symbol: strProp(o.symbol, 40),
        price: strProp(o.price, 40),
        change: strProp(o.change, 20),
        note: strProp(o.note, 120),
      };
    })
    .filter((row) => row.symbol && row.price)
    .map((row) => ({ symbol: row.symbol as string, price: row.price as string, change: row.change, note: row.note }));
  return { title: strProp(r.title, 120), rates };
}

function changeClass(change: string | undefined): string {
  if (!change) return "";
  if (change.startsWith("+")) return " sfw-up";
  if (change.startsWith("-")) return " sfw-down";
  return "";
}

function render(props: Props, _ctx: WidgetRenderCtx): string {
  const rows = props.rates;
  if (rows.length === 0) return "";
  const title = props.title ? `<div class="sfw-rates-title">${escapeHtml(props.title)}</div>` : "";
  const body = rows
    .map(
      (row) => `<tr class="sfw-rate${changeClass(row.change)}">
  <td class="sfw-rate-symbol">${escapeHtml(row.symbol)}${row.note ? `<span class="sfw-rate-note">${escapeHtml(row.note)}</span>` : ""}</td>
  <td class="sfw-rate-price">${escapeHtml(row.price)}</td>
  ${row.change ? `<td class="sfw-rate-change">${escapeHtml(row.change)}</td>` : ""}
</tr>`
    )
    .join("\n");
  return `${title}
<div class="sfw-rates">
<table class="sfw-rates-table">
${body}
</table>
</div>
<style>
.sfw-rates{max-width:760px;margin-inline:auto}
.sfw-rates-title{font-weight:700;margin-bottom:.6em;color:var(--sf-text,#0f172a)}
.sfw-rates-table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.sfw-rate{border-bottom:1px solid color-mix(in srgb,var(--sf-text,#e2e8f0) 14%,transparent)}
.sfw-rate:last-child{border-bottom:0}
.sfw-rate td{padding:.65em .8em;color:var(--sf-text,#0f172a)}
.sfw-rate-symbol{font-weight:600}
.sfw-rate-note{display:block;font-weight:400;font-size:.78em;color:var(--sf-muted,#64748b)}
.sfw-rate-price{text-align:end;white-space:nowrap}
.sfw-rate-change{text-align:end;white-space:nowrap;color:var(--sf-muted,#64748b);font-size:.9em}
.sfw-rate.sfw-up .sfw-rate-change{color:#16a34a}
.sfw-rate.sfw-down .sfw-rate-change{color:#dc2626}
</style>`;
}

export const rateTableWidget: WidgetDef = {
  name: "rate-table",
  label: { en: "Rates table", fa: "جدول نرخ‌ها" },
  planHint: {
    en: "A market/exchange-rate table — rows are site data, editable in the dashboard at any time without AI.",
    fa: "جدول نرخ بازار/ارز — سطرها داده سایت هستند و هر زمان در داشبورد و بدون هوش مصنوعی قابل ویرایش‌اند.",
  },
  validateProps: validate as unknown as WidgetDef["validateProps"],
  render: (props, ctx) => render(validate(props) as Props, ctx),
};
