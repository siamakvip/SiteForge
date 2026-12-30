// Growth admin audit trail (spec §14) — every admin mutation in the growth
// module lands here with the acting admin's id.

import { db } from "@/lib/db";

export async function recordGrowthAudit(input: {
  actorId: string;
  action: string;
  targetType: "offer" | "segment" | "campaign" | "promotion";
  targetId: string;
  detail?: unknown;
}): Promise<void> {
  await db.growthAudit.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      detailJson: (input.detail ?? null) as never,
    },
    select: { id: true },
  });
}

export async function listGrowthAudit(targetType?: string, targetId?: string, take = 50) {
  return db.growthAudit.findMany({
    where: {
      ...(targetType ? { targetType } : {}),
      ...(targetId ? { targetId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take,
  });
}
