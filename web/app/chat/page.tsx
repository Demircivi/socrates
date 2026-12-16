"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";
import { ErrorCard } from "../../components/error-card";
import { Examples } from "../../components/examples";
import type { ChatMessage } from "../api/chat/route";
import { Message } from "./message";

const EXAMPLES = [
  "Can traffic leak back from a switch's monitoring port?",
  "Does Log4Shell affect our power plant's control system?",
  "Is there an update for WTV676 losing web access?",
];

export default function ChatPage() {
  const { messages, sendMessage, setMessages, status, error } =
    useChat<ChatMessage>();
  const [input, setInput] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const busy = status === "submitted" || status === "streaming";
  const waiting = status === "submitted" || (busy && !hasContent(messages));

  // biome-ignore lint/correctness/useExhaustiveDependencies: scrolls when a message grows
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  function send(text: string) {
    sendMessage({ text });
    setInput("");
  }

  return (
    <>
      {messages.length === 0 ? (
        <div className="empty">
          <h1>Ask about Siemens security advisories</h1>
          <p>Every answer shows the advisories it comes from.</p>
          <Examples examples={EXAMPLES} busy={busy} onPick={send} />
        </div>
      ) : (
        <div className="conversation" aria-live="polite">
          {messages.map((message) => (
            <Message key={message.id} message={message} />
          ))}
          {waiting && <div className="talk">…</div>}
          {error && <ErrorCard message="The chat did not answer. Try again." />}
        </div>
      )}
      <div className="dock">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            send(input);
          }}
        >
          <input
            aria-label="Message"
            placeholder="Ask about a product, a CVE or an advisory"
            required
            pattern=".*\S.*"
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
          <button type="submit" disabled={busy}>
            Send
          </button>
        </form>
        {messages.length > 0 && !busy && (
          <button
            type="button"
            className="restart"
            onClick={() => setMessages([])}
          >
            Start a new chat
          </button>
        )}
      </div>
      <div ref={end} />
    </>
  );
}

/** Whether the last message shows something yet; a thinking model does not. */
function hasContent(messages: ChatMessage[]): boolean {
  const parts = messages.at(-1)?.parts ?? [];
  return parts.some(({ type }) => type === "text" || type === "tool-ask");
}
