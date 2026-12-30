// Invoice Management (spec §5): documents with frozen party snapshots,
// immutable after finalize, numbering by policy, printable HTML (PDF via the
// browser print dialog — honest v1; server-side PDF is a roadmap item).
//
// Corrections to FINALIZED invoices go through refunds / credit notes
// (Phase 3) — direct edits are refused by assertTransition (DRAFT is the only
// editable status) and by the API layer.

import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { formatMoney, toDecimalString } from "./currency";
import { finErr } from "./errors";
import { assertTransition, applyInvoicePayment } from "./state";
import { takeNumber } from "./numbering";
import { recordFinEvent, FIN_EVENT_TYPES } from "./events";

type Tx = Prisma.TransactionClient;

// ---- seller/buyer snapshots --------------------------------------------------

export async function sellerSnapshot(): Promise<Record<string, unknown>> {
  const setting = await db.setting.findUnique({ where: { id: "system" } });
  return {
    name: setting?.financeSellerName?.trim() || "SiteForge",
    address: setting?.financeSellerAddress?.trim() || null,
    taxId: setting?.financeSellerTaxId?.trim() || null,
    country: setting?.financeSellerCountry?.trim() || null,
  };
}

export async function invoiceDueDays(): Promise<number> {
  const setting = await db.setting.findUnique({ where: { id: "system" }, select: { financeInvoiceDueDays: true } });
  const days = setting?.financeInvoiceDueDays ?? 14;
  return Math.min(Math.max(days, 0), 365);
}

// ---- creation + finalize ------------------------------------------------------

/**
 * Create (or return) the DRAFT invoice for an order, with one line per order
 * item. Idempotent per order: an order gets ONE invoice in Phase 1.
 */
export async function ensureInvoiceForOrder(tx: Tx, orderId: string): Promise<string> {
  const existing = await tx.invoice.findFirst({ where: { orderId }, select: { id: true } });
  if (existing) return existing.id;

  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) throw finErr.notFound("ORDER");

  const invoiceNumber = await takeNumber("invoice", tx as unknown as { $queryRaw: Prisma.TransactionClient["$queryRaw"] });
  const invoice = await tx.invoice.create({
    data: {
      invoiceNumber,
      userId: order.userId,
      orderId: order.id,
      status: "DRAFT",
      currency: order.currency,
      subtotalMinor: order.subtotalMinor,
      discountMinor: order.discountMinor,
      taxMinor: order.taxMinor,
      totalMinor: order.totalMinor,
      remainingMinor: order.totalMinor,
      lines: {
        create: order.items.map((item) => ({
          description: item.name,
          sku: item.sku,
          quantity: item.quantity,
          unitAmountMinor: item.unitAmountMinor,
          discountMinor: item.discountMinor,
          taxMinor: item.taxMinor,
          totalMinor: item.totalMinor,
          servicePeriodStart: null,
          servicePeriodEnd: null,
        })),
      },
    },
    select: { id: true },
  });
  return invoice.id;
}

/**
 * Finalize a DRAFT invoice: freezes party snapshots + line data, sets OPEN +
 * due date. After this call the document is immutable (assertTransition
 * refuses edits; API layer offers only refunds/credit notes later).
 */
export async function finalizeInvoice(tx: Tx, invoiceId: string): Promise<void> {
  const invoice = await tx.invoice.findUnique({ where: { id: invoiceId }, include: { order: true } });
  if (!invoice) throw finErr.notFound("INVOICE");
  assertTransition("invoice", invoice.status, "OPEN");

  const seller = await sellerSnapshot();
  const buyer = (invoice.order?.billingSnapshotJson as Record<string, unknown> | null) ??
    (await tx.billingProfile.findUnique({ where: { userId: invoice.userId } })) ??
    {};
  const dueAt = new Date(Date.now() + (await invoiceDueDays()) * 24 * 3600 * 1000);

  await tx.invoice.update({
    where: { id: invoiceId },
    data: {
      status: "OPEN",
      issuedAt: new Date(),
      dueAt,
      finalizedAt: new Date(),
      sellerJson: seller as never,
      buyerJson: buyer as never,
    },
  });
  await recordFinEvent({
    type: FIN_EVENT_TYPES.INVOICE_FINALIZED,
    userId: invoice.userId,
    orderId: invoice.orderId ?? undefined,
    invoiceId,
    detail: { invoiceNumber: invoice.invoiceNumber, totalMinor: invoice.totalMinor.toString() },
  });
}

