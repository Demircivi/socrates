/** A found document, with the chunk that matches the question best. */
export interface Match {
  readonly documentId: string;
  readonly chunkId: string;
  readonly text: string;
}

/** Finds at most `limit` documents for a question, each once, best first. */
export type Search = (question: string, limit: number) => Promise<Match[]>;
