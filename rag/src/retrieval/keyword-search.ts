import { asc, desc, sql } from "drizzle-orm";
import { db } from "../storage/db";
import { chunks } from "../storage/schema";
import type { Match } from "./match";

/**
 * Finds documents that share words with the question (BM25): the rarer the word,
 * the more it counts. A document ranks by its best chunk.
 */
export async function searchByKeywords(
  question: string,
  limit: number,
): Promise<Match[]> {
  const matches = db
    .select({
      documentId: chunks.documentId,
      chunkId: sql<string>`${chunks.id}`.as("chunk_id"),
      text: chunks.text,
      score: sql<number>`pdb.score(${chunks.id})`.as("score"),
    })
    .from(chunks)
    .where(sql`${chunks.text} ||| ${question}`)
    .as("matches");
  const bestChunks = db
    .selectDistinctOn([matches.documentId])
    .from(matches)
    .orderBy(matches.documentId, desc(matches.score), asc(matches.chunkId))
    .as("best_chunks");
  return db
    .select({
      documentId: bestChunks.documentId,
      chunkId: bestChunks.chunkId,
      text: bestChunks.text,
    })
    .from(bestChunks)
    .orderBy(desc(bestChunks.score), asc(bestChunks.documentId))
    .limit(limit);
}
