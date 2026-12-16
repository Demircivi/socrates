import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { expect, test } from "vitest";
import type { Claim } from "../src/final-answer";
import { AnswerStatus, reviewAnswer } from "../src/review-answer";

/** Reviews a final answer given after reading these documents. */
function review(found: boolean, claims: Claim[], read: string[]) {
  const toolResults = read.map(
    (id) => new ToolMessage({ content: "", tool_call_id: "1", artifact: [id] }),
  );
  const reply = new AIMessage(JSON.stringify({ found, claims }));
  return reviewAnswer([new HumanMessage("?"), ...toolResults, reply]);
}

const CLAIM_A = { text: "From a.", document: "a" };
const CLAIM_B = { text: "From b.", document: "b" };

test("accepts claims from documents that were read", () => {
  expect(review(true, [CLAIM_A], ["a", "c", "a"])).toEqual({
    accepted: true,
    answer: {
      status: AnswerStatus.Answered,
      claims: [CLAIM_A],
      documents: ["a", "c"],
    },
  });
});

test.each([
  ["after reading", ["a"], AnswerStatus.NotInDocuments],
  ["without reading", [], AnswerStatus.NotInCorpus],
])("nothing found %s gives no claims", (_, read, status) => {
  expect(review(false, [CLAIM_A], read)).toEqual({
    accepted: true,
    answer: { status, claims: [], documents: read },
  });
});

test("sends back a claim from a document that was not read", () => {
  const result = review(true, [CLAIM_A, CLAIM_B], ["a"]);

  expect(result).toEqual({
    accepted: false,
    reason: expect.stringContaining("You have not read b."),
  });
});

test("sends back an answer without claims", () => {
  expect(review(true, [], ["a"])).toMatchObject({ accepted: false });
});
