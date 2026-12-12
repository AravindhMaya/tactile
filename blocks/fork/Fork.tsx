"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ChipField, Chips, Field, OptionList } from "./Options";
import { Receipt } from "./Receipt";
import { usePhone } from "./usePhone";
import { buildAnswer, buttonLabel, lookOf, optionsOf, problem, recommendedIds, sentenceOf, splitAround, startingText, typeOf, yesLabel } from "./logic";
import { tokens, ui } from "./styles";
import type { ForkAnswer, ForkLook, ForkQuestion, ForkStatus } from "./types";

export type * from "./types";

export interface ForkProps {
  question: ForkQuestion;
  /** Where the question is. Leave it out and Fork keeps track itself. */
  status?: ForkStatus;
  /** The answer to show in the receipt, when you control `status`. */
  answer?: ForkAnswer;
  /** How the question looks. "auto" lets the data decide. */
  look?: ForkLook | "auto";
  /** Control which options are highlighted, for demos. Touching an option still calls `onSelectedChange`. */
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Text to show in the answer field, for demos. */
  typed?: string;
  /** Draw the main control as pressed, for demos. */
  pressing?: boolean;
  fill?: "light" | "dark";
  /** Announce the receipt to screen readers. */
  announce?: boolean;
  /** Phone layout: every single-choice question is tap-to-send rows. Left out, it follows the screen width. */
  phone?: boolean;
  /** Move keyboard focus to the first control when it appears. For a question that follows an answer. */
  focusOnMount?: boolean;
  onAnswer?: (answer: ForkAnswer) => void;
  onSkip?: () => void;
  /** "Change answer" was pressed. Move `status` back to "asking". */
  onChange?: () => void;
  onUndo?: () => void;
  className?: string;
}

