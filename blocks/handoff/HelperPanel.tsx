"use client";

import { useState, type FormEvent } from "react";
import { line } from "./logic";
import { edge, ui, wash } from "./styles";
import type { Helper } from "./types";

export interface HelperActions {
  /** An answer to the helper's question. */
  onAnswer?: (id: string, answer: string) => void;
  /** A new instruction for this helper only. */
  onSend?: (id: string, text: string) => void;
  onStop?: (id: string) => void;
  onRetry?: (id: string) => void;
}

interface PanelProps {
  helper: Helper;
  id: string;
  /** The open card's colour, so the two read as one piece. */
  colour: string;
  /** Where the card is, as a percentage across the panel. */
  notch: number;
  /** A message is half written, so the panel should not be swapped away. */
  onDraft: (writing: boolean) => void;
}

/** Everything about one helper, and what you can do to it. A control without a callback is not shown. */
export function HelperPanel({ helper, id, colour, notch, onDraft, onAnswer, onSend, onStop, onRetry }: HelperActions & PanelProps) {
  const [text, setText] = useState("");
  const write = (next: string) => {
    setText(next);
    onDraft(next.trim() !== "");
  };
  const { status, question } = helper;
  const running = status === "working" || status === "waiting" || status === "queued" || status === "needs-you";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend?.(helper.id, text.trim());
    write("");
  };

  return (
    <div id={id} role="group" aria-label={`${helper.name} details`} style={{ background: wash(colour, 10), borderColor: colour }} className="relative flex min-w-0 flex-col gap-2.5 rounded-[18px] border p-3">
      {/* The notch joins the panel to its card. */}
      <span aria-hidden="true" className="absolute -top-[6px] size-[11px] -translate-x-1/2 rotate-45 border-t border-l" style={{ left: `${notch}%`, background: wash(colour, 10), borderColor: edge(colour, 100) }} />
      <p className="m-0 text-[13px] [overflow-wrap:anywhere]">
        <span className="font-medium">{helper.name}</span>
        {helper.task && <span className={ui.muted}>: {helper.task}</span>}
      </p>
      {!(status === "needs-you" && question) && (
        <p className={`m-0 text-xs [overflow-wrap:anywhere] ${ui.muted}`}>{status === "failed" || status === "working" ? helper.detail || line(helper) : line(helper)}</p>
      )}

      {status === "needs-you" && question && (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-sm [overflow-wrap:anywhere]">{question.text}</p>
          {onAnswer && (
            <div className="flex flex-wrap gap-2">
              {(question.options ?? []).map((o, i) => (
                <button key={o} type="button" onClick={() => onAnswer(helper.id, o)} className={`${i === 0 ? ui.primary : ui.soft} max-w-full`}>
                  <span className="truncate">{o}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {onSend && status !== "stopped" && (
        <form onSubmit={submit} className="flex min-w-0 items-center gap-2 rounded-full border border-(--h-line) py-0.5 pr-0.5 pl-4 focus-within:border-(--h-ink)">
          <input value={text} onChange={(e) => write(e.target.value)} aria-label={`Message ${helper.name}`} placeholder={`Tell ${helper.name} something`} className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none @md:text-sm" />
          <button type="submit" className={`${ui.soft} h-10`}>Send</button>
        </form>
      )}

      <div className="flex flex-wrap gap-2 empty:hidden">
        {onRetry && (status === "failed" || status === "stopped") && (
          <button type="button" onClick={() => onRetry(helper.id)} className={ui.primary}>Retry</button>
        )}
        {onStop && status === "failed" && (
          <button type="button" onClick={() => onStop(helper.id)} className={ui.soft}>Continue without it</button>
        )}
        {onStop && running && (
          <button type="button" onClick={() => onStop(helper.id)} className={ui.soft}>Stop</button>
        )}
      </div>
    </div>
  );
}
