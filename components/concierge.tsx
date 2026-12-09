"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, isToolUIPart, type UIMessage } from "ai";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { timeZone } from "@/lib/client";
import { Notice, Thinking } from "./bits";

const STARTERS = [
  "Where should we eat tonight?",
  "We just tried a new place",
  "Find us somewhere new this weekend",
  "Help us plan our next date night",
];

type ToolPart = {
  type: string;
  state: string;
  output?: unknown;
};

/** One short line describing what a tool call did, in the couple's terms. */
function toolLine(part: ToolPart): { text: string; pending: boolean } | null {
  const name = part.type.replace(/^tool-/, "");
  const pending = part.state === "input-streaming" || part.state === "input-available";
  const failed = part.state === "output-error";
  const out = (part.output ?? {}) as Record<string, unknown>;

  switch (name) {
    case "web_search":
      return { text: pending ? "Searching the web" : failed ? "The web search failed" : "Searched the web", pending };
    case "savePlace":
      if (pending) return { text: "Saving the place", pending };
      if (failed) return { text: "Couldn't save that place", pending };
      return out.saved
        ? { text: `Saved ${out.name} to ${out.status === "wishlist" ? "your wishlist" : "your places"}`, pending }
        : { text: `${out.name ?? "That place"} is already on your list`, pending };
    case "updatePlace":
      if (pending) return { text: "Updating the place", pending };
      return { text: out.updated ? `Updated ${out.name}` : "Couldn't find that place to update", pending };
    case "logVisit":
      if (pending) return { text: "Logging your visit", pending };
      return { text: out.logged ? `Logged a visit to ${out.name}` : "Couldn't find that place to log", pending };
    case "setDateNight":
      if (pending) return { text: "Setting date night", pending };
      return {
        text: out.scheduled ? `Date night set for ${out.when}` : `Couldn't set that date: ${out.reason ?? "try again"}`,
        pending,
      };
    default:
      return null;
  }
}

function readableError(error: Error) {
  try {
    const parsed = JSON.parse(error.message);
    if (typeof parsed?.error === "string") return parsed.error;
  } catch {
    // Not JSON: fall through to the generic message.
  }
  return "The concierge didn't answer that time. Try again.";
}

export function Concierge({ nameA, nameB }: { nameA: string; nameB: string }) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat", body: () => ({ timeZone: timeZone() }) }),
    [],
  );

  const { messages, sendMessage, status, error, stop, clearError } = useChat({
    transport,
    // The concierge may have saved or changed places; refresh the other screens' data.
    onFinish: () => router.refresh(),
  });

  const working = status === "submitted" || status === "streaming";

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, status]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || working) return;
    clearError();
    sendMessage({ text: trimmed });
    setInput("");
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col">
      {messages.length === 0 ? (
        <div>
          <h1 className="text-5xl sm:text-6xl">Ask the concierge</h1>
          <p className="mt-3 max-w-xl text-blush-dim">
            It knows every place {nameA} and {nameB} have saved. Ask it to decide, tell it about somewhere you just
            went, or have it search for something new.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {STARTERS.map((starter) => (
              <button key={starter} type="button" className="chip" onClick={() => send(starter)}>
                {starter}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ol className="flex flex-col gap-4" aria-live="polite">
          {messages.map((message: UIMessage) => (
            <li key={message.id} className={message.role === "user" ? "self-end" : "self-start"}>
              <div
                className={
                  message.role === "user"
                    ? "max-w-[34ch] rounded-2xl rounded-br-md bg-velvet-raised px-4 py-2.5 sm:max-w-[48ch]"
                    : "max-w-[60ch]"
                }
              >
                {message.parts.map((part, index) => {
                  if (part.type === "text") {
                    return (
                      <p key={index} className="whitespace-pre-wrap">
                        {part.text}
                      </p>
                    );
                  }
                  if (isToolUIPart(part)) {
                    const line = toolLine(part as ToolPart);
                    if (!line) return null;
                    return (
                      <p key={index} className="my-1.5 text-sm text-pistachio">
                        {line.pending ? <Thinking label={line.text} /> : `✓ ${line.text}`}
                      </p>
                    );
                  }
                  return null;
                })}
              </div>
            </li>
          ))}
          {status === "submitted" ? (
            <li className="self-start text-blush-dim">
              <Thinking label="Thinking" />
            </li>
          ) : null}
        </ol>
      )}

      {error ? (
        <div className="mt-4">
          <Notice tone="error">{readableError(error)}</Notice>
        </div>
      ) : null}

      <div ref={endRef} className="h-28" />

      <form
        className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 bg-gradient-to-t from-velvet via-velvet to-transparent px-5 pt-6 pb-3 lg:bottom-0 lg:pb-6"
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
      >
        <div className="mx-auto flex max-w-2xl gap-2">
          <label htmlFor="message" className="sr-only">
            Message the concierge
          </label>
          <input
            id="message"
            className="field"
            placeholder="We're hungry and can't decide…"
            value={input}
            maxLength={1000}
            autoComplete="off"
            onChange={(event) => setInput(event.target.value)}
          />
          {working ? (
            <button type="button" className="btn btn-quiet shrink-0" onClick={() => stop()}>
              Stop
            </button>
          ) : (
            <button type="submit" className="btn btn-primary shrink-0" disabled={!input.trim()}>
              Send
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
