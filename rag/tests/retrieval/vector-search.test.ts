import { beforeEach, describe, expect, test, vi } from "vitest";
import { testDatabaseUrl } from "../../src/env";
import { embed } from "../../src/model-client";
import { EMBEDDING_DIMENSIONS, linkedId } from "../../src/models";
import { searchByVector } from "../../src/retrieval/vector-search";
import { replaceChunks } from "../../src/storage/chunks";
import { db } from "../../src/storage/db";
import { saveDocument } from "../../src/storage/documents";
import { documents } from "../../src/storage/schema";

vi.mock("../../src/model-client");

/** A vector at this angle; the question is at 0 degrees. */
function vectorAt(degrees: number): number[] {
  const radians = (degrees * Math.PI) / 180;
  const vector = Array(EMBEDDING_DIMENSIONS).fill(0);
  vector[0] = Math.cos(radians);
  vector[1] = Math.sin(radians);
  return vector;
}

async function store(documentId: string, angles: number[]): Promise<void> {
  await saveDocument({
    id: documentId,
    title: "",
    source: "",
    updated: new Date("2026-01-01T00:00:00Z"),
    raw: Buffer.from([]),
    processedMarkdown: "",
  });
  const chunks = angles.map((angle, ordinal) => ({
    id: linkedId(documentId, ordinal),
    documentId,
    ordinal,
    text: "",
    embedding: vectorAt(angle),
  }));
  await replaceChunks(documentId, chunks);
}

describe.skipIf(!testDatabaseUrl)("searchByVector", () => {
  beforeEach(async () => {
    await db.delete(documents);
  });

  test("ranks each document once, by its closest chunk", async () => {
    vi.mocked(embed).mockResolvedValue([vectorAt(0)]);
    await store("far", [60, 70]);
    await store("close", [80, 10]);
    await store("middle", [30, 31]);

    const matches = await searchByVector("?", 2);

    const chunkIds = matches.map(({ chunkId }) => chunkId);
    expect(chunkIds).toEqual(["close:1", "middle:0"]);
  });
});
