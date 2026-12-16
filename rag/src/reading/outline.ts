import { type Section, splitSections } from "../chunking/sections";
import { loadTokenCounter } from "../chunking/tokens";
import { tryLoadDocument } from "../storage/documents";

/** What a document contains, to decide what to read. */
export interface Outline {
  readonly id: string;
  readonly title: string;
  readonly url: string;
  readonly updated: Date;
  /** The size of the whole text, as `readDocument` gives it. */
  readonly tokens: number;
  /** The text of the first section, which introduces the document. */
  readonly overview: string;
  readonly sections: SectionSize[];
}

export interface SectionSize {
  /** As `readSection` takes it. */
  readonly heading: string;
  readonly tokens: number;
}

/** Describes a document without its full text; undefined for an unknown id. */
export async function outlineDocument(
  id: string,
): Promise<Outline | undefined> {
  const document = await tryLoadDocument(id);
  if (!document) {
    return undefined;
  }
  const { title, source, updated, processedMarkdown } = document;
  const countTokens = await loadTokenCounter();
  const sections = splitSections(processedMarkdown);
  return {
    id,
    title,
    url: source,
    updated,
    tokens: countTokens(processedMarkdown),
    overview: sections[0]?.text ?? "",
    sections: await measureSections(sections),
  };
}

export async function measureSections(
  sections: Section[],
): Promise<SectionSize[]> {
  const countTokens = await loadTokenCounter();
  return sections.map(({ heading, text }) => ({
    heading,
    tokens: countTokens(text),
  }));
}
