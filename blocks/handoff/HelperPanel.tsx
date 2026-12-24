"use client";

import { useState, type FormEvent } from "react";
import { line } from "./logic";
import { ui } from "./styles";
import type { Helper } from "./types";

export interface HelperActions {
  /** An answer to the helper's question. */
  onAnswer?: (id: string, answer: string) => void;
  /** A new instruction for this helper only. */
  onSend?: (id: string, text: string) => void;
  onStop?: (id: string) => void;
  onRetry?: (id: string) => void;
}

/** Everything about one helper, and what you can do to it. A control without a callback is not shown. */
export function HelperPanel({ helper, id, onAnswer, onSend, onStop, onRetry }: HelperActions & { helper: Helper; id: string }) {
  const [text, setText] = useState("");
  const { status, question } = helper;
  const running = status === "working" || status === "waiting" || status === "queued" || status === "needs-you";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend?.(helper.id, text.trim());
    setText("");
  };

  return (
    <div id={id} role="group" aria-label={`${helper.name} details`} className={`flex min-w-0 flex-col gap-2.5 rounded-[18px] p-3 ${ui.card}`}>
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
          <input value={text} onChange={(e) => setText(e.target.value)} aria-label={`Message ${helper.name}`} placeholder={`Tell ${helper.name} something`} className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none @md:text-sm" />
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
