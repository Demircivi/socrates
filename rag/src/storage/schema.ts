import { sql } from "drizzle-orm";
import {
  customType,
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  unique,
  vector,
} from "drizzle-orm/pg-core";
import { EMBEDDING_DIMENSIONS } from "../models";

const bytea = customType<{ data: Uint8Array }>({
  dataType: () => "bytea",
});

// Not exported: drizzle-kit would add CREATE SCHEMA to the migration, but the
// migrator has already created the schema for its own table.
const rag = pgSchema("rag");

export const documents = rag.table("documents", {
  id: text().primaryKey(),
  title: text().notNull(),
  source: text().notNull(),
  updated: timestamp({ withTimezone: true }).notNull(),
  raw: bytea().notNull(),
  processedMarkdown: text("processed_markdown").notNull(),
});

export const chunks = rag.table(
  "chunks",
  {
    id: text().primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    ordinal: integer().notNull(),
    text: text().notNull(),
    embedding: vector({ dimensions: EMBEDDING_DIMENSIONS }).notNull(),
  },
  (table) => [
    unique().on(table.documentId, table.ordinal),
    // Keyword search. Splits "CVE-2025-39844" into "cve", "2025" and "39844".
    index("chunks_text_bm25")
      .using("bm25", table.id, sql`(${table.text}::pdb.unicode_words)`)
      .with({ key_field: "'id'" }),
  ],
);
