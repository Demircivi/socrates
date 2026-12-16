import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./src/env.ts";

export default defineConfig({
  test: {
    // Storage tests share one database, so test files run one after another.
    fileParallelism: false,
    globalSetup: "./tests/create-test-database.ts",
    // Tests never see the real database, not even when no test database is set.
    env: {
      RAG_DATABASE_URL: testDatabaseUrl ?? "postgresql://no-test-database",
    },
  },
});
