/** The usual constant: the higher, the less the first positions stand out. */
const RANK_OFFSET = 60;

/**
 * Merges rankings into one (reciprocal rank fusion). Only positions count, so
 * searches whose scores are on different scales can be combined.
 */
export function fuseRankings(rankings: string[][]): string[] {
  const scores = new Map<string, number>();
  for (const ranking of rankings) {
    for (const [index, id] of ranking.entries()) {
      const score = scores.get(id) ?? 0;
      scores.set(id, score + 1 / (RANK_OFFSET + index + 1));
    }
  }
  return [...scores]
    .toSorted(([, scoreA], [, scoreB]) => scoreB - scoreA)
    .map(([id]) => id);
}
