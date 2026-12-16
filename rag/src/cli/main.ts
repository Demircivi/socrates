import { parseArgs } from "node:util";
import { z } from "zod";
import { ExpectedError } from "../errors";
import { siemens } from "../sources/siemens";
import type { Source } from "../sources/source";
import { db } from "../storage/db";
import { buildIndex } from "./build-index";
import { evaluate } from "./evaluate";
import { ingest } from "./ingest";

const USAGE = `Usage:
  pnpm rag ingest siemens   store new and changed documents
  pnpm rag index            chunk and embed documents that have no chunks yet
  pnpm rag eval             measure the search on the eval questions`;

enum Command {
  Ingest = "ingest",
  Index = "index",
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
  z.tuple([z.literal(Command.Eval)]),
]);

async function run(): Promise<void> {
  const { positionals } = parseArgs({ allowPositionals: true });
  const { data } = commandLine.safeParse(positionals);
  if (!data) {
    throw new ExpectedError(USAGE);
  }
  const [command, sourceName] = data;
  switch (command) {
    case Command.Ingest:
      return ingest(SOURCES[sourceName]);
    case Command.Index:
      return buildIndex();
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
  await db.$client.end();
}
