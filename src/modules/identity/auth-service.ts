// Identity module — auth service (registration + login).

import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { addDays } from "@/lib/utils";

export type RegisterInput = { email: string; password: string; name: string };
export type LoginInput = { email: string; password: string };

export async function registerUser(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await db.user.create({
    data: {
      email: input.email.toLowerCase(),
      passwordHash,
      name: input.name,
      role: "USER",
    },
  });

  // Give every new user an active Free subscription.
  const free = await db.plan.findUnique({ where: { slug: "free" } });
  if (free) {
    await db.subscription.create({
      data: {
        userId: user.id,
        planId: free.id,
        status: "ACTIVE",
        currentPeriodEnd: addDays(new Date(), 30),
      },
    });
  }

  return user;
}

export async function loginUser(input: LoginInput) {
  const user = await db.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });
  if (!user) return null;
  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) return null;
  return user;
}
