/** What other packages may use. */
export {
  type Outline,
  outlineDocument,
  type SectionSize,
} from "./reading/outline";
export {
  readDocument,
  readSection,
  type SectionResult,
} from "./reading/read";
export {
  type DocumentReference,
  referenceDocuments,
} from "./reading/references";
export type { RankedMatch } from "./retrieval/match";
export { findDocumentsMentioning } from "./retrieval/mentions";
export { search } from "./retrieval/search";
export { closeDatabase } from "./storage/db";
