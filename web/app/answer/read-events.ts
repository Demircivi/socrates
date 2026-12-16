import type { AskEvent } from "../api/ask/events";

/** Asks the question and gives the events one by one, as they arrive. */
export async function* readEvents(question: string): AsyncGenerator<AskEvent> {
  const response = await fetch("/api/ask", {
    method: "POST",
    body: JSON.stringify({ question }),
  });
  if (!response.ok || !response.body) {
    throw new Error(`The server answered with ${response.status}`);
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let unfinished = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      return;
    }
    const lines = (unfinished + value).split("\n");
    unfinished = lines.pop() ?? "";
    for (const line of lines) {
      yield JSON.parse(line);
    }
  }
}
