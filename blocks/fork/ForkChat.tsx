"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import Fork from "./Fork";
import { buildAnswer, lookOf, said, sentenceOf } from "./logic";
import type { ForkStory } from "./stories";
import { tokens, ui } from "./styles";
import { usePhone } from "./usePhone";
import type { ForkAnswer, ForkLook, ForkQuestion } from "./types";

/** The first `count` questions, answered the way the demo does. */
function seed(story: ForkStory, count: number): Turn[] {
  const steps = Array.isArray(story.steps) ? story.steps : [];
  return steps.slice(0, Math.max(0, count)).map((q, i) => {
    const pick = story.demo?.[i];
    return q && !pick?.skip ? { answer: buildAnswer(q, pick?.ids ?? [], pick?.text ?? "") } : {};
  });
}

/** One answered question. No answer means it was skipped. */
interface Turn {
  answer?: ForkAnswer;
}

export interface ForkChatProps {
  story: ForkStory;
  look?: ForkLook | "auto";
  fill?: "light" | "dark";
  /** Small and self-playing, for a wall tile. */
  compact?: boolean;
  /** Fill the height of the parent instead of a fixed height. For a whole chat screen. */
  full?: boolean;
  /** "auto" plays the demo loop until the first touch. Only when compact. */
  play?: "auto" | "off";
  /** Phone layout. Left out, it follows the screen width, except on a compact tile. */
  phone?: boolean;
  /** Start with this many questions already answered with the demo picks, so the chat has history. */
  start?: number;
  className?: string;
}

// How long each part of an autoplay step lasts, in ms.
const ASK = 1700;
const PICK = 1100;
const PRESS = 450;
const END = 3200;

/** A whole conversation: the request, then each question in the look its data picks, with answers as messages. */
export default function ForkChat({ story, look = "auto", fill, compact = false, full = false, play = "auto", start = 0, phone, className = "" }: ForkChatProps) {
  const reduced = useReducedMotion();
  const screen = usePhone();
  const narrow = !compact && (phone ?? screen);
  const steps: ForkQuestion[] = Array.isArray(story.steps) ? story.steps.filter((q): q is ForkQuestion => Boolean(q) && typeof q.question === "string") : [];
  const [turns, setTurns] = useState<Turn[]>(() => seed(story, start));
  const [touched, setTouched] = useState(false);
  const [phase, setPhase] = useState(0);
  const playing = play === "auto" && compact && !touched && !reduced;
  const at = turns.length;
  const done = at >= steps.length;
  const current = steps[at];
  const demo = story.demo?.[at];

  useEffect(() => {
    if (!playing) return;
    const wait = done ? END : phase === 0 ? ASK : phase === 1 ? PICK : PRESS;
    const id = window.setTimeout(() => {
      if (done) {
        setTurns([]);
        setPhase(0);
      } else if (phase < 2) {
        setPhase(phase + 1);
      } else if (current) {
        setTurns((t) => [...t, demo?.skip ? {} : { answer: buildAnswer(current, demo?.ids ?? [], demo?.text ?? "") }]);
        setPhase(0);
      }
    }, wait);
    return () => window.clearTimeout(id);
  }, [playing, phase, done, current, demo]);

  /** The first touch hands the conversation over to the visitor. */
  const takeOver = () => {
    if (playing) setTouched(true);
  };
  const add = (turn: Turn) => setTurns((t) => [...t, turn]);

  const asked = (q: ForkQuestion) => (lookOf(q, look) === "sentence" ? sentenceOf(q).text : q.question);
  const thread: ReactNode[] = [];
  steps.slice(0, at).forEach((q, i) => {
    thread.push(<Agent key={`q${i}`} reduced={Boolean(reduced)}>{asked(q)}</Agent>);
    thread.push(
      <You key={`a${i}`} reduced={Boolean(reduced)}>
        {said(q, turns[i]?.answer)}
      </You>,
    );
    if (i === at - 1 && !playing) {
      thread.push(
        <button key="change" type="button" onClick={() => setTurns((t) => t.slice(0, -1))} className="-mt-2 -mb-1 inline-flex min-h-11 cursor-pointer items-center self-end px-2 text-xs text-current/60 outline-offset-2 hover:text-(--f-ink) focus-visible:outline-2">
          Change
        </button>,
      );
    }
  });

  const demoLive = playing && phase >= 1;
  const height = full ? "h-full" : compact ? "h-[340px]" : "min-h-[360px]";

  return (
    <div
      style={tokens(fill)}
      data-theme={fill}
      data-story={story.id}
      data-playing={playing ? "true" : undefined}
      onPointerDownCapture={takeOver}
      onKeyDownCapture={takeOver}
      className={`flex w-full min-w-0 flex-col gap-3 text-(--f-ink) ${compact || full ? "justify-end" : "justify-start"} ${compact || full ? "min-h-0 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_36px)]" : ""} ${height} ${className}`}
    >
      <div role={compact ? undefined : "log"} aria-label={compact ? undefined : "Conversation"} aria-live={compact ? undefined : "polite"} className="flex min-w-0 flex-col gap-3 px-1.5">
        <You reduced={Boolean(reduced)}>{story.request}</You>
        {thread}
        {current ? (
          <motion.div key={`${at}:${playing}`} initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className={narrow ? "max-w-full" : "max-w-[92%]"}>
            <Fork
              question={current}
              look={look}
              fill={fill}
              phone={compact ? false : phone}
              selected={demoLive && demo?.ids ? demo.ids : undefined}
              typed={demoLive && demo?.text ? demo.text : undefined}
              pressing={playing ? phase === 2 : undefined}
              announce={false}
              focusOnMount={!playing && at > 0}
              onAnswer={(answer) => add({ answer })}
              onSkip={() => add({})}
            />
          </motion.div>
        ) : (
          <Agent reduced={Boolean(reduced)}>{story.closing}</Agent>
        )}
        {done && !playing && (
          <div className="flex gap-1">
            <button type="button" onClick={() => setTurns(seed(story, 0))} className={ui.ghost}>
              Start over
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const enter = (reduced: boolean) => ({ initial: reduced ? false : { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2 } }) as const;

/** The person's message. */
function You({ children, reduced }: { children: ReactNode; reduced: boolean }) {
  return (
    <motion.p {...enter(reduced)} className="m-0 max-w-[82%] self-end rounded-[18px_18px_4px_18px] bg-(--f-soft) px-3.5 py-2 text-sm [overflow-wrap:anywhere]">
      {children}
    </motion.p>
  );
}

/** The agent's message, as plain text with no bubble. */
function Agent({ children, reduced }: { children: ReactNode; reduced: boolean }) {
  return (
    <motion.p {...enter(reduced)} className="m-0 max-w-[92%] text-[15px] leading-relaxed [overflow-wrap:anywhere]">
      {children}
    </motion.p>
  );
}
