import { beforeEach, describe, expect, test } from "vitest";
import { testDatabaseUrl } from "../../src/env";
import {
  type Document,
  EMBEDDING_DIMENSIONS,
  type EmbeddedChunk,
  linkedId,
} from "../../src/models";
import { replaceChunks } from "../../src/storage/chunks";
import { db } from "../../src/storage/db";
import { saveDocument } from "../../src/storage/documents";
import { chunks, documents } from "../../src/storage/schema";

function document(id: string): Document {
  return {
    id,
    title: "Example",
    source: "https://example.com",
    updated: new Date("2026-01-01T00:00:00Z"),
    raw: Buffer.from([1]),
    processedMarkdown: "",
  };
}

function chunk(documentId: string, ordinal: number): EmbeddedChunk {
  return {
    id: linkedId(documentId, ordinal),
    documentId,
    ordinal,
    text: "Example",
    embedding: Array(EMBEDDING_DIMENSIONS).fill(0.5),
  };
}

const A = ["example:a", 0] as const;
const A_SECOND = ["example:a", 1] as const;
const B = ["example:b", 0] as const;

describe.skipIf(!testDatabaseUrl)("chunks", () => {
  beforeEach(async () => {
    await db.delete(documents);
    await saveDocument(document("example:a"));
    await saveDocument(document("example:b"));
  });

  test("replaces the chunks of one document only", async () => {
    await replaceChunks("example:a", [chunk(...A), chunk(...A_SECOND)]);
    await replaceChunks("example:b", [chunk(...B)]);

    await replaceChunks("example:a", [chunk(...A)]);

    const rows = await db.select().from(chunks).orderBy(chunks.id);
    expect(rows).toEqual([chunk(...A), chunk(...B)]);
  });

  test("keeps the old chunks when a new one cannot be stored", async () => {
    await replaceChunks("example:a", [chunk(...A)]);

    const twice = [chunk(...A_SECOND), chunk(...A_SECOND)];
    await expect(replaceChunks("example:a", twice)).rejects.toThrow();

    const rows = await db.select().from(chunks);
    expect(rows).toEqual([chunk(...A)]);
  });

  test("deleting a document deletes its chunks", async () => {
    await replaceChunks("example:a", [chunk(...A)]);

    await db.delete(documents);

    expect(await db.select().from(chunks)).toEqual([]);
  });
});
