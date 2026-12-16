import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Not import.meta.dirname: it is empty when Next.js bundles this file.
const HERE = dirname(fileURLToPath(import.meta.url));
const ENV_FILE = join(HERE, "../../.env");

/** Reads the root .env; variables that are already set win. */
if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

export const databaseUrl = process.env.RAG_DATABASE_URL;
export const testDatabaseUrl = process.env.RAG_TEST_DATABASE_URL;

/** Where a model is served. */
export interface ModelServer {
  readonly baseUrl: string | undefined;
  readonly apiKey: string | undefined;
  readonly model: string | undefined;
}

export const embeddingServer: ModelServer = {
  baseUrl: process.env.RAG_EMBEDDING_BASE_URL,
  apiKey: process.env.RAG_EMBEDDING_API_KEY,
  model: process.env.RAG_EMBEDDING_MODEL,
};

export const rerankServer: ModelServer = {
  baseUrl: process.env.RAG_RERANK_BASE_URL,
  apiKey: process.env.RAG_RERANK_API_KEY,
  model: process.env.RAG_RERANK_MODEL,
};
