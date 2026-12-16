import type { Document } from "../models";

/** Where documents come from, e.g. Siemens advisories. */
export interface Source {
  /** First part of the source's document ids: "siemens" in "siemens:SSA-1". */
  readonly idPrefix: string;
  /** Yields every new or changed document; `known` maps ids to stored `updated`. */
  fetch(known: ReadonlyMap<string, Date>): AsyncIterable<Uint8Array>;
  /** Turns one fetched document into a `Document`, without network. */
  render(raw: Uint8Array): Document;
}
