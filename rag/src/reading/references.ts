import { inArray } from "drizzle-orm";
import { db } from "../storage/db";
import { documents } from "../storage/schema";

/** What a reader needs to find a document: for source lists. */
export interface DocumentReference {
  readonly id: string;
  readonly title: string;
  readonly url: string;
}

/** The references of these documents, in the same order; unknown ids are left out. */
export async function referenceDocuments(
  ids: string[],
): Promise<DocumentReference[]> {
  const rows = await db
    .select({
      id: documents.id,
      title: documents.title,
      url: documents.source,
    })
    .from(documents)
    .where(inArray(documents.id, ids));
  return rows.toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}
