# @socrates/answer

Answers a question from the documents `@socrates/rag` finds. It decides nothing about
retrieval; it only uses what that package exports.

## Layout

- `src/index.ts`: what other packages may use: `ask(question, onToolCall)` and its types.
- `src/cli.ts`: `pnpm answer "question"` prints the tool calls while it runs (on
  stderr), then the answer, its status and its documents.
- `src/agent.ts`: the agent, a LangGraph graph: ask the model -> use tools -> ask again, until the
  model writes text; then review, which ends the run or sends it back to the model. It
  fails after 24 steps.
- `src/env.ts`: the environment variables, read from the root `.env`.
- `src/model.ts`: `model`, the language model in `ANSWER_LLM_*`, and `modelThatChooses`,
  the same model limited to a list of texts. Fields that LangChain does not know go in
  `modelKwargs`; passed to `bindTools` they are dropped without a warning.
- `src/tools.ts`: the five functions of `@socrates/rag` as tools. Each result carries its
  sources: the documents that were read, or found by exact lookup. The model does not see
  them. A search result or an outline is no source.
- `src/review-answer.ts`: `reviewAnswer(messages)` reviews the answer that ends a conversation.
  The model is asked one thing: did the documents contain what the user asked for? The
  status follows from that and from what was really read: `answered`, `not_in_documents`
  or `not_in_corpus`. An empty answer, or one found without reading, is sent back.
  - The request must look like the agent's (same settings, same tools), or the server
    reads the whole conversation again.
- `tests/`: no model server and no database; the model and `@socrates/rag` are mocked.
