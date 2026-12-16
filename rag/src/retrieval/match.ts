/** A found document, with the chunk that matches the question best. */
export interface Match {
  readonly documentId: string;
  readonly chunkId: string;
  readonly text: string;
}

/** A match the reranker has read. */
export interface RankedMatch extends Match {
  /**
   * How well the chunk answers the question, 0 to 1. A hint, not a filter: right
   * documents score as low as 0.001 when the question uses other words.
   */
  readonly relevance: number;
}

/** Finds at most `limit` documents for a question, each once, best first. */
export type Search = (question: string, limit: number) => Promise<Match[]>;
