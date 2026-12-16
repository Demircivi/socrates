import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

const ENV_FILE = "../.env";
if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/storage/schema.ts",
  out: "./src/storage/migrations",
  schemaFilter: ["rag"],
  migrations: { schema: "rag", table: "migrations" },
  dbCredentials: { url: process.env.RAG_DATABASE_URL ?? "" },
});
