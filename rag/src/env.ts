import { existsSync } from "node:fs";
import { join } from "node:path";

const ENV_FILE = join(import.meta.dirname, "../../.env");

/** Reads the root .env; variables that are already set win. */
if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

export const databaseUrl = process.env.RAG_DATABASE_URL;
export const testDatabaseUrl = process.env.RAG_TEST_DATABASE_URL;
export const embeddingBaseUrl = process.env.RAG_EMBEDDING_BASE_URL;
export const embeddingApiKey = process.env.RAG_EMBEDDING_API_KEY;
export const embeddingModel = process.env.RAG_EMBEDDING_MODEL;
