import type { ToolCall } from "@socrates/answer";
import { Steps } from "./steps";

interface Props {
  readonly steps: ToolCall[];
  readonly seconds: number;
}

/** Shown while the answer is on its way. */
export function WorkingCard({ steps, seconds }: Props) {
  return (
    <article className="plate working">
      <div className="state">
        <span className="lamp" />
        Looking for the answer, {seconds} s
      </div>
      <Steps steps={steps} />
    </article>
  );
}
