"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CircleQuestionMark } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Field, OptionList } from "./Options";
import { Receipt } from "./Receipt";
import { buildAnswer, buttonLabel, describe, effectOf, optionsOf, problem, recommendedIds, startingText, typeOf } from "./logic";
import { tokens, ui } from "./styles";
import type { ForkAnswer, ForkLayout, ForkQuestion, ForkStatus } from "./types";

export type * from "./types";

export interface ForkProps {
  question: ForkQuestion;
  /** Where the question is. Leave it out and Fork keeps track itself. */
  status?: ForkStatus;
  /** The answer to show in the receipt, when you control `status`. */
  answer?: ForkAnswer;
  /** "card" shows every option. "line" shows the recommendation with Go ahead and Change. */
  layout?: ForkLayout;
  /** Control which options are highlighted, for demos. Touching an option still calls `onSelectedChange`. */
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Draw the main button as pressed, for demos. */
  pressing?: boolean;
  fill?: "light" | "dark";
  /** Announce the receipt to screen readers. */
  announce?: boolean;
  onAnswer?: (answer: ForkAnswer) => void;
  onSkip?: () => void;
  /** "Change answer" was pressed. Move `status` back to "asking". */
  onChange?: () => void;
  onUndo?: () => void;
  className?: string;
}

/** Remount with a new `key` for each question, so picks and typing start fresh. */
export default function Fork({ question, status, answer, layout = "card", selected, onSelectedChange, pressing, fill, announce = true, onAnswer, onSkip, onChange, onUndo, className = "" }: ForkProps) {
  const kind = typeOf(question);
  const options = optionsOf(question);
  const recommended = recommendedIds(question);
  const [mine, setMine] = useState(recommended);
  const [text, setText] = useState(() => startingText(question));
  const [opened, setOpened] = useState(false);
  const [local, setLocal] = useState<{ status: ForkStatus; answer?: ForkAnswer }>({ status: "asking" });
  const [error, setError] = useState("");
  const reduced = useReducedMotion();
  const titleId = useId();
  const sent = useRef(false);

  const shown = status ?? local.status;
  const given = answer ?? local.answer;
  const picked = selected ?? mine;
  const lineReady = kind === "text" ? text.trim().length > 0 : recommended.length > 0;
  const view = shown !== "asking" ? "receipt" : layout === "line" && lineReady && !opened ? "line" : "card";

  /** A second press can't answer twice while your app catches up. */
  useEffect(() => {
    sent.current = false;
  }, [shown]);

  const pick = (ids: string[]) => {
    setMine(ids);
    onSelectedChange?.(ids);
    setError("");
  };
  const toggle = (id: string) => {
    if (kind === "many") pick(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
    else {
      setText("");
      pick([id]);
    }
  };
  const type = (value: string) => {
    setText(value);
    setError("");
    if (kind !== "one") return;
    if (value.trim()) pick([]);
    else if (picked.length === 0) pick(recommended);
  };

  const send = (ids: string[], typed: string) => {
    const problemFound = problem(question, ids, typed);
    if (problemFound) return setError(problemFound);
    if (sent.current) return;
    sent.current = true;
    const next = buildAnswer(question, ids, typed);
    setLocal({ status: "answered", answer: next });
    onAnswer?.(next);
  };
  const skip = () => {
    if (sent.current) return;
    sent.current = true;
    setLocal({ status: "skipped" });
    onSkip?.();
  };
  const change = () => {
    setLocal({ status: "asking" });
    setOpened(true);
    onChange?.();
  };
  const undo = () => {
    setLocal({ status: "asking" });
    setOpened(false);
    setMine(recommended);
    setText(startingText(question));
    onUndo?.();
  };

  const go = `${ui.primary} min-w-0 truncate ${view === "line" ? "flex-1 @sm:flex-none" : "flex-1"} data-[pressed=true]:scale-[0.97]`;
  const heading = (
    <>
      <p className={`m-0 flex items-center gap-1.5 text-xs ${ui.muted}`}>
        <CircleQuestionMark size={14} aria-hidden="true" />
        Needs your input
      </p>
      <p id={titleId} className={`m-0 mt-1 font-medium [overflow-wrap:anywhere] ${view === "line" ? "text-sm" : "text-base"}`}>
        {question.question}
      </p>
    </>
  );

  return (
    <div style={tokens(fill)} data-theme={fill} data-status={shown} data-view={view} role="group" aria-labelledby={titleId} className={`@container w-full min-w-0 max-w-[440px] rounded-[26px] border border-(--f-line) bg-(--f-card) p-4 text-(--f-ink) ${className}`}>
      <motion.div key={view} initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {view === "receipt" && <Receipt question={question} status={shown === "skipped" ? "skipped" : "answered"} answer={given} announce={announce} onChange={change} onUndo={onUndo || status === undefined ? undo : undefined} />}

        {view === "line" && (
          <div className="flex flex-col gap-3 @sm:flex-row @sm:items-center">
            <div className="min-w-0 flex-1">
              {heading}
              <p className="m-0 mt-1.5 text-sm [overflow-wrap:anywhere]">
                <span className="font-medium">{kind === "text" ? describe(question, [], text) : describe(question, recommended)}</span>
                {kind !== "text" && <span className={`ml-1.5 text-[11px] ${ui.muted}`}>Recommended</span>}
              </p>
              {effectOf(question, recommended) && <p className={`m-0 mt-0.5 text-xs [overflow-wrap:anywhere] ${ui.muted}`}>{effectOf(question, recommended)}</p>}
            </div>
            <div className="flex gap-2 @sm:shrink-0">
              <button type="button" data-pressed={pressing ? "true" : undefined} onClick={() => send(kind === "text" ? [] : recommended, kind === "text" ? text : "")} className={go}>
                {question.cta?.trim() || "Go ahead"}
              </button>
              <button type="button" onClick={() => setOpened(true)} className={`${ui.secondary} h-12`}>
                Change
              </button>
            </div>
          </div>
        )}

        {view === "card" && (
          <div>
            {heading}
            {question.why && <p className={`m-0 mt-1 text-xs [overflow-wrap:anywhere] ${ui.muted}`}>{question.why}</p>}
            <div className="mt-3">
              {kind === "text" ? (
                <Field bare value={text} onChange={type} onEnter={() => send([], text)} placeholder={question.placeholder || "Type your answer"} label={question.question} on />
              ) : (
                <div className="flex flex-col gap-1.5">
                  <OptionList options={options} selected={picked} recommended={recommended} multiple={kind === "many"} label={question.question} onToggle={toggle} />
                  <Field value={text} onChange={type} onEnter={() => send(picked, text)} placeholder={question.placeholder || "Something else? Type it here"} label="Your own answer" on={text.trim().length > 0} square={kind === "many"} />
                </div>
              )}
            </div>
            <p className={`m-0 mt-3 text-xs ${ui.muted}`}>Paused. Nothing changes until you answer.</p>
            {error && (
              <p role="alert" className={`m-0 mt-2 text-xs ${ui.warn}`}>
                {error}
              </p>
            )}
            <div className="mt-2 flex items-center gap-1">
              <button type="button" data-pressed={pressing ? "true" : undefined} onClick={() => send(picked, text)} className={go}>
                {buttonLabel(question, picked, text)}
              </button>
              <button type="button" onClick={skip} className={ui.ghost}>
                Skip
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
