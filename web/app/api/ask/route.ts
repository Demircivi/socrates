import { questionBody } from "../question";
import type { AskEvent } from "./events";
import { streamAnswer } from "./stream-answer";

/** Answers a question. The response is one JSON event per line, sent as it happens. */
export async function POST(request: Request): Promise<Response> {
  const body = questionBody.safeParse(await request.json());
  if (!body.success) {
    return Response.json({ error: "A question is needed" }, { status: 400 });
  }
  const lines = new TransformStream<AskEvent, string>({
    transform(event, controller) {
      const line = JSON.stringify(event);
      controller.enqueue(`${line}\n`);
    },
  });
  const response = streamAnswer(body.data.question)
    .pipeThrough(lines)
    .pipeThrough(new TextEncoderStream());
  return new Response(response, {
    headers: { "Content-Type": "application/x-ndjson" },
  });
}
