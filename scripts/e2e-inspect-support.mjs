// Inspect support-relevant settings + demo user's effective plan (E2E debug).
import { createPgClient } from "../src/lib/pg-client.js";

const db = createPgClient();
const s = await db.setting.findUnique({ where: { id: "system" } });
console.log(JSON.stringify({
  aiBaseUrl: s.aiBaseUrl,
  aiKeySet: Boolean(s.aiApiKey),
  aiModel: s.aiModel,
  supportEnabled: s.supportEnabled,
  supportModel: s.supportModel,
}, null, 1));

const u = await db.user.findUnique({ where: { email: "demo@siteforge.dev" }, select: { id: true, supportQuotaOverride: true } });
const sub = await db.subscription.findFirst({ where: { userId: u.id, status: "ACTIVE" }, include: { plan: true } });
console.log("plan:", sub?.plan?.slug, "supportQuota:", sub?.plan?.supportQuota, "override:", u.supportQuotaOverride);

const msgs = await db.supportMessage.count({
  where: { role: "user", createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) }, conversation: { userId: u.id } },
});
console.log("user messages this month:", msgs);
await db.$disconnect();
