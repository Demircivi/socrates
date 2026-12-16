import { asc, cosineDistance, min } from "drizzle-orm";
import { embed } from "../embedding/embedder";
import { db } from "../storage/db";
import { chunks } from "../storage/schema";

/** The ids of the documents whose closest chunk is nearest in meaning, best first. */
export async function searchByVector(
  question: string,
  limit: number,
): Promise<string[]> {
  const [vector] = await embed([question]);
  if (!vector) {
    throw new Error("No vector for the question");
  }
  const distance = min(cosineDistance(chunks.embedding, vector));
  const rows = await db
    .select({ documentId: chunks.documentId })
    .from(chunks)
    .groupBy(chunks.documentId)
    .orderBy(asc(distance), asc(chunks.documentId))
    .limit(limit);
  return rows.map((row) => row.documentId);
}
