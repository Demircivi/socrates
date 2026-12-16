/** A source document: its raw bytes and the markdown rendered from them. */
export interface Document {
  /** "<source>:<external id>", e.g. "siemens:SSA-100665" */
  readonly id: string;
  readonly title: string;
  /** How to reach the original: a URL or a file path. */
  readonly source: string;
  /** A source without dates passes the fetch time. */
  readonly updated: Date;
  /** Exactly as fetched; the source of truth. */
  readonly raw: Uint8Array;
  /** Rendered from `raw`; can be rendered again at any time. */
  readonly processedMarkdown: string;
}

/** A piece of one document's markdown: the unit that is embedded and retrieved. */
export interface Chunk {
  /** "<document id>:<ordinal>", e.g. "siemens:SSA-100665:12" */
  readonly id: string;
  readonly documentId: string;
  /** Position within the document. */
  readonly ordinal: number;
  /** Heading path it sits under, e.g. "CVE-2026-136161". */
  readonly heading: string;
  readonly text: string;
}

/** Builds every id: linkedId("siemens", "SSA-1") is "siemens:SSA-1". */
export function linkedId(parentId: string, child: string | number): string {
  return `${parentId}:${child}`;
}
