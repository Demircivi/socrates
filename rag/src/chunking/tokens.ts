import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Tokenizer } from "@huggingface/tokenizers";

const MODEL = "BAAI/bge-m3";
/** Pinned, so the same text always has the same number of tokens. */
const REVISION = "5617a9f61b028005a4858fdac845db406aefb181";
const FILES_URL = `https://huggingface.co/${MODEL}/resolve/${REVISION}`;
// Not import.meta.dirname: it is empty when Next.js bundles this file.
const HERE = dirname(fileURLToPath(import.meta.url));
const CACHE = join(HERE, "../../.cache/bge-m3", REVISION);

/** The model puts one before and one after every text. */
const SPECIAL_TOKENS = 2;
const MAX_PART_LENGTH = 50_000;

/** Counts the tokens of a text, special tokens included. */
export type TokenCounter = (text: string) => number;

/**
 * Loads the bge-m3 tokenizer; the first call ever downloads it (16 MB).
 *
 * Chunk sizes are always measured with this tokenizer, so chunks stay the same
 * when the embedding model changes.
 */
export function loadTokenCounter(): Promise<TokenCounter> {
  loading ??= createTokenCounter();
  return loading;
}

/** Loaded once per process, when it is first needed. */
let loading: Promise<TokenCounter> | undefined;

async function createTokenCounter(): Promise<TokenCounter> {
  const [definition, config] = await Promise.all([
    readCachedJson("tokenizer.json"),
    readCachedJson("tokenizer_config.json"),
  ]);
  const tokenizer = new Tokenizer(definition, config);
  return (text) => {
    const counts = splitLongText(text).map(
      (part) => tokenizer.encode(part).ids.length - SPECIAL_TOKENS,
    );
    return counts.reduce((sum, count) => sum + count, SPECIAL_TOKENS);
  };
}

/**
 * Groups of whole lines, because the tokenizer crashes on very long texts. Their
 * counts add up to the count of the whole text, at most 5 tokens off in 300,000.
 */
function splitLongText(text: string): string[] {
  if (text.length <= MAX_PART_LENGTH) {
    return [text];
  }
  const parts: string[][] = [[]];
  let length = 0;
  for (const line of text.split("\n")) {
    if (length > 0 && length + line.length > MAX_PART_LENGTH) {
      parts.push([]);
      length = 0;
    }
    parts.at(-1)?.push(line);
    length += line.length + 1;
  }
  return parts.map((lines) => lines.join("\n"));
}

async function readCachedJson(name: string): Promise<object> {
  const path = join(CACHE, name);
  if (!existsSync(path)) {
    const url = `${FILES_URL}/${name}`;
    await downloadFile(url, path);
  }
  const text = await readFile(path, "utf8");
  return JSON.parse(text);
}

/** Writes to a temporary name first, so an interrupted download leaves no file. */
async function downloadFile(url: string, path: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download failed with ${response.status}: ${url}`);
  }
  const content = await response.bytes();
  const partialPath = `${path}.partial`;
  await mkdir(CACHE, { recursive: true });
  await writeFile(partialPath, content);
  await rename(partialPath, path);
}
