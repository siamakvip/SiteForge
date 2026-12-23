import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { getSystemSettings, isRealAiConfigured } from "@/modules/ai-gateway/config";

export async function GET() {
  const session = await getSession();
  if (!session) return ok({ user: null });

  const user = await db.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      locale: true,
      suspended: true,
    },
  });

  // Mock transparency (Phase 0): clients can show a demo-mode hint when AI
  // jobs run on the deterministic mock generators instead of a real API.
  const settings = await getSystemSettings();

  return ok({ user, aiMock: !isRealAiConfigured(settings) });
}
