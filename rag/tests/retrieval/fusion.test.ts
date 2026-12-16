import { expect, test } from "vitest";
import { fuseRankings } from "../../src/retrieval/fusion";

test("a document in both rankings beats one that leads a single ranking", () => {
  const fused = fuseRankings([
    ["first", "both"],
    ["other", "both"],
  ]);

  expect(fused).toEqual(["both", "first", "other"]);
});

test("keeps the order of a single ranking", () => {
  expect(fuseRankings([["a", "b", "c"], []])).toEqual(["a", "b", "c"]);
});
