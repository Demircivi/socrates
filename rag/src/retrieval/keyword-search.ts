import { asc, desc, max, sql } from "drizzle-orm";
import { db } from "../storage/db";
import { chunks } from "../storage/schema";

/**
 * Finds documents that share words with the question (BM25): the rarer the word,
 * the more it counts. A document ranks by its best chunk.
 */
export async function searchByKeywords(
  question: string,
  limit: number,
): Promise<string[]> {
  const matches = db
    .select({
      documentId: chunks.documentId,
      score: sql<number>`pdb.score(${chunks.id})`.as("score"),
    })
    .from(chunks)
    .where(sql`${chunks.text} ||| ${question}`)
    .as("matches");
  const rows = await db
    .select({ documentId: matches.documentId })
    .from(matches)
    .groupBy(matches.documentId)
    .orderBy(desc(max(matches.score)), asc(matches.documentId))
    .limit(limit);
  return rows.map((row) => row.documentId);
}
