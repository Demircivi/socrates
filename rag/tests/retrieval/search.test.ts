import { expect, test, vi } from "vitest";
import { scoreRelevance } from "../../src/model-client";
import { searchByKeywords } from "../../src/retrieval/keyword-search";
import type { Match } from "../../src/retrieval/match";
import { search } from "../../src/retrieval/search";
import { searchByVector } from "../../src/retrieval/vector-search";

vi.mock("../../src/retrieval/vector-search");
vi.mock("../../src/retrieval/keyword-search");
vi.mock("../../src/model-client");

/** "a:1" is chunk 1 of document "a"; its text is its id. */
function match(chunkId: string): Match {
  const documentId = chunkId.slice(0, chunkId.indexOf(":"));
  return { documentId, chunkId, text: chunkId };
}

test("reranks both searches' chunks and gives each document once", async () => {
  vi.mocked(searchByVector).mockResolvedValue(["a:0", "b:0"].map(match));
  vi.mocked(searchByKeywords).mockResolvedValue(["a:1", "b:0"].map(match));
  vi.mocked(scoreRelevance).mockResolvedValue([0.1, 0.5, 0.9]);

  expect(await search("?", 5)).toEqual([
    { ...match("a:1"), relevance: 0.9 },
    { ...match("b:0"), relevance: 0.5 },
  ]);
  expect(scoreRelevance).toHaveBeenCalledWith("?", ["a:0", "b:0", "a:1"]);
});

test("asks no model when nothing was found", async () => {
  vi.mocked(searchByVector).mockResolvedValue([]);
  vi.mocked(searchByKeywords).mockResolvedValue([]);
  vi.mocked(scoreRelevance).mockClear();

  expect(await search("?", 5)).toEqual([]);
  expect(scoreRelevance).not.toHaveBeenCalled();
});
