import { afterEach, expect, test, vi } from "vitest";
import { ExpectedError } from "../src/errors";
import { embed, scoreRelevance } from "../src/model-client";
import { EMBEDDING_DIMENSIONS } from "../src/models";

/** A vector that carries the number in its text: "7" gives [7, 7, ...]. */
function vectorOf(text: string): number[] {
  return Array(EMBEDDING_DIMENSIONS).fill(Number(text));
}

/** Answers like an embedding server, last text first. */
async function fakeServer(_url: string, request: RequestInit) {
  const { input } = JSON.parse(String(request.body)) as { input: string[] };
  const data = input.map((text, index) => ({
    index,
    embedding: vectorOf(text),
  }));
  return Response.json({ data: data.reverse() });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("sends batches of 64 and keeps the order of the texts", async () => {
  const server = vi.fn(fakeServer);
  vi.stubGlobal("fetch", server);
  const texts = Array.from({ length: 65 }, (_, index) => String(index));

  const vectors = await embed(texts);

  expect(server).toHaveBeenCalledTimes(2);
  expect(vectors).toEqual(texts.map(vectorOf));
});

test("rejects vectors of another size", async () => {
  const data = [{ index: 0, embedding: [1, 2, 3] }];
  vi.stubGlobal("fetch", async () => Response.json({ data }));

  await expect(embed(["a"])).rejects.toThrow("1024");
});

test("rejects a missing vector", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ data: [] }));

  await expect(embed(["a"])).rejects.toThrow("Sent 1 texts, got 0 answers");
});

test("says so when no server answers", async () => {
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("fetch failed");
  });

  await expect(embed(["a"])).rejects.toThrow(ExpectedError);
});

test("gives the scores in the order of the texts", async () => {
  const results = [
    { index: 1, relevance_score: 0.9 },
    { index: 0, relevance_score: 0.1 },
  ];
  vi.stubGlobal("fetch", async () => Response.json({ results }));

  expect(await scoreRelevance("?", ["a", "b"])).toEqual([0.1, 0.9]);
});

test("rejects a missing score", async () => {
  const results = [{ index: 0, relevance_score: 0.9 }];
  vi.stubGlobal("fetch", async () => Response.json({ results }));

  await expect(scoreRelevance("?", ["a", "b"])).rejects.toThrow(
    "Sent 2 texts, got 1 answers",
  );
});
