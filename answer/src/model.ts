import { ChatOpenAI } from "@langchain/openai";
import { llm } from "./env";

/** Stops a model that does not stop thinking; normal turns need far less. */
const MAX_THINKING_TOKENS = 2_000;
const MAX_TOKENS = 4_000;

/** The language model behind every request of the agent. */
export const model = new ChatOpenAI({
  model: llm.model,
  apiKey: llm.apiKey,
  configuration: { baseURL: llm.baseUrl },
  temperature: 0,
  maxTokens: MAX_TOKENS,
  modelKwargs: { thinking_budget: MAX_THINKING_TOKENS },
});
