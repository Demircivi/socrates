import { beforeEach, describe, expect, test } from "vitest";
import { testDatabaseUrl } from "../../src/env";
import { EMBEDDING_DIMENSIONS, linkedId } from "../../src/models";
import { searchByKeywords } from "../../src/retrieval/keyword-search";
import { replaceChunks } from "../../src/storage/chunks";
import { db } from "../../src/storage/db";
import { saveDocument } from "../../src/storage/documents";
import { documents } from "../../src/storage/schema";

async function store(documentId: string, texts: string[]): Promise<void> {
  await saveDocument({
    id: documentId,
    title: "",
    source: "",
    updated: new Date("2026-01-01T00:00:00Z"),
    raw: Buffer.from([]),
    processedMarkdown: "",
  });
  const chunks = texts.map((text, ordinal) => ({
    id: linkedId(documentId, ordinal),
    documentId,
    ordinal,
    text,
    embedding: Array(EMBEDDING_DIMENSIONS).fill(0.5),
  }));
  await replaceChunks(documentId, chunks);
}

describe.skipIf(!testDatabaseUrl)("searchByKeywords", () => {
  beforeEach(async () => {
    await db.delete(documents);
    await store("a", ["CVE-2025-0001 in a switch", "CVE-2025-0001 again"]);
    await store("b", ["CVE-2025-0002 in a switch"]);
    await store("c", ["Nothing in common"]);
  });

  test("ranks the document with the rare word first, each document once", async () => {
    expect(await searchByKeywords("What is CVE-2025-0002?", 5)).toEqual([
      "b",
      "a",
    ]);
  });

  test("takes punctuation in a question as text, not as query syntax", async () => {
    const question = `"switch" AND (text:* OR [/\\ -~^:`;

    expect(await searchByKeywords(question, 5)).toEqual(["a", "b"]);
  });

  test("returns at most the limit", async () => {
    expect(await searchByKeywords("CVE", 1)).toHaveLength(1);
  });
});
