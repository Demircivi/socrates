import { parseArgs } from "node:util";
import { z } from "zod";
import { ExpectedError } from "../errors";
import { siemens } from "../sources/siemens";
import type { Source } from "../sources/source";
import { db } from "../storage/db";
import { ingest } from "./ingest";

const USAGE = "Usage: pnpm rag ingest siemens";

enum Command {
  Ingest = "ingest",
}

enum SourceName {
  Siemens = "siemens",
}

const SOURCES: Record<SourceName, Source> = {
  [SourceName.Siemens]: siemens,
};

const commandLine = z.tuple([z.enum(Command), z.enum(SourceName)]);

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
