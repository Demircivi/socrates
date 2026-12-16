import { join } from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { testDatabaseUrl } from "../src/env";

const MIGRATIONS = join(import.meta.dirname, "../src/storage/migrations");

/** Runs once before all tests: creates the test database and migrates it. */
export default async function setup(): Promise<void> {
  if (!testDatabaseUrl) {
    return;
  }
  const url = new URL(testDatabaseUrl);
  const name = url.pathname.slice(1);
  if (!name.endsWith("_test")) {
    throw new Error(
      `Tests empty their database, so its name must end in _test: ${name}`,
    );
  }
  await createIfMissing(url, name);
  await applyMigrations(url);
}

async function createIfMissing(url: URL, name: string): Promise<void> {
  const serverUrl = new URL("/postgres", url);
  const server = postgres(serverUrl.href);
  const found = await server`select from pg_database where datname = ${name}`;
  if (found.length === 0) {
    await server`create database ${server(name)}`;
  }
  await server.end();
}

async function applyMigrations(url: URL): Promise<void> {
  const client = postgres(url.href, { onnotice: () => {} });
  await migrate(drizzle(client), {
    migrationsFolder: MIGRATIONS,
    migrationsSchema: "rag",
    migrationsTable: "migrations",
  });
  await client.end();
}
