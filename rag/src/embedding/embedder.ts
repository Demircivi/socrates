import { z } from "zod";
import { embeddingApiKey, embeddingBaseUrl, embeddingModel } from "../env";
import { ExpectedError } from "../errors";

/** What bge-m3 gives; the database column has the same size. */
export const EMBEDDING_DIMENSIONS = 1024;
const BATCH_SIZE = 64;

const embeddingResponse = z.object({
  data: z.array(
    z.object({
      index: z.number(),
      embedding: z.array(z.number()).length(EMBEDDING_DIMENSIONS),
    }),
  ),
});

/** Turns each text into a vector, in the same order. */
export async function embed(texts: string[]): Promise<number[][]> {
  const vectors: number[][] = [];
  for (let start = 0; start < texts.length; start += BATCH_SIZE) {
    const batch = texts.slice(start, start + BATCH_SIZE);
    const batchVectors = await embedBatch(batch);
    vectors.push(...batchVectors);
  }
  return vectors;
}

async function embedBatch(texts: string[]): Promise<number[][]> {
  const response = await requestEmbeddings(texts);
  const json = await response.json();
  const { data } = embeddingResponse.parse(json);
  if (data.length !== texts.length) {
    throw new Error(`Sent ${texts.length} texts, got ${data.length} vectors`);
  }
  return data
    .toSorted((a, b) => a.index - b.index)
    .map(({ embedding }) => embedding);
}

async function requestEmbeddings(texts: string[]): Promise<Response> {
  if (!embeddingBaseUrl || !embeddingModel) {
    throw new ExpectedError(
      "RAG_EMBEDDING_BASE_URL or RAG_EMBEDDING_MODEL is not set; see .env.example",
    );
  }
  const url = `${embeddingBaseUrl}/embeddings`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${embeddingApiKey}`,
    },
    body: JSON.stringify({ model: embeddingModel, input: texts }),
  }).catch((cause) => {
    throw new ExpectedError(`No embedding server at ${url}`, { cause });
  });
  if (!response.ok) {
    const reason = await response.text();
    throw new Error(`Embedding failed with ${response.status}: ${reason}`);
  }
  return response;
}
