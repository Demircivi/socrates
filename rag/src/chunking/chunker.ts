import { type Chunk, type Document, linkedId } from "../models";
import { splitSections } from "./sections";
import { splitText } from "./split";
import type { TokenCounter } from "./tokens";

const MAX_TOKENS = 512;

/**
 * Cuts a document into chunks, first by heading, then by size.
 *
 * Every chunk starts with "<title> | <heading>", so it makes sense on its own;
 * that header counts toward `maxTokens`.
 */
export function chunkDocument(
  document: Document,
  countTokens: TokenCounter,
  maxTokens: number = MAX_TOKENS,
): Chunk[] {
  const sections = splitSections(document.processedMarkdown);
  const contents = sections.flatMap(({ heading, text }) => {
    const header = heading ? `${document.title} | ${heading}` : document.title;
    const budget = maxTokens - countTokens(header);
    const pieces = splitText(text, budget, countTokens);
    return pieces.map((piece) => ({ heading, text: `${header}\n${piece}` }));
  });
  return contents.map((content, ordinal) => ({
    id: linkedId(document.id, ordinal),
    documentId: document.id,
    ordinal,
    ...content,
  }));
}
