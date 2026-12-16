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

test("counts texts that are too long for the tokenizer", async () => {
  const countTokens = await loadTokenCounter();
  const line = "Update to V2.0 or later version";
  const tokensPerLine = countTokens(line) - 2;
  const lines = Array(50_000).fill(line);

  expect(countTokens(lines.join("\n"))).toBe(tokensPerLine * 50_000 + 2);
});
