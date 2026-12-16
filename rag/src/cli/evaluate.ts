import { average, type Metrics, measure } from "../eval/metrics";
import { type Question, QuestionKind, questions } from "../eval/questions";
import { searchByKeywords } from "../retrieval/keyword-search";
import type { Search } from "../retrieval/match";
import { search } from "../retrieval/search";
import { searchByVector } from "../retrieval/vector-search";

/** How many documents a reader would look at. */
const LIMIT = 5;
/** Coverage questions have more right documents than that. */
const COVERAGE_LIMIT = 20;

const SEARCHES: Record<string, Search> = {
  vector: searchByVector,
  keywords: searchByKeywords,
  reranked: search,
};

interface Result {
  readonly question: Question;
  readonly metrics: Metrics;
}

/** Measures every search on the answerable questions and prints the results. */
export async function evaluate(): Promise<void> {
  for (const [name, search] of Object.entries(SEARCHES)) {
    const results = await askAll(search);
    console.log(`\n${name}`);
    printTable(results);
    printMisses(results);
  }
}

async function askAll(search: Search): Promise<Result[]> {
  const answerable = questions.filter(
    ({ kind }) => kind !== QuestionKind.Unanswerable,
  );
  const results: Result[] = [];
  for (const question of answerable) {
    const limit = limitOf(question.kind);
    const matches = await search(question.question, limit);
    const found = matches.map(({ documentId }) => documentId);
    const metrics = measure(found, question.documents);
    results.push({ question, metrics });
  }
  return results;
}

function limitOf(kind: QuestionKind): number {
  return kind === QuestionKind.ProductCoverage ? COVERAGE_LIMIT : LIMIT;
}

function printTable(results: Result[]): void {
  const byKind = Map.groupBy(results, ({ question }) => question.kind);
  const rows = [...byKind].map(([kind, group]) =>
    tableRow(kind, limitOf(kind), group),
  );
  const withSameLimit = results.filter(
    ({ question }) => limitOf(question.kind) === LIMIT,
  );
  rows.push(tableRow("all", LIMIT, withSameLimit));
  console.table(Object.fromEntries(rows));
}

/** One row, e.g. "semantic @5", with the averages of its questions. */
function tableRow(name: string, limit: number, results: Result[]) {
  const metrics = results.map((result) => result.metrics);
  const { hit, recall, reciprocalRank } = average(metrics);
  const row = {
    questions: results.length,
    hit: hit.toFixed(2),
    recall: recall.toFixed(2),
    mrr: reciprocalRank.toFixed(2),
  };
  return [`${name} @${limit}`, row] as const;
}

function printMisses(results: Result[]): void {
  const misses = results.filter(({ metrics }) => metrics.hit === 0);
  console.log(`${misses.length} questions without a right document:`);
  for (const { question } of misses) {
    console.log(`- ${question.question}`);
  }
}
