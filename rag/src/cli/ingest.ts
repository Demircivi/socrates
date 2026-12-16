import type { Source } from "../sources/source";
import { saveDocument, updatedTimes } from "../storage/documents";

/**
 * Stores every new or changed document of a source.
 *
 * Each one is stored as soon as it arrives, so an interrupted run loses nothing
 * and the next one continues with what is missing.
 */
export async function ingest(source: Source): Promise<void> {
  const known = await updatedTimes(source.idPrefix);
  let added = 0;
  let updated = 0;
  for await (const raw of source.fetch(known)) {
    const document = source.render(raw);
    await saveDocument(document);
    if (known.has(document.id)) {
      updated++;
      console.log(`updated ${document.id}`);
    } else {
      added++;
      console.log(`added ${document.id}`);
    }
  }
  console.log(`${added} added, ${updated} updated`);
  if (added + updated > 0) {
    console.log("Next: pnpm rag index, to make them searchable");
  }
}
