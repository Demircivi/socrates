import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { beforeEach, expect, test, vi } from "vitest";
import { AnswerStatus, reviewAnswer } from "../src/review-answer";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("../src/model", () => ({
  modelThatChooses: () => ({ bindTools: () => ({ invoke }) }),
}));
vi.mock("@socrates/rag");

/** A conversation in which each tool result had these sources. */
function conversation(answer: string, ...sources: string[][]) {
  const toolResults = sources.map(
    (artifact) => new ToolMessage({ content: "", tool_call_id: "1", artifact }),
  );
  return [new HumanMessage("?"), ...toolResults, new AIMessage(answer)];
}

function modelSays(finding: string): void {
  invoke.mockResolvedValue(new AIMessage(finding));
}

beforeEach(() => {
  invoke.mockReset();
});

test.each([
  ["found", [["a"]], AnswerStatus.Answered, ["a"]],
  ["not_found", [["a"]], AnswerStatus.NotInDocuments, ["a"]],
  ["not_found", [[]], AnswerStatus.NotInCorpus, []],
])("%s after reading %j is %s", async (finding, sources, status, documents) => {
  modelSays(finding);

  const review = await reviewAnswer(conversation("Text", ...sources));

  expect(review).toEqual({ accepted: true, status, documents });
});

test("names each document once, in the order it was read", async () => {
  modelSays("found");

  const review = await reviewAnswer(
    conversation("Text", ["b"], [], ["a"], ["b"]),
  );

  expect(review).toMatchObject({ documents: ["b", "a"] });
});

test("sends back an answer that is based on nothing read", async () => {
  modelSays("found");

  const review = await reviewAnswer(conversation("Text", []));

  expect(review).toMatchObject({
    accepted: false,
    reason: expect.stringContaining("not read any document"),
  });
});

test("sends back an empty answer without asking the model", async () => {
  const review = await reviewAnswer(conversation(" ", ["a"]));

  expect(review).toMatchObject({ accepted: false });
  expect(invoke).not.toHaveBeenCalled();
});
