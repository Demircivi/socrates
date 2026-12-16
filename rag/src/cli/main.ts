import { parseArgs } from "node:util";
import { z } from "zod";
import { ExpectedError } from "../errors";
import { siemens } from "../sources/siemens";
import type { Source } from "../sources/source";
import { closeDatabase } from "../storage/db";
import { buildIndex, rebuildIndex } from "./build-index";
import { evaluate } from "./evaluate";
import { ingest } from "./ingest";
import { printSearch } from "./print-search";

const USAGE = `Usage:
  pnpm rag ingest siemens      store new and changed documents
  pnpm rag index               chunk and embed documents that have no chunks yet
  pnpm rag index --force       render, chunk and embed every document again
  pnpm rag search "question"   find the documents that answer a question
  pnpm rag eval                measure the search on the eval questions`;

enum Command {
  Ingest = "ingest",
  Index = "index",
  Search = "search",
  Eval = "eval",
}

enum SourceName {
  Siemens = "siemens",
}

const SOURCES: Record<SourceName, Source> = {
  [SourceName.Siemens]: siemens,
};

const commandLine = z.union([
  z.tuple([z.literal(Command.Ingest), z.enum(SourceName)]),
  z.tuple([z.literal(Command.Index)]),
  z.tuple([z.literal(Command.Search), z.string()]),
  z.tuple([z.literal(Command.Eval)]),
]);

async function run(): Promise<void> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { force: { type: "boolean", default: false } },
  });
  const { data } = commandLine.safeParse(positionals);
  if (!data) {
    throw new ExpectedError(USAGE);
  }
  const [command, argument] = data;
  if (values.force && command !== Command.Index) {
    throw new ExpectedError(USAGE);
  }
  switch (command) {
    case Command.Ingest:
      return ingest(SOURCES[argument]);
    case Command.Index:
      return values.force ? rebuildIndex(siemens) : buildIndex();
    case Command.Search:
      return printSearch(argument);
    case Command.Eval:
      return evaluate();
  }
}

try {
  await run();
} catch (error) {
  console.error(error instanceof ExpectedError ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
