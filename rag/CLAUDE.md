# @socrates/rag

Ingests documents, retrieves chunks for a query and measures retrieval. No LLM.

## Questions in scope

- Semantic: "Which vulnerabilities leak memory from PLCs over the network?"
- Identifier: "What is CVE-2026-136161?" Exact terms such as CVE, CWE, advisory id.
- Product and fix: "What should I do about the PUT/GET issue on S7-1500?"

Out of scope: counting and filtering ("How many critical advisories in 2026?"). Those
are structured queries, not retrieval.

Retrieval finds the right document; the exact answer comes from reading that whole
document. Chunks only need to be good enough to find it.

## Layout

- `src/index.ts`: what other packages may use; `exports` in `package.json` hides the rest.
  A process that uses it calls `closeDatabase()` when done, or it does not end.
- `src/models.ts`: `Document`, `Chunk` and `linkedId`. Imports nothing.
- `src/cli/`: the `rag` command, run from the root as `pnpm rag <command>`.
  - `main.ts`: reads the command line and runs the command. An `ExpectedError` is shown
    as its message only, any other error in full.
  - `ingest.ts`: `pnpm rag ingest siemens` stores every new or changed document of a
    source, each as soon as it arrives, so the next run continues an interrupted one.
  - `build-index.ts`: `pnpm rag index` chunks, embeds and stores every document that has
    no chunks, one document at a time, so the next run continues an interrupted one.
    `--force` does every document again, starting from `raw`: for when rendering or
    chunking has changed. The search keeps working meanwhile.
  - `print-search.ts`: `pnpm rag search "question"` prints the top 5 documents, each
    with its best chunk.
  - `evaluate.ts`: `pnpm rag eval` asks every search the answerable questions and prints
    the metrics per question kind, over the top 5 documents (top 20 for product coverage), then the questions whose right document was not found.
- `eval-results.jsonl`: one line per search and `pnpm rag eval` run: date, commit
  (`-dirty` when there were uncommitted changes) and metrics per question kind. Lines are
  only added. Runs compare only when they have the same number of questions.
- `src/errors.ts`: `ExpectedError`, a failure we anticipate, such as a rate limit.
- `src/env.ts`: the environment variables, read from the root `.env`; variables that
  are already set win.
- `src/sources/`: one folder per source, holding everything specific to it and
  exporting one `Source`. Only `cli/main.ts` knows which sources exist.
  - `source.ts`: `Source`, what a source provides: `idPrefix`, `fetch`, `render`.
  - `siemens/fetch.ts`: `fetchAdvisories(known)` reads the feed, then yields the raw
    bytes of every advisory that is new or newer than its stored `updated`, 0.5 s
    apart. Writes nothing. Siemens returns 429 after about 260 to 360 requests in a
    time window, whatever the delay, and sends no `Retry-After` (the block lasted
    about 5 minutes in one measurement): fetch stops with `RateLimitedError`, and a
    later run continues with what is missing.
  - `siemens/csaf.ts`: zod schemas for the CSAF 2.0 fields the render uses, and
    `parseCsaf(raw)`. `csaf_version` must be `2.0`. Where unmodeled data would be lost
    silently (product status, product tree), unknown fields are an error. Enums hold
    every value the CSAF spec allows.
  - `siemens/render.ts`: `render(raw)` turns one raw advisory into a `Document`,
    without network, in the layout below.
  - `siemens/product-names.ts`: each product id with its full name, version ranges
    made readable: `vers:intdot/>=1.0|<2.0` is `>= 1.0 and < 2.0`.
- `src/chunking/`
  - `tokens.ts`: `loadTokenCounter()` gives a function that counts tokens with the
    bge-m3 tokenizer at a pinned revision, whatever embedding model is in use. The
    tokenizer (16 MB) is downloaded once into `.cache/`. Long texts are counted in
    groups of lines, because the library crashes at about 125,000 tokens.
  - `chunker.ts`: `chunkDocument(document, countTokens, maxTokens = 512)` cuts
    `processedMarkdown` into texts, by heading, then by size. Every chunk starts with
    `<title> | <heading path>` (only the title before the first heading), which counts
    toward `maxTokens`.
  - `sections.ts`: the text under each heading; nested headings become a path,
    `Install > Network`. Every line of one to six `#` and a space is a heading, so a
    source's render escapes such lines in quoted text (`\# `).
  - `split.ts`: cuts a text at the best separator that fits (paragraph, line, sentence,
    word) and fills pieces greedily. No overlap.
- `src/model-client.ts`: the models, reached over HTTP. Every answer is validated and
  comes back in the order of the texts; a missing one is an error.
  - `embed(texts)`: one vector of 1,024 numbers per text, from the OpenAI-compatible
    server in `RAG_EMBEDDING_*`, 64 texts per request.
  - `scoreRelevance(question, texts)`: how well each text answers the question, from the
    reranker in `RAG_RERANK_*` (bge-reranker-v2-m3). The caller sorts.
