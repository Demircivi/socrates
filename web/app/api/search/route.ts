import {
  type DocumentReference,
  referenceDocuments,
  search,
} from "@socrates/rag";
import { questionBody } from "../question";

const LIMIT = 5;

export interface SearchResult {
  readonly document: DocumentReference;
  /** The passage that matched, with the title and heading on its first line. */
  readonly text: string;
  readonly relevance: number;
}

/** The documents that fit a question best, without a language model. */
export async function POST(request: Request): Promise<Response> {
  const body = questionBody.safeParse(await request.json());
  if (!body.success) {
    return Response.json({ error: "A question is needed" }, { status: 400 });
  }
  const matches = await search(body.data.question, LIMIT);
  const ids = matches.map(({ documentId }) => documentId);
  const documents = await referenceDocuments(ids);
  const results: SearchResult[] = documents.flatMap((document) =>
    matches
      .filter(({ documentId }) => documentId === document.id)
      .map(({ text, relevance }) => ({ document, text, relevance })),
  );
  return Response.json(results);
}
