import {
  type BaseMessage,
  HumanMessage,
  ToolMessage,
} from "@langchain/core/messages";
import { z } from "zod";
import { model } from "./model";
import { tools } from "./tools";

export enum AnswerStatus {
  /** The documents contain what the user asked for. */
  Answered = "answered",
  /** Documents were read, but they do not say it. */
  NotInDocuments = "not_in_documents",
  /** There was nothing to read about it. */
  NotInCorpus = "not_in_corpus",
}

/** What is known about an answer, or why the model has to go on. */
export type Review =
  | {
      readonly accepted: true;
      readonly status: AnswerStatus;
      /** Every document that was read, or found by exact lookup. */
      readonly documents: string[];
    }
  | { readonly accepted: false; readonly reason: string };

/** The only words the model can write when asked about its answer. */
enum Finding {
  Found = "found",
  NotFound = "not_found",
}

const QUESTION = `Did the documents contain what the user asked for? Write ${Finding.Found}, or ${Finding.NotFound} when they do not say it, even if you read documents about the topic.`;

// Same model, settings and tools as the agent, although no tool is called here: the
// prompt then starts the same, and the server reuses its cache instead of reading the
// whole conversation again. `structured_outputs` is understood by vLLM and oMLX.
const reviewer = model.bindTools(tools, {
  structured_outputs: { choice: Object.values(Finding) },
} as object);

/** Reviews the answer that ends a conversation. */
export async function reviewAnswer(messages: BaseMessage[]): Promise<Review> {
  const answer = messages.at(-1)?.text ?? "";
  if (answer.trim() === "") {
    return { accepted: false, reason: "Your answer is empty. Write it." };
  }
  const reply = await reviewer.invoke([
    ...messages,
    new HumanMessage(QUESTION),
  ]);
  const finding = z.enum(Finding).parse(reply.text.trim());
  const documents = documentsRead(messages);
  if (finding === Finding.Found && documents.length === 0) {
    return {
      accepted: false,
      reason:
        "You have not read any document. Read the ones your answer is based on.",
    };
  }
  return { accepted: true, status: statusOf(finding, documents), documents };
}

/** The sources that the tool results of a conversation carry, each once. */
function documentsRead(messages: BaseMessage[]): string[] {
  const sources = messages
    .filter((message) => message instanceof ToolMessage)
    .flatMap((message): string[] => message.artifact ?? []);
  return [...new Set(sources)];
}

/** The model says whether it found the answer; what it read, we know better. */
function statusOf(finding: Finding, documents: string[]): AnswerStatus {
  if (finding === Finding.Found) {
    return AnswerStatus.Answered;
  }
  return documents.length > 0
    ? AnswerStatus.NotInDocuments
    : AnswerStatus.NotInCorpus;
}
