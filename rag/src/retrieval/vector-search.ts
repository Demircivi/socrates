import { asc, cosineDistance, sql } from "drizzle-orm";
import { embed } from "../model-client";
import { db } from "../storage/db";
import { chunks } from "../storage/schema";
import type { Match } from "./match";

/** Finds the documents whose closest chunk is nearest in meaning. */
export async function searchByVector(
  question: string,
  limit: number,
): Promise<Match[]> {
  const [vector] = await embed([question]);
  if (!vector) {
    throw new Error("No vector for the question");
  }
  const distance = cosineDistance(chunks.embedding, vector);
  const bestChunks = db
    .selectDistinctOn([chunks.documentId], {
      documentId: chunks.documentId,
      chunkId: sql<string>`${chunks.id}`.as("chunk_id"),
      text: chunks.text,
      distance: sql<number>`${distance}`.as("distance"),
    })
    .from(chunks)
    .orderBy(chunks.documentId, asc(distance))
    .as("best_chunks");
  return db
    .select({
      documentId: bestChunks.documentId,
      chunkId: bestChunks.chunkId,
      text: bestChunks.text,
    })
    .from(bestChunks)
    .orderBy(asc(bestChunks.distance), asc(bestChunks.documentId))
    .limit(limit);
}
