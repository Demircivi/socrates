"use client";

import { useState } from "react";
import { ErrorCard } from "../../components/error-card";
import { QuestionForm } from "../../components/question-form";
import { SearchResults } from "../../components/search-results";
import type { SearchResult } from "../api/search/route";

const EXAMPLES = [
  "PUT/GET issue on S7-1500",
  "Can someone get into an electric car charger through the plug?",
  "CVE-2022-0778",
];

export default function SearchPage() {
  const [working, setWorking] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [failed, setFailed] = useState(false);

  async function submit(question: string) {
    setWorking(true);
    setFailed(false);
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        body: JSON.stringify({ question }),
      });
      const found = await response.json();
      setResults(response.ok ? found : []);
      setFailed(!response.ok);
    } catch {
      setResults([]);
      setFailed(true);
    }
    setWorking(false);
  }

  return (
    <>
      <p className="lead">
        Finds documents, without a language model writing anything. A low
        relevance does not mean a wrong document.
      </p>
      <QuestionForm
        action="Search"
        examples={EXAMPLES}
        busy={working}
        onSubmit={submit}
      />
      <div aria-live="polite" aria-busy={working}>
        {failed ? (
          <ErrorCard message="The search failed. Is the model server running?" />
        ) : (
          <SearchResults results={results} />
        )}
      </div>
    </>
  );
}
