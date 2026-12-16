# @socrates/web

The Next.js app: HTTP endpoints over `@socrates/rag` and `@socrates/answer`. It is a
local demo: no login, and `pnpm web` serves it on 127.0.0.1:3000 only.

## Layout

- `app/api/search/route.ts`: `POST /api/search` gives the five best documents, each with
  title, link, the text that matched and its relevance.
- `app/api/ask/route.ts`: `POST /api/ask` answers with one JSON event per line, as it
  happens: every step, then the answer or an error. `events.ts` has their types.
- `app/api/question.ts`: the body both take, `{ "question": "..." }`.
- `next.config.ts`: compiles the two packages, which have no build step. In code that
  Next bundles, `import.meta.dirname` is empty; use `import.meta.url`.
