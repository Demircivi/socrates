/** How well one search, or a group of them, found the right documents. */
export interface Metrics {
  /** 1 when at least one right document was found. */
  readonly hit: number;
  /** The share of the right documents that was found. */
  readonly recall: number;
  /** 1 / position of the first right document; 0 when none was found. */
  readonly reciprocalRank: number;
}

export function measure(found: string[], right: string[]): Metrics {
  const firstRight = found.findIndex((id) => right.includes(id));
  const foundRight = right.filter((id) => found.includes(id));
  const isHit = firstRight !== -1;
  return {
    hit: isHit ? 1 : 0,
    recall: foundRight.length / right.length,
    reciprocalRank: isHit ? 1 / (firstRight + 1) : 0,
  };
}

export function average(metrics: Metrics[]): Metrics {
  function mean(key: keyof Metrics): number {
    const total = metrics.reduce((sum, metric) => sum + metric[key], 0);
    return total / metrics.length;
  }
  return {
    hit: mean("hit"),
    recall: mean("recall"),
    reciprocalRank: mean("reciprocalRank"),
  };
}
