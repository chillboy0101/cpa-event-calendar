import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { neon } from "@neondatabase/serverless";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const migrationsTable = "cpa_schema_migrations";

function getMigrationDatabaseUrl(): string {
  const url =
    process.env.DATABASE_URL_UNPOOLED ??
    process.env.POSTGRES_URL_NON_POOLING ??
    process.env.DATABASE_URL;

  if (!url) {
    throw new Error("DATABASE_URL or DATABASE_URL_UNPOOLED is required to run migrations.");
  }

  return url;
}

export function splitSqlStatements(sql: string): string[] {
  return sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((statement) => statement.trim())
    .filter(Boolean);
}

async function main() {
  const sql = neon(getMigrationDatabaseUrl());
  const migrationsDir = path.join(process.cwd(), "drizzle");
  const files = (await readdir(migrationsDir))
    .filter((file) => file.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));

  await sql.query(`
    CREATE TABLE IF NOT EXISTS ${migrationsTable} (
      name text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  const appliedRows = (await sql`SELECT name FROM cpa_schema_migrations`) as Array<{ name: string }>;
  const applied = new Set(appliedRows.map((row) => row.name));

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`Skipping ${file}`);
      continue;
    }

    const content = await readFile(path.join(migrationsDir, file), "utf8");
    const statements = splitSqlStatements(content);
    await sql.transaction((transaction) => [
      ...statements.map((statement) => transaction`${transaction.unsafe(statement)}`),
      transaction`INSERT INTO cpa_schema_migrations (name) VALUES (${file})`,
    ]);
    console.log(`Applied ${file}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
