import { scoreRelevance } from "../model-client";
import { searchByKeywords } from "./keyword-search";
import type { Match, RankedMatch } from "./match";
import { searchByVector } from "./vector-search";

/** How many documents each search contributes. */
const CANDIDATES = 20;

/**
 * The search to use: collects candidates by meaning and by words, then lets the
 * reranker put them in order.
 */
export async function search(
  question: string,
  limit: number,
): Promise<RankedMatch[]> {
  const [byVector, byKeywords] = await Promise.all([
    searchByVector(question, CANDIDATES),
    searchByKeywords(question, CANDIDATES),
  ]);
  const candidates = uniqueBy("chunkId", [...byVector, ...byKeywords]);
  const ranked = await rerank(question, candidates);
  return uniqueBy("documentId", ranked).slice(0, limit);
}

async function rerank(
  question: string,
  matches: Match[],
): Promise<RankedMatch[]> {
  if (matches.length === 0) {
    return [];
  }
  const texts = matches.map(({ text }) => text);
  const scores = await scoreRelevance(question, texts);
  return matches
    .map((match, index) => ({ ...match, relevance: scores[index] ?? 0 }))
    .toSorted((a, b) => b.relevance - a.relevance);
}

/** Keeps the first match for each value of `key`. */
function uniqueBy<M extends Match>(
  key: "chunkId" | "documentId",
  matches: M[],
): M[] {
  const seen = new Set<string>();
  return matches.filter((match) => {
    const isNew = !seen.has(match[key]);
    seen.add(match[key]);
    return isNew;
  });
}
