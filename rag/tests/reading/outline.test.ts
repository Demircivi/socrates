import { beforeEach, describe, expect, test } from "vitest";
import { testDatabaseUrl } from "../../src/env";
import { outlineDocument } from "../../src/reading/outline";
import { db } from "../../src/storage/db";
import { saveDocument } from "../../src/storage/documents";
import { documents } from "../../src/storage/schema";

const ID = "example:1";
const UPDATED = new Date("2026-01-01T00:00:00Z");
const MARKDOWN =
  "## Overview\n\nHello world\n\n## CVE-0000-0001\n\nHello world Hello world\n";
const SECTIONS = [
  { heading: "Overview", tokens: 4 },
  { heading: "CVE-0000-0001", tokens: 6 },
];

describe.skipIf(!testDatabaseUrl)("outlineDocument", () => {
  beforeEach(async () => {
    await db.delete(documents);
    await saveDocument({
      id: ID,
      title: "Example",
      source: "https://example.com/1",
      updated: UPDATED,
      raw: Buffer.from([]),
      processedMarkdown: MARKDOWN,
    });
  });

  test("outlines a document", async () => {
    const outline = await outlineDocument(ID);

    expect(outline).toEqual({
      id: ID,
      title: "Example",
      url: "https://example.com/1",
      updated: UPDATED,
      tokens: expect.any(Number),
      overview: "Hello world",
      sections: SECTIONS,
    });
  });

  test("gives undefined for an unknown document", async () => {
    expect(await outlineDocument("example:2")).toBeUndefined();
  });
});
