import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { ok } from "@/lib/api";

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

  return ok({ user });
}
