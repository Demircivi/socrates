import { expect, test } from "vitest";
import { average, measure } from "../../src/eval/metrics";

test("measures a search by its right documents", () => {
  expect(measure(["x", "a", "y", "b"], ["a", "b", "c", "d"])).toEqual({
    hit: 1,
    recall: 0.5,
    reciprocalRank: 0.5,
  });
});

test("finding nothing right scores zero", () => {
  expect(measure(["x"], ["a"])).toEqual({
    hit: 0,
    recall: 0,
    reciprocalRank: 0,
  });
});

test("averages each metric", () => {
  const good = { hit: 1, recall: 1, reciprocalRank: 1 };
  const bad = { hit: 0, recall: 0.5, reciprocalRank: 0 };

  expect(average([good, bad])).toEqual({
    hit: 0.5,
    recall: 0.75,
    reciprocalRank: 0.5,
  });
});
