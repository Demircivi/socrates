import type { SearchResult } from "../app/api/search/route";

/** The documents, best first, each with the passage that matched. */
export function SearchResults({ results }: { results: SearchResult[] }) {
  if (results.length === 0) {
    return null;
  }
  return (
    <ol className="hits">
      {results.map(({ document, text, relevance }) => {
        const { heading, passage } = splitChunk(text, document.title);
        const score = relevance.toFixed(3);
        return (
          <li key={document.id}>
            <h2>
              <a href={document.url} target="_blank" rel="noreferrer">
                {document.title}
              </a>
            </h2>
            <span className="where">Matched in {heading}</span>
            <p>{passage}</p>
            <span className="score">
              {score}
              <meter value={relevance} aria-label="Relevance" />
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** A chunk is "<title> | <heading>" on the first line, then its text. */
function splitChunk(text: string, title: string) {
  const [header = "", ...lines] = text.split("\n");
  const heading = header.replace(`${title} | `, "");
  return { heading, passage: lines.join(" ") };
}
