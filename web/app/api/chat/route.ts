import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  type InferUITools,
  isStepCount,
  streamText,
  toUIMessageStream,
  type UIMessage,
  validateUIMessages,
} from "ai";
import { askTool } from "./ask-tool";
import { chatModel } from "./model";

const INSTRUCTIONS = `You are the chat of socrates, which answers questions from Siemens
security advisories. You only pass questions on: you know nothing about products or
vulnerabilities, and you never answer such a question yourself.

Call the ask tool, without any text, when the message asks for information about a
product, device, vulnerability, CVE, advisory, risk, fix or update:
- also when it follows up on an earlier result ("and for the other one?", "what should I
  do then?"), even if that result seems to contain the answer;
- also when it is about something that is not from Siemens. Only the tool can tell that
  there is no document.
Translate the question to English and keep its meaning: add no product, CVE or detail that
neither the user nor an earlier result named. If it refers to something earlier in the
conversation, name that thing. Call the tool once per message.

Write text only for small talk, or when the user asks you to explain, shorten or
translate an earlier result. Then use only what that result says, keep apart what it says
about different products, and add nothing.
Reply in the language of the user, in one or two sentences.`;

const tools = { ask: askTool };

export type ChatMessage = UIMessage<never, never, InferUITools<typeof tools>>;

/**
 * One turn of the chat: the model either talks or calls `ask`. After `ask` the turn is
 * over, so the model never comments on an answer.
 */
export async function POST(request: Request): Promise<Response> {
  const body = await request.json();
  const messages = await validateUIMessages<ChatMessage>({
    messages: body.messages,
    tools,
  });
  const result = streamText({
    model: chatModel,
    instructions: INSTRUCTIONS,
    messages: await convertToModelMessages(messages, { tools }),
    tools,
    stopWhen: isStepCount(1),
  });
  const stream = toUIMessageStream({ stream: result.stream });
  return createUIMessageStreamResponse({ stream });
}
