import { GraphRecursionError } from "@langchain/langgraph";
import { closeDatabase } from "@socrates/rag";
import { ask, type ToolCall } from "./agent";

const USAGE = 'Usage: pnpm answer "question"';

async function run(): Promise<void> {
  const question = process.argv[2];
  if (!question) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const { status, text, documents } = await ask(question, printToolCall);
  const sources = documents.join(", ") || "none";
  console.log(`\n${text}\n`);
  console.log(`status:    ${status}`);
  console.log(`documents: ${sources}`);
}

/** On stderr, so that only the answer goes to stdout. */
function printToolCall({ name, args }: ToolCall): void {
  const values = Object.values(args).join(", ");
  console.error(`- ${name}: ${values}`);
}

try {
  await run();
} catch (error) {
  const gaveUp = error instanceof GraphRecursionError;
  console.error(gaveUp ? "The model did not come to an answer." : error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
