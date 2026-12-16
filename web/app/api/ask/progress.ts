import type { Answer, ToolCall } from "@socrates/answer";
import { type AskEvent, AskEventType } from "./events";

/** What is known about an answer so far; a card shows it. */
export interface AskProgress {
  readonly steps: ToolCall[];
  readonly answer?: Answer;
  readonly failed?: boolean;
}

export const NO_PROGRESS: AskProgress = { steps: [] };

export function addEvent(progress: AskProgress, event: AskEvent): AskProgress {
  switch (event.type) {
    case AskEventType.Step:
      return { ...progress, steps: [...progress.steps, event.step] };
    case AskEventType.Answer:
      return { ...progress, answer: event.answer };
    case AskEventType.Error:
      return { ...progress, failed: true };
  }
}
