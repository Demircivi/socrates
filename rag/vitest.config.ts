import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./src/env.ts";

export default defineConfig({
  test: {
    // Storage tests share one database, so test files run one after another.
    fileParallelism: false,
    globalSetup: "./tests/create-test-database.ts",
    // Tests never see the real database or model servers, whatever .env says.
    env: {
      RAG_DATABASE_URL: testDatabaseUrl ?? "postgresql://no-test-database",
      RAG_EMBEDDING_BASE_URL: "http://embedding.test/v1",
      RAG_EMBEDDING_MODEL: "test-model",
      RAG_RERANK_BASE_URL: "http://rerank.test/v1",
      RAG_RERANK_MODEL: "test-model",
    },
  },
});
