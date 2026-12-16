import type { TokenCounter } from "./tokens";

/** Where a text may be cut, best place first. */
enum Separator {
  Paragraph = "\n\n",
  Line = "\n",
  Sentence = ". ",
  Word = " ",
}

const SEPARATORS = Object.values(Separator);

/** The tokenizer is slow on long texts and crashes on huge ones; these never fit. */
const MAX_COUNTABLE_CHARS = 20_000;

/**
 * Cuts a text into pieces of at most `maxTokens`, at the best separator that
 * works. Pieces are filled greedily: as much as fits, then the next piece. A
 * single word that is too long stays whole.
 */
export function splitText(
  text: string,
  maxTokens: number,
  countTokens: TokenCounter,
): string[] {
  function fits(candidate: string): boolean {
    return (
      candidate.length <= MAX_COUNTABLE_CHARS &&
      countTokens(candidate) <= maxTokens
    );
  }

  function split(
    part: string,
    [separator, ...finerSeparators]: Separator[],
  ): string[] {
    if (separator === undefined || fits(part)) {
      return [part];
    }
    const units = part
      .split(separator)
      .flatMap((unit) => split(unit, finerSeparators));
    return pack(units, separator);
  }

  function pack(units: string[], separator: Separator): string[] {
    const pieces: string[] = [];
    let current = "";
    for (const unit of units) {
      const extended = current ? `${current}${separator}${unit}` : unit;
      if (current && !fits(extended)) {
        pieces.push(current);
        current = unit;
      } else {
        current = extended;
      }
    }
    pieces.push(current);
    return pieces;
  }

  return split(text, SEPARATORS);
}
