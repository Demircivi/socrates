import { beforeEach, describe, expect, test } from "vitest";
import { testDatabaseUrl } from "../../src/env";
import { ExpectedError } from "../../src/errors";
import { findDocumentsMentioning } from "../../src/retrieval/mentions";
import { db } from "../../src/storage/db";
import { saveDocument } from "../../src/storage/documents";
import { documents } from "../../src/storage/schema";

async function store(
  id: string,
  title: string,
  processedMarkdown: string,
): Promise<void> {
  await saveDocument({
    id,
    title,
    source: "https://example.com",
    updated: new Date("2026-01-01T00:00:00Z"),
    raw: Buffer.from([]),
    processedMarkdown,
  });
}

describe.skipIf(!testDatabaseUrl)("findDocumentsMentioning", () => {
  beforeEach(async () => {
    await db.delete(documents);
    await store("a", "SSA-000001: Example", "## CVE-2022-0778\n\nText.");
    await store("b", "SSA-000002: Example", "See ssa-000001, CVE-2022-0778.");
    await store("c", "SSA-000003: Example", "## CVE-2022-07781\n\nText.");
  });

  test.each([
    "CVE-2022-0778",
    "cve-2022-0778",
    " CVE 2022 0778 ",
    "CVE20220778",
    "CVE‑2022–0778",
  ])("finds every mention of %j, but no longer number", async (spelling) => {
    expect(await findDocumentsMentioning(spelling)).toEqual(["a", "b"]);
  });

  test.each(["SSA-000001", "ssa000001", "SSA 000001"])(
    "finds %j in titles and texts",
    async (spelling) => {
      expect(await findDocumentsMentioning(spelling)).toEqual(["a", "b"]);
    },
  );

  test("an empty list means no document mentions it", async () => {
    expect(await findDocumentsMentioning("CVE-2031-10001")).toEqual([]);
  });

  test.each(["Log4Shell", "CVE-2022", "SSA-12", "CVE-2022-0778 and more", ""])(
    "refuses %j instead of claiming that nothing was found",
    async (text) => {
      await expect(findDocumentsMentioning(text)).rejects.toThrow(
        ExpectedError,
      );
    },
  );
});
