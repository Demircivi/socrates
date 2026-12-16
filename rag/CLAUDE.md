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

- `src/models.ts`: `Document`, `Chunk` and `linkedId`. Imports nothing.
- `src/storage/`: Postgres through Drizzle, everything in the `rag` schema.
  - `schema.ts`: the tables.
  - `migrations/`: generated from `schema.ts` with `pnpm db:generate --name <name>`,
    applied with `pnpm db:migrate`, recorded in `rag.migrations`. Never edited after
    they are applied.
- `drizzle.config.ts`: drizzle-kit settings; reads `RAG_DATABASE_URL` from the root
  `.env` or the environment.
- `tests/`: mirrors `src/`. Tests use small made-up documents, never real advisory
  text.

## Model

- `Document.raw` is the source's bytes exactly as fetched, the source of truth.
  `processedMarkdown` is derived from it: what a reader (person or model) reads, and
  what chunks are cut from.
- `Document.updated` is always set; a source without dates passes the fetch time.
- A `Chunk` records the heading path it sits under and its position.
- Ids are built by `linkedId(parentId, child)` with `:` as the only separator:
  `siemens:SSA-100665` (document), `siemens:SSA-100665:12` (its 13th chunk).
- Document ids are stable. Chunk ids are positions, so they change when rendering or
  chunking changes. Eval labels therefore name documents.
