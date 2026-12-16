# @socrates/answer

Answers a question from the documents `@socrates/rag` finds. It decides nothing about
retrieval; it only uses what that package exports.

## Layout

- `src/env.ts`: the environment variables, read from the root `.env`.
- `src/model.ts`: `model`, the language model in `ANSWER_LLM_*`.