- `src/retrieval/`
  - `search.ts`: `search(question, limit)`, the one to use. Takes the top 20 documents of
    each search below and lets the reranker order them. Every match carries its
    `relevance`, and none is dropped for a low one: no threshold separates unanswerable
    questions from answerable ones (0.2 removes 10 of 13, and 16 of the 53 right answers).
  - `mentions.ts`: `findDocumentsMentioning(identifier)` gives every document that mentions
    a CVE or advisory id, in any common spelling. Complete, unlike a search: an empty
    list means no document mentions it. Looks in title and markdown, not in `raw`, whose
    revision history names CVEs that were removed from the advisory.
  - `match.ts`: `Match`, a found document with its best chunk; `RankedMatch`, with its
    relevance; and the `Search` type.
  - `vector-search.ts`: `searchByVector` ranks each document by its closest chunk. It
    compares every chunk, without an index.
  - `keyword-search.ts`: `searchByKeywords` ranks each document by the BM25 score of its
    best chunk. Words are split by `unicode_words`, without stemming: it found every
    identifier, and keeping `CVE-2025-39844` whole was no better.
- `src/reading/`
  - `outline.ts`: `outlineDocument(id)` gives title, url, date, size in tokens, overview
    and the sections with their sizes, to decide what to read. Undefined for an unknown
    id. Small for most documents; the longest section list has 554 entries.
  - `references.ts`: `referenceDocuments(ids)` gives id, title and url, for source lists.
  - `read.ts`: `readDocument(id)` gives the full text, and refuses a document of more than
    8,000 tokens instead of cutting it. `readSection(id, heading)` gives one section in
    full, however long, or the list of sections when the heading is unknown. Both give
    undefined for an unknown id.
- `src/eval/`
  - `questions.json`: the questions, each with the ids of every document that answers it.
    No advisory text.
  - `questions.ts`: loads them; `QuestionKind`. Labels of product coverage questions come
    from the raw CSAF (product name, version range, `known_affected`), never from a
    search. Unanswerable questions are kept but not
    measured: a search always returns something.
  - `metrics.ts`: hit (at least one right document found), recall (share of the right
    documents found) and reciprocal rank (position of the first right one).
- `src/storage/`: Postgres through Drizzle, everything in the `rag` schema.
  - `schema.ts`: the tables.
  - `db.ts`: `db`, the one database handle, imported where it is needed and never
    passed around. It connects on the first query.
  - `documents.ts`: `saveDocument` inserts or replaces one document and deletes its old
    chunks; `tryLoadDocument` gives one document;
    `updatedTimes` gives the stored `updated` of every document of one source;
    `idsWithoutChunks` lists what is left to index.
  - `chunks.ts`: `replaceChunks` stores a document's chunks in place of the ones
    it had, in one transaction. Deleting a document deletes its chunks.
  - `migrations/`: generated from `schema.ts` with `pnpm db:generate --name <name>`,
    applied with `pnpm db:migrate`, recorded in `rag.migrations`. Never edited after
    they are applied.
- `drizzle.config.ts`: drizzle-kit settings; reads `RAG_DATABASE_URL` from the root
  `.env` or the environment.
- `tests/`: mirrors `src/`. Tests use small made-up documents, never real advisory
  text. Storage tests run on the database in `RAG_TEST_DATABASE_URL` and empty it;
  without that variable they are skipped. `create-test-database.ts` runs once before
  all tests: it creates the database if missing and applies the migrations.
- `vitest.config.ts`: points the environment at the test database and at no embedding
  server, so tests never see the real ones.

## Model

- `Document.raw` is the source's bytes exactly as fetched, the source of truth.
  `processedMarkdown` is derived from it: what a reader (person or model) reads, and
  what chunks are cut from.
- `Document.updated` is always set; a source without dates passes the fetch time.
- A `Chunk` is the unit that is embedded and retrieved. Its `ordinal` is its position;
  the heading path it sits under is part of its `text`.
- Ids are built by `linkedId(parentId, child)` with `:` as the only separator:
  `siemens:SSA-100665` (document), `siemens:SSA-100665:12` (its 13th chunk).
- Document ids are stable. Chunk ids are positions, so they change when rendering or
  chunking changes. Eval labels therefore name documents.

## Siemens markdown layout

The layout Siemens uses for its own advisory pages:

```
## Overview
<summary>

Published on 2026-01-02, last updated on 2026-03-04.

## CVE-2026-136161
CWE-125 Out-of-bounds Read

<description>

- mitigation: <text>

## Products
- <product> <versions> | affected by CVE-2026-136161 (CVSS 7.5 HIGH), ... | vendor_fix: <text>

## Acknowledgments
- <names> (<organization>): <summary>
```

- Mitigations and workarounds apply to a CVE, so they sit in its section, once.
- One line per product: which CVEs affect it or do not, with that CVE's CVSS score
  for this product, and its own fixes (`vendor_fix`, `none_available`,
  `no_fix_planned`).
- Every list item stays on one line, however long (one advisory lists 486 CVEs).
- Acknowledgments say who found the vulnerabilities; about one advisory in ten has them.
- Other notes (boilerplate), references, revision history and publisher are dropped.
