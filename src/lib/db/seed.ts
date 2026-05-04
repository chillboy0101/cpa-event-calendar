import { loadEnvConfig } from "@next/env";
import { hashPassword } from "../auth/password";
import { getDb } from "./index";
import { sections, users } from "./schema";

loadEnvConfig(process.cwd());

const defaultSections = [
  {
    name: "Finance Section",
    color: "#d9a700",
    description: "Budget, payments, and refreshment approvals.",
  },
  {
    name: "Operations Section",
    color: "#1f9d62",
    description: "Venue, logistics, and room readiness.",
  },
  {
    name: "HR Section",
    color: "#0b5cab",
    description: "Attendance, protocol, and staff coordination.",
  },
  {
    name: "Media Relations",
    color: "#7c3aed",
    description: "Press, coverage, photography, and statements.",
  },
];

async function main() {
  const name = process.env.SEED_ADMIN_NAME;
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required to seed Neon Postgres.");
  }
  if (!name || !email || !password) {
    throw new Error("SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, and SEED_ADMIN_PASSWORD are required.");
  }

  const db = getDb();

  await db
    .insert(users)
    .values({
      name,
      email: email.toLowerCase(),
      passwordHash: await hashPassword(password),
      role: "admin",
    })
    .onConflictDoNothing({ target: users.email });

  await db.insert(sections).values(defaultSections).onConflictDoNothing({ target: sections.name });
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
