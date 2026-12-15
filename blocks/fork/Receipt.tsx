"use client";

import { Check, SkipForward } from "lucide-react";
import { receiptText } from "./logic";
import { ui } from "./styles";
import type { ForkAnswer, ForkQuestion, ForkStatus } from "./types";

interface Props {
  question: ForkQuestion;
  status: Exclude<ForkStatus, "asking">;
  answer?: ForkAnswer;
  announce: boolean;
  onChange: () => void;
  onUndo?: () => void;
}

/** What is left in the chat once the question is answered or skipped. */
export function Receipt({ question, status, answer, announce, onChange, onUndo }: Props) {
  const skipped = status === "skipped" || !answer;
  const Icon = skipped ? SkipForward : Check;
  const undoable = question.undoable !== false;
  return (
    <div>
      <div role="status" aria-live={announce ? "polite" : "off"} className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-(--f-soft)">
          <Icon size={16} aria-hidden="true" />
        </span>
        <p className="m-0 min-w-0 flex-1 pt-1 text-sm [overflow-wrap:anywhere]">
          {skipped ? "Skipped. I’ll leave this for now." : receiptText(question, answer)}
          {!skipped && question.result && <span className={`mt-0.5 block text-xs [overflow-wrap:anywhere] ${ui.muted}`}>{question.result}</span>}
        </p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={onChange} className={ui.secondary}>
          Change answer
        </button>
        {!skipped && undoable && onUndo && (
          <button type="button" onClick={onUndo} className={ui.secondary}>
            Undo
          </button>
        )}
      </div>
    </div>
  );
}
