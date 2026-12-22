import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { generatePlan, getSiteForOwnerOrAdmin, getStoredIntake } from "@/modules/builder/site-service";
import type { Intake } from "@/modules/ai-gateway/mock/generate-site-spec";
import { db } from "@/lib/db";

/** Regenerate plan ("Regenerate plan") — re-runs the plan call, consumes quota. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const site = await getSiteForOwnerOrAdmin(id, guard.user);
    if (!site) throw new Error("SITE_NOT_FOUND");
    if (site.status === "BUILDING") throw new Error("BUILD_IN_PROGRESS");

    const body = (await req.json().catch(() => null)) as { intake?: unknown } | null;
    let intake: Intake | null = null;
    if (body?.intake && typeof body.intake === "object") {
      intake = body.intake as Intake;
    } else {
      intake = await getStoredIntake(id, guard.user);
    }
    if (!intake) return errorResponse(new Error("INVALID_INTAKE"));

    const showcaseSlug = typeof intake.showcaseSlug === "string" ? intake.showcaseSlug : undefined;
    let showcaseSpec: unknown;
    if (showcaseSlug) {
      const row = await db.showcase.findUnique({ where: { slug: showcaseSlug } });
      try {
        showcaseSpec = row ? JSON.parse(row.specJson) : undefined;
      } catch {
        showcaseSpec = undefined;
      }
    }

    const spec = await generatePlan(id, guard.user, intake, showcaseSpec);
    return ok({ spec: { pages: spec.pages.length } });
  } catch (e) {
    return errorResponse(e);
  }
}
