import { eq, isNull, like } from "drizzle-orm";
import { type Document, linkedId } from "../models";
import { db } from "./db";
import { chunks, documents } from "./schema";

/**
 * Inserts the document, or replaces the stored one with the same id. Its old
 * chunks no longer match it, so they are deleted.
 */
export async function saveDocument(document: Document): Promise<void> {
  await db.transaction(async (transaction) => {
    await transaction
      .insert(documents)
      .values(document)
      .onConflictDoUpdate({ target: documents.id, set: document });
    await transaction.delete(chunks).where(eq(chunks.documentId, document.id));
  });
}

export async function loadDocument(id: string): Promise<Document> {
  const [document] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, id));
  if (!document) {
    throw new Error(`No stored document has the id ${id}`);
  }
  return document;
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

export async function idsWithoutChunks(): Promise<string[]> {
  const rows = await db
    .select({ id: documents.id })
    .from(documents)
    .leftJoin(chunks, eq(chunks.documentId, documents.id))
    .where(isNull(chunks.id))
    .orderBy(documents.id);
  return rows.map((row) => row.id);
}