// ---- payment application -------------------------------------------------------

/**
 * Apply a confirmed payment to an invoice (settlement path). Idempotent via
 * the caller (settlement is idempotent); refuses overpayment by policy.
 */
export async function applyInvoicePaymentTx(
  tx: Tx,
  input: { invoiceId: string; amountMinor: bigint; paymentTxnId: string }
): Promise<void> {
  const invoice = await tx.invoice.findUnique({ where: { id: input.invoiceId } });
  if (!invoice) throw finErr.notFound("INVOICE");
  if (["PAID", "VOID", "UNCOLLECTIBLE"].includes(invoice.status)) {
    // Nothing to apply — settlement already recorded; keep idempotent peace.
    return;
  }
  if (invoice.status === "DRAFT") {
    await finalizeInvoice(tx, input.invoiceId);
  }
  const applied = applyInvoicePayment(invoice.totalMinor, invoice.paidMinor, input.amountMinor);
  const from = (await tx.invoice.findUnique({ where: { id: input.invoiceId }, select: { status: true } }))?.status ?? "DRAFT";
  assertTransition("invoice", from === "DRAFT" ? "OPEN" : from, applied.status);
  await tx.invoice.update({
    where: { id: input.invoiceId },
    data: {
      paidMinor: applied.paidMinor,
      remainingMinor: applied.remainingMinor,
      status: applied.status,
      paidAt: applied.status === "PAID" ? new Date() : null,
    },
  });
  await recordFinEvent({
    type: FIN_EVENT_TYPES.INVOICE_PAYMENT_APPLIED,
    invoiceId: input.invoiceId,
    txId: input.paymentTxnId,
    detail: { amountMinor: input.amountMinor.toString(), status: applied.status },
  });
}

// ---- reads + rendering -----------------------------------------------------------

export async function getInvoiceForViewer(invoiceId: string, viewer: { id: string; role: string }) {
  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId },
    include: { order: { select: { orderNumber: true, userId: true, id: true } }, lines: { orderBy: { id: "asc" } } },
  });
  if (!invoice) throw finErr.notFound("INVOICE");
  if (viewer.role !== "ADMIN" && invoice.userId !== viewer.id) throw finErr.forbidden();
  return invoice;
}

export async function listInvoicesForUser(userId: string, take = 100) {
  return db.invoice.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
    include: { order: { select: { orderNumber: true } } },
  });
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function partyBlock(p: Record<string, unknown> | null, title: string): string {
  if (!p) return "";
  const name = esc(String(p.fullName ?? p.name ?? "—"));
  const email = p.billingEmail ? esc(String(p.billingEmail)) : "";
  const address = [p.addressLine1, p.addressLine2, p.city, p.state, p.postalCode, p.country]
    .filter((x) => typeof x === "string" && (x as string).length > 0)
    .map((x) => esc(String(x)))
    .join(", ");
  const taxId = p.taxId ? `<div>${esc(String(p.taxId))}</div>` : "";
  return `<div class="party"><h3>${esc(title)}</h3><div><strong>${name}</strong></div>${email ? `<div>${email}</div>` : ""}${address ? `<div>${address}</div>` : ""}${taxId}</div>`;
}

/**
 * Printable HTML invoice (self-contained, print CSS). The document renders
 * FROZEN data (snapshots + line rows) — nothing is re-fetched from catalog.
 */
