import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Tokenizer } from "@huggingface/tokenizers";

const MODEL = "BAAI/bge-m3";
/** Pinned, so the same text always has the same number of tokens. */
const REVISION = "5617a9f61b028005a4858fdac845db406aefb181";
const FILES_URL = `https://huggingface.co/${MODEL}/resolve/${REVISION}`;
const CACHE = join(import.meta.dirname, "../../.cache/bge-m3", REVISION);

/** Counts the tokens of a text, special tokens included. */
export type TokenCounter = (text: string) => number;

/**
 * Loads the bge-m3 tokenizer; the first call ever downloads it (16 MB).
 *
 * Chunk sizes are always measured with this tokenizer, so chunks stay the same
 * when the embedding model changes.
 */
export async function loadTokenCounter(): Promise<TokenCounter> {
  const [definition, config] = await Promise.all([
    readCachedJson("tokenizer.json"),
    readCachedJson("tokenizer_config.json"),
  ]);
  const tokenizer = new Tokenizer(definition, config);
  return (text) => tokenizer.encode(text).ids.length;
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
