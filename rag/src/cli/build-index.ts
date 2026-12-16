import { chunkDocument } from "../chunking/chunker";
import { loadTokenCounter } from "../chunking/tokens";
import { embed } from "../model-client";
import { type Chunk, type Document, linkedId } from "../models";
import type { Source } from "../sources/source";
import { replaceChunks } from "../storage/chunks";
import {
  idsWithoutChunks,
  saveDocument,
  tryLoadDocument,
  updatedTimes,
} from "../storage/documents";

/**
 * Chunks, embeds and stores every document that has no chunks yet.
 *
 * Works one document at a time, so the next run continues an interrupted one.
 */
export async function buildIndex(): Promise<void> {
  const ids = await idsWithoutChunks();
  await indexDocuments(ids, tryLoadDocument);
}

/**
 * Renders every stored document of a source again from its raw bytes and indexes it.
 * For when rendering or chunking has changed.
 *
 * The old chunks of a document stay until its turn, so the search keeps working.
 */
export async function rebuildIndex(source: Source): Promise<void> {
  const stored = await updatedTimes(source.idPrefix);
  const ids = [...stored.keys()];
  await indexDocuments(ids, (id) => tryRenderAgain(id, source));
}

async function tryRenderAgain(
  id: string,
  source: Source,
): Promise<Document | undefined> {
  const stored = await tryLoadDocument(id);
  if (!stored) {
    return undefined;
  }
  const document = source.render(stored.raw);
  await saveDocument(document);
  return document;
}

async function indexDocuments(
  ids: string[],
  tryLoad: (id: string) => Promise<Document | undefined>,
): Promise<void> {
  const countTokens = await loadTokenCounter();
  for (const [position, id] of ids.entries()) {
    const document = await tryLoad(id);
    if (!document) {
      continue; // deleted since the ids were listed
    }
    const texts = chunkDocument(document, countTokens);
    const vectors = await embed(texts);
    const chunks = combine(id, texts, vectors);
    await replaceChunks(id, chunks);
    const done = position + 1;
    console.log(`${done}/${ids.length} ${id}: ${chunks.length} chunks`);
  }
  console.log(`${ids.length} documents indexed`);
}

/** The chunks of one document: each text with the vector at the same position. */
function combine(
  documentId: string,
  texts: string[],
  vectors: number[][],
): Chunk[] {
  return texts.map((text, ordinal) => {
    const embedding = vectors[ordinal];
    if (!embedding) {
      throw new Error(`No vector for chunk ${ordinal} of ${documentId}`);
    }
    const id = linkedId(documentId, ordinal);
    return { id, documentId, ordinal, text, embedding };
  });
}
