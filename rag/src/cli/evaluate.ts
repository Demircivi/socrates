import { execFile } from "node:child_process";
import { appendFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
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

const RESULTS_FILE = join(import.meta.dirname, "../../eval-results.jsonl");
const runFile = promisify(execFile);

interface Row {
  readonly questions: number;
  readonly hit: number;
  readonly recall: number;
  readonly mrr: number;
}

type Table = Record<string, Row>;

interface Result {
  readonly question: Question;
  readonly metrics: Metrics;
}

/** Measures every search, prints the results and adds them to the results file. */
export async function evaluate(): Promise<void> {
  // Read before the results file changes, which would make the commit "-dirty".
  const commit = await currentCommit();
  for (const [name, search] of Object.entries(SEARCHES)) {
    const results = await askAll(search);
    const table = summarize(results);
    console.log(`\n${name}`);
    console.table(table);
    printMisses(results);
    await saveRun(commit, name, table);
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

/** One row per question kind, e.g. "semantic @5", with the average metrics. */
function summarize(results: Result[]): Table {
  const byKind = Map.groupBy(results, ({ question }) => question.kind);
  const rows = [...byKind].map(([kind, group]) =>
    tableRow(kind, limitOf(kind), group),
  );
  const withSameLimit = results.filter(
    ({ question }) => limitOf(question.kind) === LIMIT,
  );
  rows.push(tableRow("all", LIMIT, withSameLimit));
  return Object.fromEntries(rows);
}

function tableRow(name: string, limit: number, results: Result[]) {
  const metrics = results.map((result) => result.metrics);
  const { hit, recall, reciprocalRank } = average(metrics);
  const row: Row = {
    questions: results.length,
    hit: round(hit),
    recall: round(recall),
    mrr: round(reciprocalRank),
  };
  return [`${name} @${limit}`, row] as const;
}

function round(metric: number): number {
  return Math.round(metric * 100) / 100;
}

/** E.g. "c798841", or "c798841-dirty" when there are uncommitted changes. */
async function currentCommit(): Promise<string> {
  const { stdout } = await runFile("git", ["describe", "--always", "--dirty"]);
  return stdout.trim();
}

/** Adds one line to the results file: when, on which commit, what was measured. */
async function saveRun(
  commit: string,
  search: string,
  table: Table,
): Promise<void> {
  const date = new Date().toISOString();
  const line = JSON.stringify({ date, commit, search, table });
  await appendFile(RESULTS_FILE, `${line}\n`);
}

function printMisses(results: Result[]): void {
  const misses = results.filter(({ metrics }) => metrics.hit === 0);
  console.log(`${misses.length} questions without a right document:`);
  for (const { question } of misses) {
    console.log(`- ${question.question}`);
  }
}
