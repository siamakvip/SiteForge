import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { createExtensionPlan } from "@/modules/builder/site-service";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { description?: string } | null;
    const description = body?.description?.trim();
    if (!description || description.length < 3) return bad("description is required.");

    const plan = await createExtensionPlan(id, guard.user, description.slice(0, 1000));

    return ok({
      plan: { id: plan.id, summary: plan.summary, status: plan.status, ops: safeOps(plan.diffJson) },
    });
  } catch (e) {
    return errorResponse(e);
  }
}

function safeOps(diffJson: unknown): { type: string; params: Record<string, unknown> }[] {
  // diffJson is jsonb ({ summary, ops }); legacy string rows are tolerated.
  let ops: unknown = diffJson;
  if (typeof diffJson === "string") {
    try {
      ops = JSON.parse(diffJson);
    } catch {
      return [];
    }
  }
  const list = (ops as { ops?: unknown } | null)?.ops;
  if (!Array.isArray(list)) return [];
  return list.filter(
    (o): o is { type: string; params: Record<string, unknown> } =>
      !!o && typeof o === "object" && typeof (o as { type?: unknown }).type === "string"
  );
}
