import { useEffect, useState } from "react";
import type { AskProgress } from "../app/api/ask/progress";
import { AnswerCard } from "./answer-card";
import { ErrorCard } from "./error-card";
import { WorkingCard } from "./working-card";

const FAILED = "No answer was reached. Try a more specific question.";

interface Props {
  readonly progress: AskProgress;
  /** Shown on the card when it is not the text the user wrote. */
  readonly question?: string;
}

/** One question to `ask`, from the first step to the answer; it counts the seconds. */
export function AskCard({ progress, question }: Props) {
  const { steps, answer, failed } = progress;
  const working = !answer && !failed;
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!working) {
      return;
    }
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [working]);

  if (failed) {
    return <ErrorCard message={FAILED} />;
  }
  if (!answer) {
    return <WorkingCard steps={steps} seconds={seconds} question={question} />;
  }
  return (
    <AnswerCard
      answer={answer}
      steps={steps}
      seconds={seconds}
      question={question}
    />
  );
}
