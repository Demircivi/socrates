import { expect, test } from "vitest";
import { chunkDocument } from "../../src/chunking/chunker";
import type { Document } from "../../src/models";

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function chunk(processedMarkdown: string, maxWords = 100) {
  const document: Document = {
    id: "example:1",
    title: "Title",
    source: "https://example.com/1",
    updated: new Date("2026-01-01T00:00:00Z"),
    raw: new Uint8Array(),
    processedMarkdown,
  };
  return chunkDocument(document, countWords, maxWords);
}

function texts(processedMarkdown: string, maxWords?: number): string[] {
  return chunk(processedMarkdown, maxWords).map(({ text }) => text);
}

test("numbers the chunks and records their heading", () => {
  expect(
    chunk("Before.\n\n## A\n\nFirst.\n\n### B\n\nSecond.\n\n## C\n\nThird."),
  ).toEqual([
    {
      id: "example:1:0",
      documentId: "example:1",
      ordinal: 0,
      heading: "",
      text: "Title\nBefore.",
    },
    {
      id: "example:1:1",
      documentId: "example:1",
      ordinal: 1,
      heading: "A",
      text: "Title | A\nFirst.",
    },
    {
      id: "example:1:2",
      documentId: "example:1",
      ordinal: 2,
      heading: "A > B",
      text: "Title | A > B\nSecond.",
    },
    {
      id: "example:1:3",
      documentId: "example:1",
      ordinal: 3,
      heading: "C",
      text: "Title | C\nThird.",
    },
  ]);
});

test("a heading without text gives no chunk", () => {
  expect(texts("## Empty\n\n## A\n\nText.")).toEqual(["Title | A\nText."]);
});

test("an escaped heading is ordinary text", () => {
  expect(texts("## A\n\n\\# One")).toEqual(["Title | A\n\\# One"]);
});

// The header "Title" is one word, so five words leave four for the text.
test.each([
  ["paragraphs", "a b\n\nc d\n\ne f", ["a b\n\nc d", "e f"]],
  ["lines", "a b\nc d\ne f", ["a b\nc d", "e f"]],
  ["sentences", "a b. c d. e f.", ["a b. c d", "e f."]],
  ["words", "a b c d e f", ["a b c d", "e f"]],
])("splits between %s when the text is too long", (_, text, pieces) => {
  const expected = pieces.map((piece) => `Title\n${piece}`);

  expect(texts(text, 5)).toEqual(expected);
});

test("cuts only the part that is too long", () => {
  const text = "a b\n\nc d e f g";

  expect(texts(text, 5)).toEqual(["Title\na b", "Title\nc d e f", "Title\ng"]);
});
