import { like } from "drizzle-orm";
import { type Document, linkedId } from "../models";
import { db } from "./db";
import { documents } from "./schema";

/** Inserts the document, or replaces the stored one with the same id. */
export async function saveDocument(document: Document): Promise<void> {
  await db
    .insert(documents)
    .values(document)
    .onConflictDoUpdate({ target: documents.id, set: document });
}

/** The stored `updated` of every document whose id starts with this prefix. */
export async function updatedTimes(
  idPrefix: string,
): Promise<Map<string, Date>> {
  const pattern = linkedId(idPrefix, "%");
  const rows = await db
    .select({ id: documents.id, updated: documents.updated })
    .from(documents)
    .where(like(documents.id, pattern));
  return new Map(rows.map((row) => [row.id, row.updated]));
}
