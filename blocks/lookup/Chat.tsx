import { ArrowUp } from "lucide-react";
import { type KeyboardEvent, useState, type FormEvent } from "react";
import type { LookupMessage } from "./data";
import { selectContents } from "./useSelection";

/** Enter selects the focused paragraph; Enter again presses the pill. */
function onParagraphKey(e: KeyboardEvent<HTMLParagraphElement>) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const root = e.currentTarget.closest("[data-lookup]");
  if (window.getSelection()?.containsNode(e.currentTarget.firstChild!, true)) root?.querySelector<HTMLButtonElement>("[data-lookup-pill] button")?.focus();
  else selectContents(e.currentTarget);
}

/** The main conversation. Assistant text is what people will select from. */
export function Thread({ messages }: { messages: ReadonlyArray<LookupMessage> }) {
  return (
    <div role="log" aria-label="Conversation" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto outline-offset-[-2px] outline-(--s-ink) focus-visible:outline-2">
      <ol className="mx-auto flex w-full max-w-[680px] flex-col gap-6 px-5 py-6 @min-[520px]:pr-16">
        {messages.map((m) => (
          <li key={m.id} className={m.role === "user" ? "max-w-[80%] self-end rounded-[20px_20px_6px_20px] bg-(--s-soft) px-4 py-2.5" : ""}>
            <span className="sr-only">{m.role === "user" ? "You: " : "Assistant: "}</span>
            <div data-message-id={m.role === "assistant" ? m.id : undefined} className="flex flex-col gap-3">
              {m.text.split("\n\n").map((p, i) => (
                <p key={i} {...(m.role === "assistant" && { tabIndex: 0, onKeyDown: onParagraphKey, "aria-keyshortcuts": "Enter" })} className="rounded-sm outline-offset-4 outline-(--s-ink) focus-visible:outline-2">
                  {p}
                </p>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Reply box for the main chat. */
export function Composer({ onSend }: { onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  const ready = text.trim().length > 0;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    onSend(text.trim());
    setText("");
  };
  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-[680px] shrink-0 px-5 pb-5 @min-[520px]:pr-16">
      <div className="flex h-14 items-center gap-2 rounded-full border border-(--s-line) bg-(--s-card) pr-2.5 pl-5 focus-within:border-(--s-muted)">
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" placeholder="Reply to the main chat…" autoComplete="off" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none! placeholder:text-(--s-muted)" />
        <button type="submit" aria-label="Send" disabled={!ready} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-(--s-ink) text-(--s-card) outline-offset-2 outline-(--s-ink) focus-visible:outline-2 disabled:cursor-default disabled:opacity-25">
          <ArrowUp size={16} aria-hidden />
        </button>
      </div>
    </form>
  );
}
