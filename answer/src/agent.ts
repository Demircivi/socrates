import {
  AIMessage,
  HumanMessage,
  SystemMessage,
} from "@langchain/core/messages";
import {
  Annotation,
  END,
  MessagesAnnotation,
  START,
  StateGraph,
} from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { type DocumentReference, referenceDocuments } from "@socrates/rag";
import { model } from "./model";
import { type ReviewedAnswer, reviewAnswer } from "./review-answer";
import { tools } from "./tools";

const INSTRUCTIONS = `You answer questions about Siemens security advisories.
Find and read documents with the tools, and use only what you read.
Before you read a document, call outlineDocument for it.
When you have read enough, give the answer: at most four claims, only what was asked.
Each claim names the document you read it in. A claim from a document you have not read is
rejected: a passage from search or an outline does not count as reading.`;

/** Steps before we give up; a turn of the model and its tools are two steps. */
const MAX_STEPS = 24;

enum Step {
  AskModel = "askModel",
  UseTools = "useTools",
  Review = "review",
}

const State = Annotation.Root({
  ...MessagesAnnotation.spec,
  /** Set once an answer was accepted. */
  answer: Annotation<ReviewedAnswer | undefined>,
});

// LangChain takes tools next to a JSON schema only when they are strict.
const agentModel = model.bindTools(tools, { strict: true });

/** The model either calls tools or gives its final answer. */
async function askModel({ messages }: typeof State.State) {
  const reply = await agentModel.invoke(messages);
  return { messages: [reply] };
}

/** Accepts the answer, or tells the model why it has to go on. */
function review({ messages }: typeof State.State): Partial<typeof State.State> {
  const result = reviewAnswer(messages);
  if (!result.accepted) {
    const rejection = new HumanMessage(`Not accepted. ${result.reason}`);
    return { messages: [rejection] };
  }
  return { answer: result.answer };
}

function afterAskingModel({ messages }: typeof State.State): Step {
  const reply = messages.at(-1);
  const callsTools =
    AIMessage.isInstance(reply) && (reply.tool_calls?.length ?? 0) > 0;
  return callsTools ? Step.UseTools : Step.Review;
}

function afterReview({ answer }: typeof State.State): Step | typeof END {
  return answer ? END : Step.AskModel;
}

const agent = new StateGraph(State)
  .addNode(Step.AskModel, askModel)
  .addNode(Step.UseTools, new ToolNode(tools))
  .addNode(Step.Review, review)
  .addEdge(START, Step.AskModel)
  .addConditionalEdges(Step.AskModel, afterAskingModel)
  .addEdge(Step.UseTools, Step.AskModel)
  .addConditionalEdges(Step.Review, afterReview)
  .compile();

export interface Answer extends Omit<ReviewedAnswer, "documents"> {
  /** Every document that was read, or found by exact lookup. */
  readonly documents: DocumentReference[];
}

/** A tool the model is about to use, e.g. "search" with { question: "..." }. */
export interface ToolCall {
  readonly name: string;
  readonly args: Record<string, unknown>;
}

/**
 * Answers a question from the stored documents, or says that they do not. It can take
 * a minute; `onToolCall` tells what is going on.
 */
export async function ask(
  question: string,
  onToolCall: (call: ToolCall) => void = () => {},
): Promise<Answer> {
  const messages = [
    new SystemMessage(INSTRUCTIONS),
    new HumanMessage(question),
  ];
  const updates = await agent.stream(
    { messages },
    { recursionLimit: MAX_STEPS, streamMode: "updates" },
  );
  for await (const update of updates) {
    const replies = update[Step.AskModel]?.messages ?? [];
    for (const call of replies.flatMap((reply) => reply.tool_calls ?? [])) {
      onToolCall(call);
    }
    const answer = update[Step.Review]?.answer;
    if (answer) {
      const documents = await referenceDocuments(answer.documents);
      return { ...answer, documents };
    }
  }
  throw new Error("The agent ended without an answer");
}
