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

export const llm = {
  baseUrl: process.env.ANSWER_LLM_BASE_URL,
  apiKey: process.env.ANSWER_LLM_API_KEY,
  model: process.env.ANSWER_LLM_MODEL,
};
