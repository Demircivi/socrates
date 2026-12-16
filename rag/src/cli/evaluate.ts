import { average, type Metrics, measure } from "../eval/metrics";
import { type Question, QuestionKind, questions } from "../eval/questions";
import { searchByVector } from "../retrieval/vector-search";

const LIMIT = 5;

interface Result {
  readonly question: Question;
  readonly metrics: Metrics;
}

/** Asks every answerable question and prints how often the right document is found. */
export async function evaluate(): Promise<void> {
  const answerable = questions.filter(
    ({ kind }) => kind !== QuestionKind.Unanswerable,
  );
  const results: Result[] = [];
  for (const question of answerable) {
    const found = await searchByVector(question.question, LIMIT);
    const metrics = measure(found, question.documents);
    results.push({ question, metrics });
  }
  printTable(results);
  printMisses(results);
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
