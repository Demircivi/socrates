# @socrates/answer

Answers a question from the documents `@socrates/rag` finds. It decides nothing about
retrieval; it only uses what that package exports.

## Layout

- `src/env.ts`: the environment variables, read from the root `.env`.
- `src/model.ts`: `model`, the language model in `ANSWER_LLM_*`.
- `src/tools.ts`: the five functions of `@socrates/rag` as tools. Each result carries its
  sources: the documents that were read, or found by exact lookup. The model does not see
  them. A search result or an outline is no source.
- `tests/`: no model server and no database; `@socrates/rag` is mocked.
