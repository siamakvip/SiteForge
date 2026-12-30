import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { listCatalog } from "@/modules/finance/catalog";

/** GET /api/billing/v2/catalog — active sellable products (wire-safe money). */
export async function GET() {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  try {
    const products = await listCatalog({ activeOnly: true });
    return ok({ products });
  } catch (e) {
    return errorResponse(e);
  }
}
