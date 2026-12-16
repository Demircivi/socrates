import { AskCard } from "../../components/ask-card";
import { ErrorCard } from "../../components/error-card";
import { NO_PROGRESS } from "../api/ask/progress";
import type { ChatMessage } from "../api/chat/route";

const BUBBLES: Record<ChatMessage["role"], string> = {
  user: "you",
  assistant: "talk",
  system: "talk",
};

/** Text as a bubble, a call of `ask` as a card. */
export function Message({ message }: { message: ChatMessage }) {
  return message.parts.map((part, index) => {
    const key = `${message.id}-${index}`;
    switch (part.type) {
      case "text":
        return (
          part.text.trim() && (
            <div key={key} className={BUBBLES[message.role]}>
              {part.text.trim()}
            </div>
          )
        );
      case "tool-ask":
        return part.errorText ? (
          <ErrorCard key={key} message="The question could not be asked." />
        ) : (
          <AskCard
            key={key}
            progress={part.output ?? NO_PROGRESS}
            question={part.input?.question}
          />
        );
      default:
        return null;
    }
  });
}
