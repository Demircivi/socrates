import { z } from "zod";
import { embeddingServer, type ModelServer, rerankServer } from "./env";
import { ExpectedError } from "./errors";
import { EMBEDDING_DIMENSIONS } from "./models";

const EMBEDDING_BATCH_SIZE = 64;

const embeddingResponse = z.object({
  data: z.array(
    z.object({
      index: z.number(),
      embedding: z.array(z.number()).length(EMBEDDING_DIMENSIONS),
    }),
  ),
});

const rerankResponse = z.object({
  results: z.array(
    z.object({ index: z.number(), relevance_score: z.number() }),
  ),
});

/** Turns each text into a vector, in the same order. */
export async function embed(texts: string[]): Promise<number[][]> {
  const vectors: number[][] = [];
  for (let start = 0; start < texts.length; start += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(start, start + EMBEDDING_BATCH_SIZE);
    const batchVectors = await embedBatch(batch);
    vectors.push(...batchVectors);
  }
  return vectors;
}

async function embedBatch(texts: string[]): Promise<number[][]> {
  const json = await askModel(embeddingServer, "embeddings", { input: texts });
  const { data } = embeddingResponse.parse(json);
  return inOrder(data, texts.length).map(({ embedding }) => embedding);
}

/**
 * Scores how well each text answers the question, in the order of the texts. The
 * model reads question and text together: more precise than a search, but slow.
 */
export async function scoreRelevance(
  question: string,
  texts: string[],
): Promise<number[]> {
  const json = await askModel(rerankServer, "rerank", {
    query: question,
    documents: texts,
  });
  const { results } = rerankResponse.parse(json);
  return inOrder(results, texts.length).map((result) => result.relevance_score);
}

/** Sorts a model's answers like the texts they belong to; none may be missing. */
function inOrder<Answer extends { index: number }>(
  answers: Answer[],
  textCount: number,
): Answer[] {
  if (answers.length !== textCount) {
    throw new Error(`Sent ${textCount} texts, got ${answers.length} answers`);
  }
  return answers.toSorted((a, b) => a.index - b.index);
}

/** Sends one request to a model and gives its JSON answer. */
async function askModel(
  { baseUrl, apiKey, model }: ModelServer,
  path: string,
  body: object,
): Promise<unknown> {
  if (!baseUrl || !model) {
    throw new ExpectedError(
      `The model server for "${path}" is not set; see .env.example`,
    );
  }
  const url = `${baseUrl}/${path}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, ...body }),
  }).catch((cause) => {
    throw new ExpectedError(`No model server at ${url}`, { cause });
  });
  if (!response.ok) {
    const reason = await response.text();
    throw new Error(`${url} answered ${response.status}: ${reason}`);
  }
  return response.json();
}
