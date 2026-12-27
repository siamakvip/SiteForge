// Admin support-knowledge management — list + manual creation (learning loop).
// Mounted at /api/admin/support-knowledge; the UI lives at /admin/knowledge.

import { requireApiAdmin } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { adminListKnowledge, learnFromResolution } from "@/modules/support/knowledge";

const STATUSES = ["DRAFT", "APPROVED", "ARCHIVED"] as const;
type Status = (typeof STATUSES)[number];

export async function GET(req: Request) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const raw = searchParams.get("status");
    const status = raw && (STATUSES as readonly string[]).includes(raw) ? (raw as Status) : undefined;
    const data = await adminListKnowledge(status);
    return ok(data);
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: Request) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    const body = (await req.json().catch(() => null)) as
      | { question?: string; answer?: string }
      | null;
    if (!body?.question?.trim() || !body?.answer?.trim()) throw new Error("INVALID_INPUT");
    // Manual entries are admin-authored in the same breath → approved by
    // definition (the trust gate is the admin typing it here).
    const result = await learnFromResolution({
      question: body.question,
      answer: body.answer,
      source: "MANUAL",
      statusHint: "APPROVED",
    });
    return ok(result);
  } catch (e) {
    return errorResponse(e);
  }
}