export function renderInvoiceHtml(invoice: {
  invoiceNumber: string;
  status: string;
  currency: string;
  issuedAt: Date | null;
  dueAt: Date | null;
  sellerJson: unknown;
  buyerJson: unknown;
  subtotalMinor: bigint;
  discountMinor: bigint;
  taxMinor: bigint;
  totalMinor: bigint;
  paidMinor: bigint;
  remainingMinor: bigint;
  lines: Array<{ description: string; sku: string | null; quantity: number; unitAmountMinor: bigint; taxMinor: bigint; totalMinor: bigint }>;
}): string {
  const cur = invoice.currency;
  const seller = (invoice.sellerJson ?? null) as Record<string, unknown> | null;
  const buyer = (invoice.buyerJson ?? null) as Record<string, unknown> | null;
  const fmt = (v: bigint) => esc(formatMoney(v, cur));
  const rows = invoice.lines
    .map(
      (l) => `<tr>
      <td>${esc(l.description)}${l.sku ? ` <span class="sku">(${esc(l.sku)})</span>` : ""}</td>
      <td class="num">${l.quantity}</td>
      <td class="num">${fmt(l.unitAmountMinor)}</td>
      <td class="num">${fmt(l.taxMinor)}</td>
      <td class="num">${fmt(l.totalMinor)}</td>
    </tr>`
    )
    .join("");
  const issued = invoice.issuedAt ? invoice.issuedAt.toISOString().slice(0, 10) : "—";
  const due = invoice.dueAt ? invoice.dueAt.toISOString().slice(0, 10) : "—";
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${esc(invoice.invoiceNumber)}</title>
<style>
  body{font-family:ui-sans-serif,system-ui,sans-serif;color:#0f172a;margin:40px;max-width:800px}
  h1{font-size:22px;margin:0}
  .meta{display:flex;justify-content:space-between;margin-bottom:24px}
  .party h3{font-size:12px;text-transform:uppercase;color:#64748b;margin:0 0 4px}
  .party{margin-bottom:16px;font-size:14px}
  table{width:100%;border-collapse:collapse;font-size:14px;margin-top:16px}
  th{text-align:start;border-bottom:2px solid #0f172a;padding:8px 4px}
  td{border-bottom:1px solid #e2e8f0;padding:8px 4px;vertical-align:top}
  .num{text-align:end;font-variant-numeric:tabular-nums}
  .totals{margin-top:16px;margin-inline-start:auto;width:260px;font-size:14px}
  .totals div{display:flex;justify-content:space-between;padding:4px 0}
  .grand{border-top:2px solid #0f172a;font-weight:700;font-size:16px}
  .sku{color:#64748b;font-size:12px}
  .badge{display:inline-block;border:1px solid #cbd5e1;border-radius:6px;padding:2px 8px;font-size:12px;margin-top:8px}
  @media print{body{margin:12mm}}
</style></head><body>
<div class="meta">
  <div><h1>${esc(invoice.invoiceNumber)}</h1><span class="badge">${esc(invoice.status)}</span></div>
  <div style="text-align:end">Issued: ${issued}<br/>Due: ${due}</div>
</div>
${partyBlock(seller, "Seller")}
${partyBlock(buyer, "Buyer")}
<table>
  <thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Unit</th><th class="num">Tax</th><th class="num">Amount</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
<div class="totals">
  <div><span>Subtotal</span><span>${fmt(invoice.subtotalMinor)}</span></div>
  ${invoice.discountMinor > 0n ? `<div><span>Discount</span><span>−${fmt(invoice.discountMinor)}</span></div>` : ""}
  <div><span>Tax</span><span>${fmt(invoice.taxMinor)}</span></div>
  <div class="grand"><span>Total</span><span>${fmt(invoice.totalMinor)}</span></div>
  <div><span>Paid</span><span>${fmt(invoice.paidMinor)}</span></div>
  <div><span>Remaining</span><span>${fmt(invoice.remainingMinor)}</span></div>
</div>
<p style="margin-top:32px;color:#64748b;font-size:12px">All amounts in ${esc(cur)}. Minor-unit ledger amounts: ${esc(toDecimalString(invoice.totalMinor, cur))} ${esc(cur)}.</p>
</body></html>`;
}
