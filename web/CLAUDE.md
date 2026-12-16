# @socrates/web

The Next.js app: HTTP endpoints and screens over
`@socrates/rag` and `@socrates/answer`. It is a
local demo: no login, and `pnpm web` serves it on 127.0.0.1:3000 only.

## Layout

- `app/api/search/route.ts`: `POST /api/search` gives the five best documents, each with
  title, link, the text that matched and its relevance.
- `app/api/ask/route.ts`: `POST /api/ask` answers with one JSON event per line, as it
  happens: every step, then the answer or an error. `events.ts` has their types,
  `progress.ts` adds them up to what a card shows.
- `app/chat/`: the Chat screen, the home page. The user's messages are on the right; text
  of the model is a grey bubble, a call of `ask` a white card with the question it got.
- `app/answer/`: the Answer screen; `read-events.ts` reads the lines of `/api/ask`.
- `app/search/`: the Search screen.
- `components/`: what the screens are made of. `ask-card.tsx` is one question to
  `ask`, from the first step to the answer, which it shows exactly as `ask` gave it. A white card always means: from the documents.
- `app/globals.css`: all styles.
- `app/api/chat/`: `POST /api/chat`, the stream of the AI SDK. An ordinary model either
  talks or calls `ask` as a tool; after the tool the turn is over, so it never comments on
  an answer. It sees earlier answers, but not their steps. It has to think: without
  thinking it answers follow-up questions itself. Model: `WEB_LLM_*`.
- `app/api/question.ts`: the body `search` and `ask` take, `{ "question": "..." }`.
- Code that runs in the browser imports only types from the two packages (`import type`);
  a value would pull the database client and LangGraph into the page.
- `env.ts`: the environment variables, read from the root `.env`.
- `next.config.ts`: compiles the two packages, which have no build step. In code that
  Next bundles, `import.meta.dirname` is empty; use `import.meta.url`.