/** One question from the agent. Remount with a new `key` for each question, so picks and typing start fresh. */
export default function Fork({ question, status, answer, look: lookProp = "auto", selected, onSelectedChange, typed, pressing, phone: phoneProp, fill, announce = true, focusOnMount, onAnswer, onSkip, onChange, onUndo, className = "" }: ForkProps) {
  const kind = typeOf(question);
  const options = optionsOf(question);
  const recommended = recommendedIds(question);
  const [mine, setMine] = useState(recommended);
  const [typing, setTyping] = useState(() => startingText(question));
  const [opened, setOpened] = useState(false);
  const [local, setLocal] = useState<{ status: ForkStatus; answer?: ForkAnswer }>({ status: "asking" });
  const [error, setError] = useState("");
  const reduced = useReducedMotion();
  const titleId = useId();
  const sent = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  const shown = status ?? local.status;
  const given = answer ?? local.answer;
  const picked = selected ?? mine;
  const text = typed ?? typing;
  const screen = usePhone();
  const phone = phoneProp ?? screen;
  const wide = opened && kind === "one" ? "list" : lookOf(question, lookProp);
  const look = phone && kind === "one" && wide !== "text" ? "rows" : wide;

  useEffect(() => {
    sent.current = false;
  }, [shown]);

  useEffect(() => {
    if (focusOnMount) root.current?.querySelector<HTMLElement>("button, input")?.focus({ preventScroll: true });
  }, [focusOnMount]);

  const pick = (ids: string[]) => {
    setMine(ids);
    onSelectedChange?.(ids);
    setError("");
  };
  const send = (ids: string[], said: string) => {
    const found = problem(question, ids, said);
    if (found) return setError(found);
    if (sent.current) return;
    sent.current = true;
    const next = buildAnswer(question, ids, said);
    setLocal({ status: "answered", answer: next });
    onAnswer?.(next);
  };
  const toggle = (id: string) => {
    if (kind === "many") return pick(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
    setTyping("");
    pick([id]);
  };
  const type = (value: string) => {
    setTyping(value);
    setError("");
    if (kind !== "one") return;
    if (value.trim()) pick([]);
    else if (picked.length === 0) pick(recommended);
  };
  const skip = () => {
    if (sent.current) return;
    sent.current = true;
    setLocal({ status: "skipped" });
    onSkip?.();
  };
  const change = () => {
    setLocal({ status: "asking" });
    onChange?.();
  };
  const undo = () => {
    setLocal({ status: "asking" });
    setOpened(false);
    setMine(recommended);
    setTyping(startingText(question));
    onUndo?.();
  };

  const go = `${ui.primary} min-w-0 max-w-full data-[pressed=true]:scale-[0.97] ${phone ? "w-full" : ""}`;
  const foot = phone ? "mt-2 flex flex-col items-stretch gap-1" : "mt-2 flex items-center gap-1";
  const pressed = pressing ? "true" : undefined;
  const skipButton = (
    <button type="button" onClick={skip} className={ui.ghost}>
      Skip
    </button>
  );
  const alert = error && (
    <p role="alert" className={`m-0 mt-2 text-xs ${ui.warn}`}>
      {error}
    </p>
  );
  const { text: spoken, label } = sentenceOf(question);
  const [before, mark, after] = splitAround(spoken, label);
  const lead =
    look === "sentence" ? (
      <p id={titleId} className="m-0 text-[15px] leading-relaxed [overflow-wrap:anywhere]">
        {before}
        {mark && <span className="font-medium underline decoration-[1.5px] underline-offset-4">{mark}</span>}
        {after}
      </p>
    ) : (
      <p id={titleId} className="m-0 text-[15px] leading-relaxed [overflow-wrap:anywhere]">
        {question.question}
      </p>
    );
  const ownField = <Field value={text} onChange={type} onEnter={() => send(picked, text)} placeholder={question.placeholder || "Type your own answer"} label="Your own answer" />;

  return (
    <div ref={root} style={tokens(fill)} data-theme={fill} data-status={shown} data-look={look} role="group" aria-labelledby={titleId} className={`w-full min-w-0 text-(--f-ink) ${className}`}>
      <motion.div key={shown === "asking" ? look : shown} initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {shown !== "asking" ? (
          <Receipt question={question} status={shown} answer={given} announce={announce} onChange={change} onUndo={onUndo || status === undefined ? undo : undefined} />
        ) : (
          <>
            {lead}
            {question.why && <p className={`m-0 mt-1 text-xs [overflow-wrap:anywhere] ${ui.muted}`}>{question.why}</p>}

            {kind === "many" && look === "list" && <p className={`m-0 mt-1 text-xs ${ui.muted}`}>Select all that apply</p>}

            {look === "rows" && (
              <div className="mt-2">
                <OptionList options={options} selected={picked} recommended={recommended} multiple={false} tap label={question.question} onToggle={(id) => send([id], "")} />
                {ownField}
                {alert}
                <div className={foot}>
                  {text.trim() && (
                    <button type="button" onClick={() => send([], text)} className={go}>
                      Send answer
                    </button>
                  )}
                  {skipButton}
                </div>
              </div>
            )}

            {look === "sentence" && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" data-pressed={pressed} onClick={() => send(recommended, "")} className={go}>
                  <span className="min-w-0 truncate">{yesLabel(question)}</span>
                </button>
                <button type="button" onClick={() => setOpened(true)} className={`${ui.chip} h-12`}>
                  {question.more?.trim() || "Show other options"}
                </button>
                {skipButton}
              </div>
            )}

            {look === "chips" && (
              <div className="mt-3">
                <Chips options={options} selected={picked} recommended={recommended} label={question.question} pressing={pressing} onPick={(id) => send([id], "")}>
                  <ChipField value={text} onChange={type} onSend={() => send([], text)} placeholder="Something else…" label="Your own answer" />
                </Chips>
                {alert}
                <div className="mt-1 flex items-center gap-1">
                  {skipButton}
                </div>
              </div>
            )}

            {look === "list" && (
              <div className="mt-2">
                <OptionList options={options} selected={picked} recommended={recommended} multiple={kind === "many"} label={question.question} onToggle={toggle} />
                {ownField}
                {alert}
                <div className={foot}>
                  <button type="button" data-pressed={pressed} onClick={() => send(picked, text)} className={go}>
                    <span className="min-w-0 truncate">{buttonLabel(question, picked, text)}</span>
                  </button>
                  {skipButton}
                </div>
              </div>
            )}

            {look === "text" && (
              <div className="mt-3">
                <Field bare value={text} onChange={type} onEnter={() => send([], text)} placeholder={question.placeholder || "Type your answer"} label={question.question} />
                {alert}
                <div className={foot}>
                  <button type="button" data-pressed={pressed} onClick={() => send([], text)} className={go}>
                    <span className="min-w-0 truncate">{buttonLabel(question, [], text)}</span>
                  </button>
                  {skipButton}
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
