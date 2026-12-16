import { splitSections } from "../chunking/sections";
import { loadTokenCounter } from "../chunking/tokens";
import { ExpectedError } from "../errors";
import { tryLoadDocument } from "../storage/documents";
import { measureSections, type SectionSize } from "./outline";

const MAX_TOKENS = 8_000;

/**
 * The full text of a document; undefined for an unknown id. A document of more than
 * `maxTokens` is refused instead of cut: a reader would not notice the missing part.
 */
export async function readDocument(
  id: string,
  maxTokens: number = MAX_TOKENS,
): Promise<string | undefined> {
  const document = await tryLoadDocument(id);
  if (!document) {
    return undefined;
  }
  const countTokens = await loadTokenCounter();
  const tokens = countTokens(document.processedMarkdown);
  if (tokens > maxTokens) {
    throw new ExpectedError(
      `${id} has ${tokens} tokens, more than the limit of ${maxTokens}. ` +
        "Use outlineDocument to see its sections and readSection to read one.",
    );
  }
  return document.processedMarkdown;
}

export type SectionResult =
  | { readonly found: true; readonly text: string }
  /** No section has this heading; these are the ones there are. */
  | { readonly found: false; readonly sections: SectionSize[] };

/**
 * The full text of one section, however long; undefined for an unknown id. The
 * heading is the one `outlineDocument` gives.
 */
export async function readSection(
  id: string,
  heading: string,
): Promise<SectionResult | undefined> {
  const document = await tryLoadDocument(id);
  if (!document) {
    return undefined;
  }
  const sections = splitSections(document.processedMarkdown);
  const section = sections.find((candidate) => candidate.heading === heading);
  if (section) {
    return { found: true, text: section.text };
  }
  return { found: false, sections: await measureSections(sections) };
}
