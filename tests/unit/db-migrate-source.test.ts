import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { splitSqlStatements } from "@/lib/db/migrate";

const packageSource = readFileSync("package.json", "utf8");
const migrateSource = readFileSync("src/lib/db/migrate.ts", "utf8");
const drizzleConfigSource = readFileSync("drizzle.config.ts", "utf8");
const seedSource = readFileSync("src/lib/db/seed.ts", "utf8");

describe("Neon migration setup", () => {
  it("runs migrations through the app Neon HTTP migration runner", () => {
    expect(packageSource).toContain('"db:migrate": "tsx src/lib/db/migrate.ts"');
    expect(migrateSource).toContain("cpa_schema_migrations");
    expect(migrateSource).toContain("DATABASE_URL_UNPOOLED");
    expect(migrateSource).toContain("transaction`${transaction.unsafe(statement)}`");
  });

  it("loads Vercel .env.local values for Drizzle generation and seed scripts", () => {
    expect(drizzleConfigSource).toContain("loadEnvConfig(process.cwd())");
    expect(drizzleConfigSource).toContain("DATABASE_URL_UNPOOLED");
    expect(seedSource).toContain("loadEnvConfig(process.cwd())");
  });

  it("splits migration SQL statements without keeping blank statements", () => {
    expect(splitSqlStatements("CREATE TABLE a(id text);\n\nCREATE TABLE b(id text);\n")).toEqual([
      "CREATE TABLE a(id text)",
      "CREATE TABLE b(id text)",
    ]);
  });
});
