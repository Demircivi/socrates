import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { llm } from "./env";
import { finalAnswer } from "./final-answer";

/** Stops a model that does not stop thinking; normal turns need far less. */
const MAX_THINKING_TOKENS = 2_000;
const MAX_TOKENS = 4_000;

/**
 * The language model of the agent. Each reply is either tool calls or a final answer
 * in JSON; the server allows no other text.
 *
 * The fields in `modelKwargs` are sent as they are. Passed to `bindTools`, LangChain
 * drops the ones it does not know without a warning.
 */
export const model = new ChatOpenAI({
  model: llm.model,
  apiKey: llm.apiKey,
  configuration: { baseURL: llm.baseUrl },
  temperature: 0,
  maxTokens: MAX_TOKENS,
  modelKwargs: {
    thinking_budget: MAX_THINKING_TOKENS,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "finalAnswer",
        strict: true,
        schema: z.toJSONSchema(finalAnswer),
      },
    },
  },
});
