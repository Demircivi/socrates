import { referenceDocuments, search } from "@socrates/rag";
import { questionBody } from "../question";

const LIMIT = 5;

/** The documents that fit a question best, without a language model. */
export async function POST(request: Request): Promise<Response> {
  const body = questionBody.safeParse(await request.json());
  if (!body.success) {
    return Response.json({ error: "A question is needed" }, { status: 400 });
  }
  const matches = await search(body.data.question, LIMIT);
  const ids = matches.map(({ documentId }) => documentId);
  const documents = await referenceDocuments(ids);
  const results = matches.map(({ documentId, text, relevance }) => ({
    document: documents.find(({ id }) => id === documentId),
    text,
    relevance,
  }));
  return Response.json(results);
}
