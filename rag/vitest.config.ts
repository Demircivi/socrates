import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./src/env";

export default defineConfig({
  test: {
    globalSetup: "./tests/create-test-database.ts",
    // Tests never see the real database, not even when no test database is set.
    env: {
      RAG_DATABASE_URL: testDatabaseUrl ?? "postgresql://no-test-database",
    },
  },
});
