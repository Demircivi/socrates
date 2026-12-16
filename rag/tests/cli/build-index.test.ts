import { beforeEach, describe, expect, test, vi } from "vitest";
import { buildIndex, rebuildIndex } from "../../src/cli/build-index";
import { testDatabaseUrl } from "../../src/env";
import { embed } from "../../src/model-client";
import { type Document, EMBEDDING_DIMENSIONS } from "../../src/models";
import type { Source } from "../../src/sources/source";
import { db } from "../../src/storage/db";
import { idsWithoutChunks, saveDocument } from "../../src/storage/documents";
import { chunks, documents } from "../../src/storage/schema";

// No embedding server in tests: every text gets the same vector.
vi.mock("../../src/model-client");

function document(id: string): Document {
  return {
    id,
    title: "Title",
    source: "https://example.com",
    updated: new Date("2026-01-01T00:00:00Z"),
    raw: Buffer.from([1]),
    processedMarkdown: "## A\n\nFirst.\n\n## B\n\nSecond.\n",
  };
}

describe.skipIf(!testDatabaseUrl)("buildIndex", () => {
  beforeEach(async () => {
    await db.delete(documents);
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.mocked(embed).mockReset();
    vi.mocked(embed).mockImplementation(async (texts) =>
      texts.map(() => Array(EMBEDDING_DIMENSIONS).fill(0.5)),
    );
  });

  test("stores the chunks of a document", async () => {
    await saveDocument(document("example:1"));

    await buildIndex();

    const rows = await db
      .select({ id: chunks.id, text: chunks.text })
      .from(chunks)
      .orderBy(chunks.ordinal);
    expect(rows).toEqual([
      { id: "example:1:0", text: "Title | A\nFirst." },
      { id: "example:1:1", text: "Title | B\nSecond." },
    ]);
  });

  test("continues where a failed run stopped", async () => {
    await saveDocument(document("example:1"));
    await saveDocument(document("example:2"));
    vi.mocked(embed)
      .mockResolvedValueOnce(
        [0, 1].map(() => Array(EMBEDDING_DIMENSIONS).fill(0.5)),
      )
      .mockRejectedValueOnce(new Error("server stopped"));

    await expect(buildIndex()).rejects.toThrow("server stopped");
    expect(await idsWithoutChunks()).toEqual(["example:2"]);

    await buildIndex();
    expect(await idsWithoutChunks()).toEqual([]);
  });

  test("indexes a document again after it changed", async () => {
    await saveDocument(document("example:1"));
    await buildIndex();

    await saveDocument(document("example:1"));

    expect(await idsWithoutChunks()).toEqual(["example:1"]);
  });

  test("renders stored documents again when it rebuilds", async () => {
    await saveDocument(document("example:1"));
    await buildIndex();
    const source: Source = {
      idPrefix: "example",
      async *fetch() {},
      render: (raw) => ({
        ...document("example:1"),
        raw,
        processedMarkdown: "## A\n\nChanged.\n",
      }),
    };

    await rebuildIndex(source);

    const rows = await db.select({ text: chunks.text }).from(chunks);
    expect(rows).toEqual([{ text: "Title | A\nChanged." }]);
  });
});
