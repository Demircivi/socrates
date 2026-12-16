import type { Answer, ToolCall } from "@socrates/answer";
import { tool } from "ai";
import { z } from "zod";
import { AskEventType } from "../ask/events";
import { streamAnswer } from "../ask/stream-answer";

/** What the screen shows as a card; it grows while the answer is on its way. */
export interface AskProgress {
  readonly steps: ToolCall[];
  readonly answer?: Answer;
  readonly failed?: boolean;
}

/** Gives the question to `ask` and passes on every step. The last value is the result. */
async function* execute({
  question,
}: {
  question: string;
}): AsyncGenerator<AskProgress> {
  let progress: AskProgress = { steps: [] };
  for await (const event of streamAnswer(question)) {
    switch (event.type) {
      case AskEventType.Step:
        progress = { ...progress, steps: [...progress.steps, event.step] };
        break;
      case AskEventType.Answer:
        progress = { ...progress, answer: event.answer };
        break;
      case AskEventType.Error:
        progress = { ...progress, failed: true };
        break;
    }
    yield progress;
  }
}

export const askTool = tool({
  description:
    "Answers one question from the Siemens security advisories. The user sees the result as a card.",
  inputSchema: z.object({
    question: z
      .string()
      .describe("A complete question in English that makes sense on its own."),
  }),
  execute,
  /** What the model sees of it in later turns: the answer, not the steps. */
  toModelOutput: ({ output: { answer } }) => {
    if (!answer) {
      return { type: "text", value: "No answer was reached." };
    }
    const { status, claims } = answer;
    const value = JSON.stringify({ status, claims });
    return { type: "text", value };
  },
});
