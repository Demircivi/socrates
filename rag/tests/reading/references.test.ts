import { beforeEach, describe, expect, test } from "vitest";
import { testDatabaseUrl } from "../../src/env";
import { referenceDocuments } from "../../src/reading/references";
import { db } from "../../src/storage/db";
import { saveDocument } from "../../src/storage/documents";
import { documents } from "../../src/storage/schema";

function reference(id: string) {
  return { id, title: `Title of ${id}`, url: `https://example.com/${id}` };
}

describe.skipIf(!testDatabaseUrl)("referenceDocuments", () => {
  beforeEach(async () => {
    await db.delete(documents);
    for (const { id, title, url } of ["a", "b", "c"].map(reference)) {
      await saveDocument({
        id,
        title,
        source: url,
        updated: new Date("2026-01-01T00:00:00Z"),
        raw: Buffer.from([]),
        processedMarkdown: "",
      });
    }
  });

  test("keeps the order of the ids and leaves out unknown ones", async () => {
    const references = await referenceDocuments(["c", "unknown", "a"]);

    expect(references).toEqual([reference("c"), reference("a")]);
  });

  test("gives nothing for no ids", async () => {
    expect(await referenceDocuments([])).toEqual([]);
  });
});
