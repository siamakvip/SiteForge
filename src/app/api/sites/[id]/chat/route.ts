import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { bad, errorResponse, ok } from "@/lib/api";
import { createRevisionPlan } from "@/modules/builder/site-service";
import { db } from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { message?: string } | null;
    const message = body?.message?.trim();
    if (!message || message.length < 2) return bad("message is required.");

    const plan = await createRevisionPlan(id, guard.user, message.slice(0, 1000));

    const messages = await db.message.findMany({
      where: { siteId: id },
      orderBy: { createdAt: "asc" },
      select: { id: true, role: true, content: true, createdAt: true },
    });

    return ok({
      plan: { id: plan.id, summary: plan.summary, status: plan.status, ops: safeOps(plan.diffJson) },
      messages,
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
