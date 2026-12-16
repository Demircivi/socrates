import type { ToolCall } from "@socrates/answer";
import { Steps } from "./steps";

interface Props {
  readonly steps: ToolCall[];
  readonly seconds: number;
  readonly question?: string;
}

/** Shown while the answer is on its way. */
export function WorkingCard({ steps, seconds, question }: Props) {
  return (
    <article className="plate working">
      <div className="state">
        <span className="lamp" />
        Looking for the answer, {seconds} s
      </div>
      {question && <p className="asked">Asked: {question}</p>}
      <Steps steps={steps} />
    </article>
  );
}
