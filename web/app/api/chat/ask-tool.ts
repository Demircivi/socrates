import { tool } from "ai";
import { z } from "zod";
import { type AskProgress, addEvent, NO_PROGRESS } from "../ask/progress";
import { streamAnswer } from "../ask/stream-answer";

/** Gives the question to `ask` and passes on every step. The last value is the result. */
async function* execute({
  question,
}: {
  question: string;
}): AsyncGenerator<AskProgress> {
  let progress = NO_PROGRESS;
  for await (const event of streamAnswer(question)) {
    progress = addEvent(progress, event);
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
