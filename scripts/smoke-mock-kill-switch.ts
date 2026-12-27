/* eslint-disable no-console */
// Smoke test for the Phase 0 mock-transparency chunk (roadmap problem 5):
// 1. Mock tokens never consume the user's monthly quota.
// 2. The admin kill-switch (Setting.aiMockDisabled) makes every mock call
//    throw a transparent MockDisabledError (AI_MOCK_DISABLED), including the
//    transport-failure fallback path, and is reversible on the spot.
//
//   npm run smoke:mock
//
// Runs against the dev PostgreSQL instance and cleans up after itself.

import { db } from "../src/lib/db";
import { chat, MockDisabledError } from "../src/modules/ai-gateway";
import { getUserQuota } from "../src/modules/ai-gateway/quota";

let failed = 0;
function check(label: string, cond: boolean, detail?: string) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

async function main() {
  const stamp = Date.now();
  const user = await db.user.create({
    data: { email: `mock-smoke-${stamp}@siteforge.dev`, passwordHash: "x", name: "Mock Smoke" },
  });

  try {
    // --- 1) Mock rows never consume quota --------------------------------
    await db.setting.upsert({ where: { id: "system" }, update: {}, create: { id: "system" } });

    await chat({
      userId: user.id,
      purpose: "build",
      messages: [{ role: "user", content: "mock quota check" }],
      mockInput: { spec: { ok: true } },
      forceMock: true, // skip the real path even if a key exists
    });

    const q1 = await getUserQuota(user.id);
    check("mock call recorded in the ledger (provider=mock)",
      await db.aiCall.count({ where: { userId: user.id, provider: "mock" } }) === 1);
    check("mock tokens do NOT consume quota", q1.used === 0, `used=${q1.used}`);

    await db.aiCall.create({
      data: { userId: user.id, purpose: "plan", model: "real-model", provider: "real-model", inputTokens: 300, outputTokens: 200 },
    });
    const q2 = await getUserQuota(user.id);
    check("real tokens DO consume quota", q2.used === 500, `used=${q2.used}`);

    // --- 2) Kill-switch ---------------------------------------------------
    await db.setting.update({ where: { id: "system" }, data: { aiMockDisabled: true } });

    let threw: unknown = null;
    try {
      await chat({ userId: user.id, purpose: "build", messages: [{ role: "user", content: "x" }], mockInput: { spec: {} }, forceMock: true });
    } catch (e) {
      threw = e;
    }
    check("kill-switch ON: mock call throws", threw instanceof MockDisabledError,
      threw instanceof Error ? threw.message : String(threw));
    check("kill-switch error carries AI_MOCK_DISABLED code",
      threw instanceof MockDisabledError && threw.code === "AI_MOCK_DISABLED");

    await db.setting.update({ where: { id: "system" }, data: { aiMockDisabled: false } });

    const r = await chat({ userId: user.id, purpose: "build", messages: [{ role: "user", content: "x" }], mockInput: { spec: {} }, forceMock: true });
    check("kill-switch OFF: mock call works again", r.provider === "mock");
  } finally {
    await db.aiCall.deleteMany({ where: { userId: user.id } });
    await db.user.delete({ where: { id: user.id } }).catch(() => undefined);
  }

  if (failed > 0) {
    console.log(`\n${failed} check(s) FAILED`);
    process.exit(1);
  }
  console.log("\nMock-transparency smoke: all checks passed. (acceptance 4 OK)");
}

main()
  .catch(async (e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
