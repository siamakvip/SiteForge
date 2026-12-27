// Support tickets — user-facing creation endpoint.
// The build progress page's "Report a problem" button calls this with the
// failed job id; the failed job's error + build log are attached automatically
// so the admin sees exactly what happened without asking the user anything.

import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { getSiteForEditor } from "@/modules/builder/site-service";
import { isRealAiConfigured } from "@/modules/ai-gateway/config";
import { Prisma } from "@/generated/prisma/client";

const asJson = (v: unknown) => v as Prisma.InputJsonValue;

type TicketBody = {
  siteId?: string;
  buildJobId?: string;
  subject?: string;
  message?: string;
};

/** The user's OWN tickets — the dashboard support page lists these. */
export async function GET() {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const tickets = await db.supportTicket.findMany({
    where: { userId: guard.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      subject: true,
      message: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      site: { select: { id: true, name: true } },
    },
  });
  return ok({ tickets });
}

export async function POST(req: Request) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const body = (await req.json().catch(() => null)) as TicketBody | null;
    const message = (body?.message ?? "").slice(0, 2000);
    const subject = (body?.subject ?? "").trim().slice(0, 140);

    let site: Awaited<ReturnType<typeof getSiteForEditor>> = null;
    let job: {
      id: string;
      type: string;
      status: string;
      resultJson: Prisma.JsonValue | null;
      phasesJson: Prisma.JsonValue;
      logJson: Prisma.JsonValue;
      createdAt: Date;
    } | null = null;

    if (body?.buildJobId) {
      const found = await db.buildJob.findUnique({ where: { id: body.buildJobId } });
      if (!found) throw new Error("TICKET_JOB_NOT_FOUND");
      const ownerSite = await getSiteForEditor(found.siteId, guard.user);
      if (!ownerSite) throw new Error("SITE_NOT_FOUND");
      site = ownerSite;
      job = {
        id: found.id,
        type: found.type,
        status: found.status,
        resultJson: found.resultJson,
        phasesJson: found.phasesJson,
        logJson: found.logJson,
        createdAt: found.createdAt,
      };
    } else if (body?.siteId) {
      const ownerSite = await getSiteForEditor(body.siteId, guard.user);
      if (!ownerSite) throw new Error("SITE_NOT_FOUND");
      site = ownerSite;
    }

    // Build the admin-facing context snapshot. Never includes API keys —
    // only whether a real AI provider is configured and which model.
    let context: Record<string, unknown> | null = null;
    if (job || site) {
      let jobError: { code?: string; message?: string } | null = null;
      let phases: unknown = null;
      let log: unknown = null;
      if (job) {
        // jsonb columns arrive parsed — just validate shapes.
        if (job.resultJson && typeof job.resultJson === "object") {
          jobError = job.resultJson as { error?: string; code?: string };
        }
        phases = job.phasesJson ?? null;
        if (Array.isArray(job.logJson)) log = job.logJson.slice(-40);
      }
      const settings = await db.setting.findUnique({ where: { id: "system" } }).catch(() => null);
      const aiConfigured = isRealAiConfigured(settings);
      context = {
        site: site ? { id: site.id, name: site.name, slug: site.slug, status: site.status } : null,
        job: job ? { id: job.id, type: job.type, status: job.status, createdAt: job.createdAt } : null,
        error: jobError,
        phases,
        log,
        ai: { configured: aiConfigured, model: settings?.aiModel ?? null },
        reportedBy: { id: guard.user.id, name: guard.user.name, email: guard.user.email },
      };
    }

    const defaultSubject = job?.status === "FAILED" && site
      ? `Build failed — ${site.name}`
      : site
        ? `Question about ${site.name}`
        : "Support request";

    const ticket = await db.supportTicket.create({
      data: {
        userId: guard.user.id,
        siteId: site?.id ?? null,
        buildJobId: job?.id ?? null,
        subject: subject || defaultSubject,
        message,
        status: "OPEN",
        contextJson: context ? asJson(context) : Prisma.DbNull,
      },
    });

    return ok({ ticketId: ticket.id }, 201);
  } catch (e) {
    return errorResponse(e);
  }
}
