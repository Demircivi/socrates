# socrates

Ask a question about Siemens security advisories and get an answer in which every sentence
names the advisory it comes from, or a plain "the documents do not say it". I built it to
write agentic RAG from scratch and to measure it while I went; the data is the public
advisory feed of [Siemens ProductCERT](https://www.siemens.com/productcert).

<table>
  <tr>
    <th width="33%">Chat</th>
    <th width="33%">Answer</th>
    <th width="33%">Search</th>
  </tr>
  <tr>
    <td valign="top"><img src="docs/chat.png" alt="Chat: a follow-up question that the advisory does not answer"></td>
    <td valign="top"><img src="docs/answer.png" alt="Answer: one question, answered in sentences that each name their advisory"></td>
    <td valign="top"><img src="docs/search.png" alt="Search: the documents that fit a question best, with the passage that matched"></td>
  </tr>
</table>

## How it works

1. **Ingest**: download the advisories (CSAF 2.0 JSON) and render each one as Markdown.
2. **Chunk and embed**: cut by heading, at most 512 tokens, and embed with bge-m3.
   894 advisories become about 14,600 chunks in Postgres.
3. **Search**: top 20 documents by vector and top 20 by BM25, then bge-reranker-v2-m3
   puts them in order.
4. **Answer**: a LangGraph agent searches, looks at outlines, reads documents or sections,
   and ends with a list of claims, each tied to one document.
5. **Review**: plain code checks the claims and sends the agent back if they do not hold.

It is a pnpm workspace in TypeScript: `rag` (steps 1 to 3, no LLM), `answer` (steps 4 and
5) and `web` (Next.js). The models run on my own machine. The web app has a screen per
layer, so each can be tried on its own:

- **Chat**: a conversation, with follow-up questions. The answers appear in it as cards.
- **Answer**: one question, one answer, and the steps the agent took.
- **Search**: only the retrieval, with the passage that matched and its score.

## Does the search work?

Share of questions with a right document in the top 5:

| Question type                    | Questions | Vector | BM25 | Both + reranker |
| -------------------------------- | --------- | ------ | ---- | --------------- |
| By meaning                       | 15        | 0.60   | 0.47 | **0.87**        |
| Device described by what it does | 13        | 0.38   | 0.31 | **0.69**        |
| CVE, CWE or other exact term     | 15        | 0.60   | 1.00 | **1.00**        |
| Product and its fix              | 15        | 1.00   | 1.00 | **1.00**        |
| All                              | 58        | 0.66   | 0.71 | **0.90**        |

For 12 more questions, of the kind "everything that affects product X", I measure how many
of the right documents are in the top 20: 0.83, 0.90 and 0.95.

The numbers come from one run on commit `b80df47`
([eval-results.jsonl](rag/eval-results.jsonl)). Most of the questions were written by an
LLM (Claude) while it read the advisories, so they are probably easier than what real
users would ask. The set is small: one question moves a row by about 0.07.

## Design decisions

**Chunks only find the document.** The agent then reads the document itself, or whole
sections of it when it is longer than 8,000 tokens. A search passage does not count as
having read something.

**No relevance threshold.** I tried to drop weak matches by reranker score. It costs right
answers faster than it removes wrong ones, so every match is kept. Measured on commit
`6ba7aeb`, where the search found 53 of 58:

| Threshold | Unanswerable questions removed (of 13) | Right document still found (of 58) |
| --------- | -------------------------------------- | ---------------------------------- |
| none      | 0                                      | 53                                 |
| 0.003     | 1                                      | 50                                 |
| 0.01      | 3                                      | 46                                 |
| 0.05      | 5                                      | 43                                 |
| 0.2       | 10                                     | 37                                 |

**A claim from a document that was not read is rejected in code**, and the agent has to
read it or drop the claim. This checks where a claim comes from, not whether it repeats
the document correctly.

**Code decides the status, not the model.** The model only says whether it found the
answer. Whether that means "answered", "the documents do not say it" or "there is no
document about it" follows from what was really read.

**The chat model does not comment on an answer.** It turns a follow-up such as "and what
about RUGGEDCOM?" into a full question, calls the agent as a tool, and its turn ends
there. The card is the agent's answer, unchanged. When you ask it to explain or shorten a
card it does write its own words, and those appear as a plain bubble, never as a card.

## Known limits

- There is no eval for the answers yet. Everything above measures the search only.
- Questions that describe a device ("protection relay") instead of naming it
  ("SIPROTEC 5") are the weakest type: 4 of 13 miss the top 5.
- The reranker sees only the closest chunk each search picked for a document, not the whole
  document. One question fell out of the top 5 when a date line in the text changed which
  chunk that was.
- Some product lists are huge. One advisory with two CVEs has a Products section of
  15,000 tokens, and reading it is slow.
- The agent has a limit of 24 steps. "Is WinCC 7.4 safe?" touches 18 advisories and ran
  into it without an answer. It can also keep rephrasing a search that finds nothing.

## Running it

You need Node 26, pnpm 12, PostgreSQL with the ParadeDB extensions `vector` and
`pg_search` created in the database, and an OpenAI-compatible server for bge-m3,
bge-reranker-v2-m3 (`POST /rerank`) and a language model. That model's server has to
accept tools and a JSON schema in the same request; I use oMLX 0.8.6rc2 with
Qwen4-35B-A3B.

```sh
pnpm install
cp .env.example .env          # then fill it in
pnpm -r db:migrate
pnpm rag ingest siemens       # Siemens stops you after about 300 downloads; wait a few
                              # minutes and run it again, it continues where it stopped
pnpm rag index
pnpm rag search "PUT/GET issue on S7-1500"
pnpm answer "Who discovered the PUT/GET vulnerability in S7-1500?"
pnpm web                      # http://127.0.0.1:3000
pnpm rag eval                 # the table above
```

## Data and licence

The repo contains no advisory text. You download it from Siemens yourself, under the
[ProductCERT terms of use](https://www.siemens.com/productcert/terms-of-use); the eval set
holds only questions and advisory ids. This project is not affiliated with Siemens.

The code is under the [MIT licence](LICENSE).
