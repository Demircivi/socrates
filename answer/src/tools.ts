import { type StructuredToolInterface, tool } from "@langchain/core/tools";
import {
  findDocumentsMentioning,
  outlineDocument,
  readDocument,
  readSection,
  search,
} from "@socrates/rag";
import { z } from "zod";

const SEARCH_LIMIT = 5;

const id = z
  .string()
  .describe('Document id as a tool returned it: "siemens:SSA-100665".');

/**
 * What a tool gives back: the text for the model, and the ids of the documents an
 * answer may now be based on. The model does not see the ids; they stay with the
 * message, so the agent knows what was really read.
 */
type ToolResult = [content: string, sources: string[]];

function result(content: unknown, sources: string[] = []): ToolResult {
  return [JSON.stringify(content), sources];
}

function unknownId(id: string): ToolResult {
  return result(`No document has the id ${id}`);
}

const searchTool = tool(
  async ({ question }) => {
    const matches = await search(question, SEARCH_LIMIT);
    // Only the order, not the relevance: a low one does not mean irrelevant.
    const passages = matches.map(({ documentId, text }) => ({
      id: documentId,
      text,
    }));
    return result(passages);
  },
  {
    name: "search",
    description:
      "Finds the documents that fit a question, best first, each with the passage that matched. Always returns something, even when no document has the answer.",
    schema: z.object({
      question: z.string().describe("What to look for, in English."),
    }),
    responseFormat: "content_and_artifact",
  },
);

const findDocumentsMentioningTool = tool(
  async ({ identifier }) => {
    const ids = await findDocumentsMentioning(identifier);
    // An exact lookup proves the mention; the documents need not be read for it.
    return result(ids, ids);
  },
  {
    name: "findDocumentsMentioning",
    description:
      "Finds every document that mentions a CVE or advisory id. Exact and complete: an empty list means no stored document mentions it. Use this instead of search when you have an id.",
    schema: z.object({
      identifier: z.string().describe("One CVE or advisory id."),
    }),
    responseFormat: "content_and_artifact",
  },
);

const outlineDocumentTool = tool(
  async ({ id }) => {
    const outline = await outlineDocument(id);
    return outline ? result(outline) : unknownId(id);
  },
  {
    name: "outlineDocument",
    description:
      "Shows what a document contains: title, date, overview, and its sections with their size in tokens.",
    schema: z.object({ id }),
    responseFormat: "content_and_artifact",
  },
);

const readDocumentTool = tool(
  async ({ id }) => {
    const text = await readDocument(id);
    return text === undefined ? unknownId(id) : result(text, [id]);
  },
  {
    name: "readDocument",
    description:
      "Gives the full text of a document. Refuses long ones: read their sections instead.",
    schema: z.object({ id }),
    responseFormat: "content_and_artifact",
  },
);

const readSectionTool = tool(
  async ({ id, heading }) => {
    const section = await readSection(id, heading);
    if (!section) {
      return unknownId(id);
    }
    return section.found ? result(section.text, [id]) : result(section);
  },
  {
    name: "readSection",
    description: "Gives the full text of one section of a document.",
    schema: z.object({
      id,
      heading: z.string().describe("As outlineDocument gives it."),
    }),
    responseFormat: "content_and_artifact",
  },
);

/** Everything the model can do. */
export const tools: StructuredToolInterface[] = [
  searchTool,
  findDocumentsMentioningTool,
  outlineDocumentTool,
  readDocumentTool,
  readSectionTool,
];
