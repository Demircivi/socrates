import { expect, test } from "vitest";
import { loadTokenCounter } from "../../src/chunking/tokens";

const DOWNLOAD_TIMEOUT_MS = 120_000;

test(
  "counts like the bge-m3 tokenizer, special tokens included",
  async () => {
    const countTokens = await loadTokenCounter();

    expect(countTokens("")).toBe(2);
    expect(countTokens("Hello world")).toBe(4);
    expect(countTokens("Güvenlik açığı bellek sızdırıyor")).toBe(11);
  },
  DOWNLOAD_TIMEOUT_MS,
);
