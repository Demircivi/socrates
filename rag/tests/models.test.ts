import { expect, test } from "vitest";
import { linkedId } from "../src/models";

test("a chunk id extends its document id", () => {
  const documentId = linkedId("siemens", "SSA-1");
  const chunkId = linkedId(documentId, 12);

  expect(documentId).toBe("siemens:SSA-1");
  expect(chunkId).toBe("siemens:SSA-1:12");
});
