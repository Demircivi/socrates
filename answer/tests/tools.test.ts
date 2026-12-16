import { ToolMessage } from "@langchain/core/messages";
import {
  findDocumentsMentioning,
  readDocument,
  readSection,
  search,
} from "@socrates/rag";
import { expect, test, vi } from "vitest";
import { tools } from "../src/tools";

vi.mock("@socrates/rag");

/** Calls a tool as the agent does; gives what the model sees, and the sources. */
async function call(name: string, args: Record<string, string>) {
  const tool = tools.find((candidate) => candidate.name === name);
  const message = await tool?.invoke({
    name,
    args,
    id: "1",
    type: "tool_call",
  });
  if (!(message instanceof ToolMessage)) {
    throw new Error(`No message from ${name}`);
  }
  return { content: JSON.parse(message.text), sources: message.artifact };
}

test("search shows passages without their relevance, and is no source", async () => {
  vi.mocked(search).mockResolvedValue([
    { documentId: "a", chunkId: "a:0", text: "Passage", relevance: 0.001 },
  ]);

  expect(await call("search", { question: "?" })).toEqual({
    content: [{ id: "a", text: "Passage" }],
    sources: [],
  });
});

test("an exact lookup makes the documents it found sources", async () => {
  vi.mocked(findDocumentsMentioning).mockResolvedValue(["a", "b"]);

  expect(
    await call("findDocumentsMentioning", { identifier: "CVE-2022-0778" }),
  ).toEqual({ content: ["a", "b"], sources: ["a", "b"] });
});

test("a document is a source once it was read", async () => {
  vi.mocked(readDocument).mockResolvedValue("Text");

  expect(await call("readDocument", { id: "a" })).toEqual({
    content: "Text",
    sources: ["a"],
  });
});

test("an unknown document or section is no source", async () => {
  vi.mocked(readDocument).mockResolvedValue(undefined);
  const sections = [{ heading: "Overview", tokens: 4 }];
  vi.mocked(readSection).mockResolvedValue({ found: false, sections });

  expect(await call("readDocument", { id: "x" })).toEqual({
    content: "No document has the id x",
    sources: [],
  });
  expect(await call("readSection", { id: "a", heading: "x" })).toEqual({
    content: { found: false, sections },
    sources: [],
  });
});
