import { existsSync } from "node:fs";
import { join } from "node:path";

const ENV_FILE = join(import.meta.dirname, "../../.env");

/** Reads the root .env; variables that are already set win. */
if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

export const llm = {
  baseUrl: process.env.ANSWER_LLM_BASE_URL,
  apiKey: process.env.ANSWER_LLM_API_KEY,
  model: process.env.ANSWER_LLM_MODEL,
};
