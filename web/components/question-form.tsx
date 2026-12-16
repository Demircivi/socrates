"use client";

import { useState } from "react";

interface Props {
  readonly action: string;
  readonly examples: string[];
  readonly busy: boolean;
  readonly onSubmit: (question: string) => void;
}

/** A question field; an example fills it in and is sent at once. */
export function QuestionForm({ action, examples, busy, onSubmit }: Props) {
  const [question, setQuestion] = useState("");

  function submitExample(example: string) {
    setQuestion(example);
    onSubmit(example);
  }

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(question);
        }}
      >
        <input
          aria-label="Question"
          placeholder="Ask about a product, a CVE or an advisory"
          required
          pattern=".*\S.*"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button type="submit" disabled={busy}>
          {action}
        </button>
      </form>
      <ul className="examples" aria-label="Example questions">
        {examples.map((example) => (
          <li key={example}>
            <button
              type="button"
              disabled={busy}
              onClick={() => submitExample(example)}
            >
              {example}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
