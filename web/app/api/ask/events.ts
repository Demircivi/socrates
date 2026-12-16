import type { Answer, ToolCall } from "@socrates/answer";

export enum AskEventType {
  Step = "step",
  Answer = "answer",
  Error = "error",
}

/** One line of the response: the steps as they happen, then the answer or an error. */
export type AskEvent =
  | { readonly type: AskEventType.Step; readonly step: ToolCall }
  | { readonly type: AskEventType.Answer; readonly answer: Answer }
  | { readonly type: AskEventType.Error; readonly message: string };
