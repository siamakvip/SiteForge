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

function safeOps(diffJson: string): { type: string; params: Record<string, unknown> }[] {
  try {
    const parsed = JSON.parse(diffJson);
    return Array.isArray(parsed.ops) ? parsed.ops : [];
  } catch {
    return [];
  }
}
