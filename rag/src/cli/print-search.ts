import { search } from "../retrieval/search";

const LIMIT = 5;
const PREVIEW_LENGTH = 300;

/** Prints the documents found for a question, each with its best chunk. */
export async function printSearch(question: string): Promise<void> {
  const matches = await search(question, LIMIT);
  for (const [index, { chunkId, text, relevance }] of matches.entries()) {
    const position = index + 1;
    const [header, ...lines] = text.split("\n");
    const content = lines.join(" ").replace(/\s+/g, " ").trim();
    const preview = content.slice(0, PREVIEW_LENGTH);
    const score = relevance.toFixed(3);
    console.log(`\n${position}. ${header}`);
    console.log(`   ${chunkId}, relevance ${score}`);
    console.log(`   ${preview}`);
  }
  console.log(`\n${matches.length} documents found`);
}
