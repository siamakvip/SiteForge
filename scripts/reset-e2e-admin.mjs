// Reset the local e2e admin password (test DB only). Reuses the app's
// Prisma client (driver-adapter wired).
import { db } from "../src/lib/db";
import bcrypt from "bcryptjs";

async function main() {
  const h = await bcrypt.hash("Admin1234!", 10);
  await db.user.update({ where: { email: "admin@siteforge.dev" }, data: { passwordHash: h, role: "ADMIN" } });
  console.log("admin password reset");
  await db.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
