import { GraphRecursionError } from "@langchain/langgraph";
import { closeDatabase } from "@socrates/rag";
import { ask } from "./agent";

const USAGE = 'Usage: pnpm answer "question"';

async function run(): Promise<void> {
  const question = process.argv[2];
  if (!question) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const { status, text, documents } = await ask(question);
  const sources = documents.join(", ") || "none";
  console.log(`\n${text}\n`);
  console.log(`status:    ${status}`);
  console.log(`documents: ${sources}`);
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
