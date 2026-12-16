import { AIMessage, type BaseMessage } from "@langchain/core/messages";
import { readDocument } from "@socrates/rag";
import { beforeEach, expect, test, vi } from "vitest";
import { AnswerStatus, ask } from "../src/index";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("../src/model", () => {
  const model = { bindTools: () => ({ invoke }) };
  return { model, modelThatChooses: () => model };
});
vi.mock("@socrates/rag");

/** The model asks to read document "a". A new message each time, as from a model. */
function read(): AIMessage {
  const call = { id: "1", name: "readDocument", args: { id: "a" } };
  return new AIMessage({ content: "", tool_calls: [call] });
}

/** The model gives these replies, one after the other. */
function modelReplies(...replies: (AIMessage | string)[]): void {
  for (const reply of replies) {
    const message = typeof reply === "string" ? new AIMessage(reply) : reply;
    invoke.mockResolvedValueOnce(message);
  }
}

beforeEach(() => {
  invoke.mockReset();
  vi.mocked(readDocument).mockResolvedValue("Text of a");
});

test("reads, answers, and names what it read", async () => {
  modelReplies(read(), "The answer", "found");

  expect(await ask("?")).toEqual({
    status: AnswerStatus.Answered,
    text: "The answer",
    documents: ["a"],
  });
});

test("tells which tools the model uses", async () => {
  modelReplies(read(), "The answer", "found");
  const onToolCall = vi.fn();

  await ask("?", onToolCall);

  const call = { name: "readDocument", args: { id: "a" } };
  expect(onToolCall).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining(call),
  );
});

test("sends an unread answer back, then takes the next one", async () => {
  modelReplies("A guess", "found", read(), "The answer", "found");

  const answer = await ask("?");

  expect(answer).toMatchObject({ text: "The answer", documents: ["a"] });
  const afterRejection: BaseMessage[] = invoke.mock.calls[2]?.[0];
  expect(afterRejection.at(-1)?.text).toContain("Not accepted.");
});

test("gives up when the model never answers", async () => {
  invoke.mockImplementation(async () => read());

  await expect(ask("?")).rejects.toThrow("Recursion limit");
});

test("keeps two questions apart", async () => {
  modelReplies(read(), "First", "found");
  await ask("1");
  modelReplies("Second", "not_found");

  const second = await ask("2");

  expect(second).toMatchObject({
    status: AnswerStatus.NotInCorpus,
    documents: [],
  });
});
