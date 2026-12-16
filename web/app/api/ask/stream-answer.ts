import { ask } from "@socrates/answer";
import { type AskEvent, AskEventType } from "./events";

/** Asks the question and gives each step as it happens, then the answer or an error. */
export function streamAnswer(question: string): ReadableStream<AskEvent> {
  return new ReadableStream<AskEvent>({
    async start(controller) {
      try {
        const answer = await ask(question, ({ name, args }) =>
          controller.enqueue({ type: AskEventType.Step, step: { name, args } }),
        );
        controller.enqueue({ type: AskEventType.Answer, answer });
      } catch (error) {
        console.error(error);
        controller.enqueue({
          type: AskEventType.Error,
          message: "No answer was reached",
        });
      }
      controller.close();
    },
  });
}
