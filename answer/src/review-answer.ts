import { type BaseMessage, ToolMessage } from "@langchain/core/messages";
import { type Claim, finalAnswer } from "./final-answer";

export enum AnswerStatus {
  /** The documents contain what the user asked for. */
  Answered = "answered",
  /** Documents were read, but they do not say it. */
  NotInDocuments = "not_in_documents",
  /** There was nothing to read about it. */
  NotInCorpus = "not_in_corpus",
}

export interface ReviewedAnswer {
  readonly status: AnswerStatus;
  /** The answer, sentence by sentence; empty unless the status is answered. */
  readonly claims: Claim[];
  /** The ids of every document that was read, or found by exact lookup. */
  readonly documents: string[];
}

/** The answer, or why the model has to go on. */
export type Review =
  | { readonly accepted: true; readonly answer: ReviewedAnswer }
  | { readonly accepted: false; readonly reason: string };

/** Checks the final answer of a conversation against what was really read. */
export function reviewAnswer(messages: BaseMessage[]): Review {
  const reply = messages.at(-1)?.text ?? "";
  const { found, claims } = finalAnswer.parse(JSON.parse(reply));
  const documents = documentsRead(messages);
  if (!found) {
    const status =
      documents.length > 0
        ? AnswerStatus.NotInDocuments
        : AnswerStatus.NotInCorpus;
    return { accepted: true, answer: { status, claims: [], documents } };
  }
  if (claims.length === 0) {
    return rejected("You found the answer, but gave no claims.");
  }
  const unread = claims
    .map((claim) => claim.document)
    .filter((document) => !documents.includes(document));
  if (unread.length > 0) {
    const list = [...new Set(unread)].join(", ");
    return rejected(
      `You have not read ${list}. Read it, or leave out what you took from it.`,
    );
  }
  const status = AnswerStatus.Answered;
  return { accepted: true, answer: { status, claims, documents } };
}

function rejected(reason: string): Review {
  return { accepted: false, reason };
}

/** The sources that the tool results of a conversation carry, each once. */
function documentsRead(messages: BaseMessage[]): string[] {
  const sources = messages
    .filter((message) => message instanceof ToolMessage)
    .flatMap((message): string[] => message.artifact ?? []);
  return [...new Set(sources)];
}
