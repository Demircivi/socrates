"use client";

import { useState } from "react";
import { AskCard } from "../../components/ask-card";
import { QuestionForm } from "../../components/question-form";
import { type AskProgress, addEvent, NO_PROGRESS } from "../api/ask/progress";
import { readEvents } from "./read-events";

const EXAMPLES = [
  "Can traffic leak back from a switch's monitoring port?",
  "Which advisories cover CVE-2022-0778?",
  "Who discovered the PUT/GET vulnerability in S7-1500?",
];

export default function AnswerPage() {
  const [working, setWorking] = useState(false);
  const [progress, setProgress] = useState<AskProgress>();
  /** Counts the questions, so that each gets a card of its own. */
  const [run, setRun] = useState(0);

  async function submit(question: string) {
    let current = NO_PROGRESS;
    setWorking(true);
    setRun((value) => value + 1);
    setProgress(current);
    try {
      for await (const event of readEvents(question)) {
        current = addEvent(current, event);
        setProgress(current);
      }
    } catch {
      setProgress({ ...current, failed: true });
    }
    setWorking(false);
  }

  return (
    <>
      <p className="lead">
        One question, one answer, each sentence with its source. Nothing from
        earlier questions is remembered.
      </p>
      <QuestionForm
        action="Ask"
        examples={EXAMPLES}
        busy={working}
        onSubmit={submit}
      />
      <div aria-live="polite">
        {progress && <AskCard key={run} progress={progress} />}
      </div>
    </>
  );
}
