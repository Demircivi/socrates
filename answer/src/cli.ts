import { GraphRecursionError } from "@langchain/langgraph";
import { closeDatabase } from "@socrates/rag";
import { type Answer, ask, type ToolCall } from "./agent";
import { AnswerStatus } from "./review-answer";

const USAGE = 'Usage: pnpm answer "question"';

async function run(): Promise<void> {
  const question = process.argv[2];
  if (!question) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const answer = await ask(question, printToolCall);
  printAnswer(answer);
}

const NO_ANSWER: Record<
  Exclude<AnswerStatus, AnswerStatus.Answered>,
  string
> = {
  [AnswerStatus.NotInDocuments]: "The documents do not say it.",
  [AnswerStatus.NotInCorpus]: "There is no document about it.",
};

/** The claims with the numbers of their documents, then the documents. */
function printAnswer({ status, claims, documents }: Answer): void {
  const lines =
    status === AnswerStatus.Answered
      ? claims.map(({ text, document }) => {
          const number = documents.findIndex(({ id }) => id === document) + 1;
          return `${text} [${number}]`;
        })
      : [NO_ANSWER[status]];
  const sources = documents.map(({ title, url }, index) => {
    const number = index + 1;
    return `[${number}] ${title}\n    ${url}`;
  });
  const sourceList = sources.length > 0 ? ["", "Sources:", ...sources] : [];
  const output = ["", ...lines, ...sourceList].join("\n");
  console.log(output);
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
