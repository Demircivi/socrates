import { ask } from "@socrates/answer";
import { questionBody } from "../question";
import { type AskEvent, AskEventType } from "./events";

/** Answers a question. The response is one JSON event per line, sent as it happens. */
export async function POST(request: Request): Promise<Response> {
  const body = questionBody.safeParse(await request.json());
  if (!body.success) {
    return Response.json({ error: "A question is needed" }, { status: 400 });
  }
  const { question } = body.data;
  const events = new ReadableStream<string>({
    async start(controller) {
      const send = (event: AskEvent) => {
        const line = JSON.stringify(event);
        controller.enqueue(`${line}\n`);
      };
      try {
        const answer = await ask(question, ({ name, args }) =>
          send({ type: AskEventType.Step, step: { name, args } }),
        );
        send({ type: AskEventType.Answer, answer });
      } catch (error) {
        console.error(error);
        send({ type: AskEventType.Error, message: "No answer was reached" });
      }
      controller.close();
    },
  });
  return new Response(events.pipeThrough(new TextEncoderStream()), {
    headers: { "Content-Type": "application/x-ndjson" },
  });
}
