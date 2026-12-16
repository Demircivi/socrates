import { fuseRankings } from "./fusion";
import { searchByKeywords } from "./keyword-search";
import { searchByVector } from "./vector-search";

/** How many documents each search contributes before they are merged. */
const CANDIDATES = 50;

/** Finds documents by meaning and by words, and merges the two rankings. */
export async function searchHybrid(
  question: string,
  limit: number,
): Promise<string[]> {
  const rankings = await Promise.all([
    searchByVector(question, CANDIDATES),
    searchByKeywords(question, CANDIDATES),
  ]);
  const fused = fuseRankings(rankings);
  return fused.slice(0, limit);
}
