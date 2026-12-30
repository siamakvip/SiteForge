import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { listCatalog, upsertProduct } from "@/modules/finance/catalog";
import { moneyFromJson } from "@/modules/finance/currency";

/**
 * GET /api/admin/finance/catalog — full catalog (inactive included).
 * PUT /api/admin/finance/catalog — upsert product + prices. Price amount
 * changes never rewrite old rows: the old price is deactivated, a new row is
 * created, and existing orders keep their snapshots.
 */
export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    return ok({ products: await listCatalog() });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PUT(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.sku !== "string" || typeof body.name !== "string" || typeof body.category !== "string") {
    return bad("sku, name, category required", 400, "FIN_CATALOG_INVALID");
  }
  const prices = Array.isArray(body.prices)
    ? (body.prices as Array<Record<string, unknown>>).map((p) => ({
        currency: typeof p.currency === "string" ? p.currency : "USD",
        unitAmountMinor: moneyFromJson(p.unitAmountMinor, "unitAmountMinor"),
        interval: p.interval === "month" || p.interval === "year" ? (p.interval as "month" | "year") : null,
      }))
    : undefined;
  try {
    const product = await upsertProduct(
      {
        sku: body.sku,
        name: body.name,
        description: typeof body.description === "string" ? body.description : undefined,
        category: body.category,
        saleType: body.saleType === "RECURRING" ? "RECURRING" : body.saleType === "USAGE" ? "USAGE" : "ONE_TIME",
        active: typeof body.active === "boolean" ? body.active : undefined,
        renewability: typeof body.renewability === "boolean" ? body.renewability : undefined,
        refundPolicy: typeof body.refundPolicy === "string" ? body.refundPolicy : undefined,
        cancelPolicy: typeof body.cancelPolicy === "string" ? body.cancelPolicy : undefined,
        provisioningHandler: typeof body.provisioningHandler === "string" ? body.provisioningHandler : undefined,
        provisioningRef: typeof body.provisioningRef === "string" ? body.provisioningRef : undefined,
        prices,
      },
      guard.user.id
    );
    return ok({ sku: product?.sku ?? body.sku });
  } catch (e) {
    return errorResponse(e);
  }
}
