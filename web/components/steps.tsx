import type { ToolCall } from "@socrates/answer";
import { documentLabel } from "./document-label";

/** What the agent did, one line per tool it used. */
export function Steps({ steps }: { steps: ToolCall[] }) {
  return (
    <ol className="steps">
      {steps.map((step, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: steps are only ever added
        <li key={index}>{describeStep(step)}</li>
      ))}
    </ol>
  );
}

function describeStep({ name, args }: ToolCall): string {
  const document = documentLabel(String(args.id));
  switch (name) {
    case "search":
      return `Searched for “${args.question}”`;
    case "findDocumentsMentioning":
      return `Looked up ${args.identifier}`;
    case "outlineDocument":
      return `Looked at the outline of ${document}`;
    case "readDocument":
      return `Read ${document}`;
    case "readSection":
      return `Read ${document}, ${args.heading}`;
    default:
      return name;
  }
}
