/* eslint-disable no-console */
// SiteForge — admin password recovery tool (runs outside the app, no HTTP).
//
// Usage:
//   npx tsx scripts/reset-admin.ts <email> <newPassword>            # reset password
//   npx tsx scripts/reset-admin.ts <email> <newPassword> --create   # create admin if missing
//   npx tsx scripts/reset-admin.ts <email> <newPassword> --email <newEmail>
//
// Examples:
//   npx tsx scripts/reset-admin.ts admin@siteforge.dev 'S3cure!Pass'
//   npx tsx scripts/reset-admin.ts admin@siteforge.dev 'S3cure!Pass' --create
//
// Safe to run on both SQLite and PostgreSQL (uses the DATABASE_URL from .env).
import { createPgClient } from "../src/lib/pg-client";
const db = createPgClient();
import bcrypt from "bcryptjs";


async function main() {
  const args = process.argv.slice(2);
  const positional: string[] = [];
  let create = false;
  let newEmail: string | undefined;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--create") create = true;
    else if (args[i] === "--email") newEmail = args[++i];
    else positional.push(args[i]);
  }

  const [emailArg, passwordArg] = positional;
  if (!emailArg || !passwordArg) {
    console.error("Usage: npx tsx scripts/reset-admin.ts <email> <newPassword> [--create] [--email <newEmail>]");
    process.exit(1);
  }
  if (passwordArg.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }

  const email = emailArg.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(passwordArg, 10);

  const existing = await db.user.findUnique({ where: { email } });

  if (existing) {
    await db.user.update({
      where: { email },
      data: {
        passwordHash,
        suspended: false,
        ...(newEmail ? { email: newEmail.trim().toLowerCase() } : {}),
      },
    });
    console.log(`OK — password reset for "${email}" (account unsuspended).`);
  } else if (create) {
    const target = (newEmail ?? email).trim().toLowerCase();
    await db.user.create({
      data: { email: target, passwordHash, name: "SiteForge Admin", role: "ADMIN" },
    });
    console.log(`OK — admin account "${target}" created.`);
  } else {
    console.error(`No user found with email "${email}". Re-run with --create to create an admin account.`);
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error("FAILED:", e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
