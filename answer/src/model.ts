import { ChatOpenAI } from "@langchain/openai";
import { llm } from "./env";

/** Stops a model that does not stop thinking; normal turns need far less. */
const MAX_THINKING_TOKENS = 2_000;
const MAX_TOKENS = 4_000;

/** Request fields that LangChain does not know; it sends them as they are. */
type ExtraFields = Record<string, unknown>;

function createModel(extraFields: ExtraFields): ChatOpenAI {
  return new ChatOpenAI({
    model: llm.model,
    apiKey: llm.apiKey,
    configuration: { baseURL: llm.baseUrl },
    temperature: 0,
    maxTokens: MAX_TOKENS,
    modelKwargs: { thinking_budget: MAX_THINKING_TOKENS, ...extraFields },
  });
}

/** The language model of the agent. */
export const model = createModel({});

/** The same model, but it can only write one of these texts (vLLM and oMLX). */
export function modelThatChooses(choices: string[]): ChatOpenAI {
  return createModel({ structured_outputs: { choice: choices } });
}
