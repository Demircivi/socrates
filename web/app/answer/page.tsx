"use client";

import type { Answer, ToolCall } from "@socrates/answer";
import { useEffect, useState } from "react";
import { AnswerCard } from "../../components/answer-card";
import { ErrorCard } from "../../components/error-card";
import { QuestionForm } from "../../components/question-form";
import { WorkingCard } from "../../components/working-card";
import { AskEventType } from "../api/ask/events";
import { readEvents } from "./read-events";

const EXAMPLES = [
  "Can traffic leak back from a switch's monitoring port?",
  "Which advisories cover CVE-2022-0778?",
  "Who discovered the PUT/GET vulnerability in S7-1500?",
];

const FAILED = "No answer was reached. Try a more specific question.";

export default function AnswerPage() {
  const [working, setWorking] = useState(false);
  const [steps, setSteps] = useState<ToolCall[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [answer, setAnswer] = useState<Answer>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!working) {
      return;
    }
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [working]);

  async function submit(question: string) {
    setWorking(true);
    setSteps([]);
    setSeconds(0);
    setAnswer(undefined);
    setFailed(false);
    try {
      for await (const event of readEvents(question)) {
        switch (event.type) {
          case AskEventType.Step:
            setSteps((previous) => [...previous, event.step]);
            break;
          case AskEventType.Answer:
            setAnswer(event.answer);
            break;
          case AskEventType.Error:
            setFailed(true);
            break;
        }
      }
    } catch {
      setFailed(true);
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
        {working && <WorkingCard steps={steps} seconds={seconds} />}
        {!working && answer && (
          <AnswerCard answer={answer} steps={steps} seconds={seconds} />
        )}
        {!working && failed && <ErrorCard message={FAILED} />}
      </div>
    </>
  );
}
