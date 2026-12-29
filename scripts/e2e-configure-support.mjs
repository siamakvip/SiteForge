// Configure local E2E settings for the support-chat diagnosis:
// real-provider fields point at the stub provider on 127.0.0.1:4599.
import { createPgClient } from "../src/lib/pg-client.js";

const db = createPgClient();
const mode = process.argv[2] ?? "ok"; // "ok" | "builder" (supportModel=stub-broken)

const supportModel = mode === "builder" ? "stub-support" : "stub-support";

await db.setting.upsert({
  where: { id: "system" },
  update: {
    aiBaseUrl: "http://127.0.0.1:4599/v1",
    aiApiKey: "stub-key",
    aiModel: "stub-builder",
    supportEnabled: true,
    supportModel,
  },
  create: {
    id: "system",
    aiBaseUrl: "http://127.0.0.1:4599/v1",
    aiApiKey: "stub-key",
    aiModel: "stub-builder",
    supportEnabled: true,
    supportModel,
  },
});
console.log("settings configured, supportModel =", supportModel);
await db.$disconnect();
