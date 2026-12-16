import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { llm } from "../../../env";

if (!llm.baseUrl || !llm.model) {
  throw new Error(
    "WEB_LLM_BASE_URL or WEB_LLM_MODEL is not set; see .env.example",
  );
}

/** Stops a model that does not stop thinking; normal turns need far less. */
const MAX_THINKING_TOKENS = 2_000;

const server = createOpenAICompatible({
  name: "llm",
  baseURL: llm.baseUrl,
  apiKey: llm.apiKey,
  // Without thinking, the model answers follow-up questions itself instead of asking.
  transformRequestBody: (body) => ({
    ...body,
    thinking_budget: MAX_THINKING_TOKENS,
  }),
});

/** The language model the user talks to. */
export const chatModel = server(llm.model);
