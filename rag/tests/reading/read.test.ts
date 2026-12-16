import { beforeEach, describe, expect, test } from "vitest";
import { testDatabaseUrl } from "../../src/env";
import { ExpectedError } from "../../src/errors";
import { outlineDocument } from "../../src/reading/outline";
import { readDocument, readSection } from "../../src/reading/read";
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

describe.skipIf(!testDatabaseUrl)("reading", () => {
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

  test("reads a whole document", async () => {
    expect(await readDocument(ID)).toBe(MARKDOWN);
  });

  test("refuses a document over the limit, and says how to go on", async () => {
    const outline = await outlineDocument(ID);
    const tokens = outline?.tokens ?? 0;

    expect(await readDocument(ID, tokens)).toBe(MARKDOWN);
    const tooLong = readDocument(ID, tokens - 1);
    await expect(tooLong).rejects.toThrow(ExpectedError);
    await expect(tooLong).rejects.toThrow(
      new RegExp(`${tokens} tokens.*outlineDocument.*readSection`),
    );
  });

  test("reads one section", async () => {
    expect(await readSection(ID, "CVE-0000-0001")).toEqual({
      found: true,
      text: "Hello world Hello world",
    });
  });

  test("lists the sections when the heading is unknown", async () => {
    expect(await readSection(ID, "CVE-0000-0002")).toEqual({
      found: false,
      sections: SECTIONS,
    });
  });

  test("gives undefined for an unknown document", async () => {
    expect(await readDocument("example:2")).toBeUndefined();
    expect(await readSection("example:2", "Overview")).toBeUndefined();
  });
});
