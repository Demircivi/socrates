import { average, type Metrics, measure } from "../eval/metrics";
import { type Question, QuestionKind, questions } from "../eval/questions";
import { searchByKeywords } from "../retrieval/keyword-search";
import type { Search } from "../retrieval/match";
import { search } from "../retrieval/search";
import { searchByVector } from "../retrieval/vector-search";

const LIMIT = 5;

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
    const matches = await search(question.question, LIMIT);
    const found = matches.map(({ documentId }) => documentId);
    const metrics = measure(found, question.documents);
    results.push({ question, metrics });
  }
  return results;
}

function printTable(results: Result[]): void {
  const byKind = Object.groupBy(results, ({ question }) => question.kind);
  const groups = Object.entries({ ...byKind, all: results });
  const rows = groups.map(([name, group]) => {
    const { hit, recall, reciprocalRank } = average(
      group.map(({ metrics }) => metrics),
    );
    const row = {
      questions: group.length,
      [`hit@${LIMIT}`]: hit.toFixed(2),
      [`recall@${LIMIT}`]: recall.toFixed(2),
      [`mrr@${LIMIT}`]: reciprocalRank.toFixed(2),
    };
    return [name, row];
  });
  console.table(Object.fromEntries(rows));
}

function printMisses(results: Result[]): void {
  const misses = results.filter(({ metrics }) => metrics.hit === 0);
  console.log(`${misses.length} questions without a right document:`);
  for (const { question } of misses) {
    console.log(`- ${question.question}`);
  }
}
