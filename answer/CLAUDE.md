# @socrates/answer

Answers a question from the documents `@socrates/rag` finds. It decides nothing about
retrieval; it only uses what that package exports.

## Layout

- `src/index.ts`: what other packages may use: `ask(question, onToolCall)` and its types.
- `src/cli.ts`: `pnpm answer "question"` prints the tool calls while it runs (on stderr),
  then the claims with numbers, and the documents with title and link.
- `src/agent.ts`: the agent, a LangGraph graph: ask the model -> use tools -> ask again,
  until the model gives its final answer; then review, which ends the run or sends it
  back to the model. It fails after 24 steps.
- `src/final-answer.ts`: what the model gives at the end: `found`, and `claims`, each a
  sentence with the document it was read in. No claims, no text: `ask` does not chat.
- `src/model.ts`: `model`, the language model in `ANSWER_LLM_*`. Each reply is either tool
  calls or the final answer in JSON; the server enforces it. That needs tools and
  `response_format` in one request: oMLX 0.8.6rc2 or later. oMLX ignores
  `tool_choice: "required"`.
- `src/review-answer.ts`: `reviewAnswer(messages)` checks the final answer in code. A claim
  from a document that was not read is sent back. The status is `answered`,
  `not_in_documents` (something was read) or `not_in_corpus` (nothing was).
- `src/tools.ts`: the five functions of `@socrates/rag` as tools. Each result carries its
  sources: the documents that were read, or found by exact lookup. The model does not see
  them. A search result or an outline is no source.
- `src/env.ts`: the environment variables, read from the root `.env`.
- `tests/`: no model server and no database; the model and `@socrates/rag` are mocked.
