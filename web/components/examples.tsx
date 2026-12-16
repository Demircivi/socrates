interface Props {
  readonly examples: string[];
  readonly busy: boolean;
  readonly onPick: (example: string) => void;
}

/** Questions to try, one button each. */
export function Examples({ examples, busy, onPick }: Props) {
  return (
    <ul className="examples" aria-label="Example questions">
      {examples.map((example) => (
        <li key={example}>
          <button type="button" disabled={busy} onClick={() => onPick(example)}>
            {example}
          </button>
        </li>
      ))}
    </ul>
  );
}
