import { customType, pgSchema, text, timestamp } from "drizzle-orm/pg-core";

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
