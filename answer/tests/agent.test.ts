import { AIMessage, type BaseMessage } from "@langchain/core/messages";
import { readDocument, referenceDocuments } from "@socrates/rag";
import { beforeEach, expect, test, vi } from "vitest";
import { AnswerStatus, ask } from "../src/index";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("../src/model", () => ({ model: { bindTools: () => ({ invoke }) } }));
vi.mock("@socrates/rag");

/** The model asks to read document "a". A new message each time, as from a model. */
function read(): AIMessage {
  const call = { id: "1", name: "readDocument", args: { id: "a" } };
  return new AIMessage({ content: "", tool_calls: [call] });
}

const CLAIM = { text: "The answer.", document: "a" };

function reference(id: string) {
  return { id, title: "Title", url: "https://example.com" };
}

/** A final answer with the claim above, which is from document "a". */
function found(): AIMessage {
  return new AIMessage(JSON.stringify({ found: true, claims: [CLAIM] }));
}

function notFound(): AIMessage {
  return new AIMessage(JSON.stringify({ found: false, claims: [] }));
}

/** The model gives these replies, one after the other. */
function modelReplies(...replies: AIMessage[]): void {
  for (const reply of replies) {
    invoke.mockResolvedValueOnce(reply);
  }
}

beforeEach(() => {
  invoke.mockReset();
  vi.mocked(readDocument).mockResolvedValue("Text of a");
  vi.mocked(referenceDocuments).mockImplementation(async (ids) =>
    ids.map(reference),
  );
});

test("reads, then answers with what it read", async () => {
  modelReplies(read(), found());

  expect(await ask("?")).toEqual({
    status: AnswerStatus.Answered,
    claims: [CLAIM],
    documents: [reference("a")],
  });
});

test("tells which tools the model uses", async () => {
  modelReplies(read(), found());
  const onToolCall = vi.fn();

  await ask("?", onToolCall);

  const call = { name: "readDocument", args: { id: "a" } };
  expect(onToolCall).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining(call),
  );
});

test("sends an unread answer back, then takes the next one", async () => {
  modelReplies(found(), read(), found());

  const answer = await ask("?");

  expect(answer).toMatchObject({
    claims: [CLAIM],
    documents: [reference("a")],
  });
  const afterRejection: BaseMessage[] = invoke.mock.calls[1]?.[0];
  expect(afterRejection.at(-1)?.text).toContain("Not accepted.");
});

test("gives up when the model never answers", async () => {
  invoke.mockImplementation(async () => read());

  await expect(ask("?")).rejects.toThrow("Recursion limit");
});

test("keeps two questions apart", async () => {
  modelReplies(read(), found());
  await ask("1");
  modelReplies(notFound());

  const second = await ask("2");

  expect(second).toEqual({
    status: AnswerStatus.NotInCorpus,
    claims: [],
    documents: [],
  });
});
