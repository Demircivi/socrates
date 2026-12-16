import { beforeEach, describe, expect, test, vi } from "vitest";
import { ingest } from "../../src/cli/ingest";
import { testDatabaseUrl } from "../../src/env";
import type { Document } from "../../src/models";
import type { Source } from "../../src/sources/source";
import { db } from "../../src/storage/db";
import { updatedTimes } from "../../src/storage/documents";
import { documents } from "../../src/storage/schema";

const UPDATED = new Date("2026-01-01T00:00:00Z");

/** A document whose raw bytes are its id. */
function render(raw: Uint8Array): Document {
  const id = new TextDecoder().decode(raw);
  return {
    id,
    title: id,
    source: "https://example.com",
    updated: UPDATED,
    raw,
    processedMarkdown: "",
  };
}

function sourceYielding(ids: string[], error?: Error): Source {
  return {
    idPrefix: "example",
    async *fetch(known) {
      for (const id of ids) {
        if (!known.has(id)) {
          yield new TextEncoder().encode(id);
        }
      }
      if (error) {
        throw error;
      }
    },
    render,
  };
}

describe.skipIf(!testDatabaseUrl)("ingest", () => {
  beforeEach(async () => {
    await db.delete(documents);
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  test("keeps what arrived before a failure; the next run continues", async () => {
    const failing = sourceYielding(["example:1"], new Error("rate limited"));
    const working = sourceYielding(["example:1", "example:2"]);

    await expect(ingest(failing)).rejects.toThrow("rate limited");
    expect(await updatedTimes("example")).toEqual(
      new Map([["example:1", UPDATED]]),
    );

    await ingest(working);
    expect(console.log).toHaveBeenLastCalledWith("1 added, 0 updated");
    const stored = await updatedTimes("example");
    expect([...stored.keys()].sort()).toEqual(["example:1", "example:2"]);
  });
});
