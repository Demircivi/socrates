/** Gives the ids of at most `limit` documents for a question, best first. */
export type Search = (question: string, limit: number) => Promise<string[]>;
