import type { Answer, AnswerStatus, ToolCall } from "@socrates/answer";
import { documentLabel } from "./document-label";
import { Steps } from "./steps";

interface StatusLook {
  readonly className: string;
  readonly title: string;
  readonly documentsTitle: string;
}

const LOOKS: Record<`${AnswerStatus}`, StatusLook> = {
  answered: {
    className: "answered",
    title: "Answered from the documents",
    documentsTitle: "Sources",
  },
  not_in_documents: {
    className: "silent",
    title: "The documents do not say it",
    documentsTitle: "Looked in",
  },
  not_in_corpus: {
    className: "unknown",
    title: "There is no document about it",
    documentsTitle: "Looked in",
  },
};

interface Props {
  readonly answer: Answer;
  readonly steps: ToolCall[];
  readonly seconds: number;
  readonly question?: string;
}

/** An answer as it came from the documents: nothing in it is written by the screen. */
export function AnswerCard({ answer, steps, seconds, question }: Props) {
  const { status, claims, documents } = answer;
  const look = LOOKS[status];
  const urls = new Map(documents.map(({ id, url }) => [id, url]));
  return (
    <article className={`plate ${look.className}`}>
      <div className="state">
        <span className="lamp" />
        {look.title}
      </div>
      {question && <p className="asked">Asked: {question}</p>}
      {claims.length > 0 && (
        <ol className="claims">
          {claims.map(({ text, document }) => (
            <li key={text}>
              <span>{text}</span>
              <a href={urls.get(document)} target="_blank" rel="noreferrer">
                {documentLabel(document)}
              </a>
            </li>
          ))}
        </ol>
      )}
      {documents.length > 0 && (
        <div className="sources">
          <p>{look.documentsTitle}</p>
          <ul>
            {documents.map(({ id, title, url }) => (
              <li key={id}>
                <a href={url} target="_blank" rel="noreferrer">
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {steps.length > 0 && (
        <details open>
          <summary>
            Steps it took: {steps.length}, in {seconds} s
          </summary>
          <Steps steps={steps} />
        </details>
      )}
    </article>
  );
}
