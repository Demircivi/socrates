import { eq } from "drizzle-orm";
import type { Chunk } from "../models";
import { db } from "./db";
import { chunks } from "./schema";

/** Stores a document's chunks in place of the ones it had, all or nothing. */
export async function replaceChunks(
  documentId: string,
  newChunks: Chunk[],
): Promise<void> {
  await db.transaction(async (transaction) => {
    await transaction.delete(chunks).where(eq(chunks.documentId, documentId));
    if (newChunks.length > 0) {
      await transaction.insert(chunks).values(newChunks);
    }
  });
}
