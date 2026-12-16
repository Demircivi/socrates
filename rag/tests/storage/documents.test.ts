import { beforeEach, describe, expect, test } from "vitest";
import { testDatabaseUrl } from "../../src/env";
import type { Document } from "../../src/models";
import { db } from "../../src/storage/db";
import { saveDocument, updatedTimes } from "../../src/storage/documents";
import { documents } from "../../src/storage/schema";

const DOCUMENT: Document = {
  id: "example:1",
  title: "Example",
  source: "https://example.com/1",
  updated: new Date("2026-01-01T00:00:00Z"),
  raw: Buffer.from([0, 255, 10]),
  processedMarkdown: "## Overview\n",
};

describe.skipIf(!testDatabaseUrl)("documents", () => {
  beforeEach(async () => {
    await db.delete(documents);
  });

  test("stores a document as it is", async () => {
    await saveDocument(DOCUMENT);

    const rows = await db.select().from(documents);
    expect(rows).toEqual([DOCUMENT]);
  });

  test("replaces the document with the same id", async () => {
    const changed = { ...DOCUMENT, title: "Changed" };

    await saveDocument(DOCUMENT);
    await saveDocument(changed);

    const rows = await db.select().from(documents);
    expect(rows).toEqual([changed]);
  });

  test("lists the updated times of one source only", async () => {
    await saveDocument(DOCUMENT);
    await saveDocument({ ...DOCUMENT, id: "other:1" });

    const times = await updatedTimes("example");

    expect(times).toEqual(new Map([["example:1", DOCUMENT.updated]]));
  });
});
