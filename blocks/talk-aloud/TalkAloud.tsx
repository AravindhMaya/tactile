"use client";

import { useEffect, useImperativeHandle, useMemo, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode, type Ref } from "react";
import LiveStatus from "./LiveStatus";
import { clock, elapsedSeconds, nextRate, sentenceBack, sentenceNext, splitWords, totalSeconds } from "./logic";
import { PillPlayer, RingPlayer } from "./Players";
import { tokens, type Fill, type Highlight, type Tone } from "./theme";
import type { TalkAloudHandle, TalkState } from "./types";
import { useSpeech } from "./useSpeech";
import Words from "./Words";

export interface TalkAloudProps {
  /** The reply. */
  text: string;
  /** `read`: the reply is written and a speaker button reads it. `live`: a voice reply, its words appear as they are said. */
  mode?: "read" | "live";
  /** How the words being said are marked. */
  highlight?: Highlight;
  /** Highlight colour. Use the same colour on your voice light so they read as one voice. */
  tone?: Tone;
  /** Read mode: `pill` grows out of the speaker into a small player; `ring` turns the speaker into a progress ring. */
  player?: "pill" | "ring";
  /** Speak out loud. Off: the words still move, at the estimated pace. */
  sound?: boolean;
  /** Language of the voice, as a BCP 47 tag. */
  lang?: string;
  /** Live mode: show "Thinking" while you wait for the reply. */
  thinking?: boolean;
  /** Live mode: start speaking as soon as `text` arrives. */
  autoPlay?: boolean;
  /** Read mode: buttons to show before the speaker, like Copy and Retry. */
  actions?: ReactNode;
  /** Read mode: pulse the speaker until it is first used. */
  hint?: boolean;
  fill?: Fill;
  /** Called when the state changes, for example to drive a voice light. */
  onStateChange?: (state: TalkState) => void;
  /** Called on each word as it is said. */
  onWord?: (index: number) => void;
  ref?: Ref<TalkAloudHandle>;
  className?: string;
}

const subscribe = (cb: () => void) => {
  const q = window.matchMedia("(prefers-reduced-motion: reduce)");
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
};
const useReducedMotion = () => useSyncExternalStore(subscribe, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);

const HIGHLIGHTS: ReadonlyArray<Highlight> = ["glide", "spotlight", "marker", "aurora", "tracer"];
const SAY: Partial<Record<TalkState, string>> = { speaking: "Reading aloud", paused: "Paused", cut: "Stopped. Listening.", done: "Finished reading" };

/** A reply you can hear. The words being said are marked as the voice reaches them. */
export default function TalkAloud({
  text, mode = "read", highlight = "glide", tone = "amber", player = "pill", sound = true, lang, thinking = false, autoPlay = true,
  actions, hint = false, fill, onStateChange, onWord, ref, className = "",
}: TalkAloudProps) {
  // Bad values from an app fall back to the defaults instead of breaking the reply.
  const words = useMemo(() => splitWords(typeof text === "string" ? text : ""), [text]);
  const mark: Highlight = HIGHLIGHTS.includes(highlight) ? highlight : "glide";
  const [rate, setRate] = useState(1);
  const [heard, setHeard] = useState(-1);
  const [cut, setCut] = useState(false);
  const [showUnsaid, setShowUnsaid] = useState(false);
  const [used, setUsed] = useState(false);
  const reduced = useReducedMotion();
  const live = mode === "live";
  const speech = useSpeech({ words, rate, sound, lang, onWord: (i) => { setHeard((h) => Math.max(h, i)); onWord?.(i); } });
  const { play, pause, reset, stop } = speech;

  const state: TalkState = live && thinking && !words.length ? "thinking" : cut ? "cut" : speech.status;
  useEffect(() => onStateChange?.(state), [state, onStateChange]);

  // A new reply starts clean, and a live one speaks as soon as it arrives.
  useEffect(() => {
    reset();
    setHeard(-1);
    setCut(false);
    if (live && autoPlay && words.length) play(0);
  }, [words, live, autoPlay, play, reset]);

  const go = (from: number) => {
    setCut(false);
    setShowUnsaid(false);
    setUsed(true);
    play(from);
  };
  const toggle = () => (speech.status === "speaking" ? pause() : go(speech.status === "idle" || speech.status === "done" ? 0 : speech.resumeAt()));
  const interrupt = () => {
    if (!live || (speech.status !== "speaking" && speech.status !== "paused")) return;
    stop();
    setCut(true);
    setShowUnsaid(false);
  };
  const changeRate = () => {
    const r = nextRate(rate);
    setRate(r);
    // The engine can't change speed mid-sentence, so carry on from the current word at the new speed.
    if (speech.status === "speaking") play(Math.max(0, speech.index), r);
  };

  useImperativeHandle(ref, () => ({
    play: (from = 0) => go(from),
    pause,
    resume: () => go(live ? heard + 1 : speech.resumeAt()),
    interrupt,
    stop: () => { reset(); setCut(false); },
  }));

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === " " && (e.target as HTMLElement).closest("button")) return;
    if (e.key === " " && state !== "idle" && state !== "thinking") { e.preventDefault(); toggle(); }
    else if (e.key === "Escape") interrupt();
    else if (e.key === "ArrowLeft" && speech.index > 0) go(sentenceBack(words, speech.index));
    else if (e.key === "ArrowRight") {
      const n = sentenceNext(words, speech.index);
      if (n > 0 && (!live || n <= heard)) go(n);
    }
  };

  const active = speech.status === "speaking" || speech.status === "paused";
  const shown = live ? (state === "done" ? words.length - 1 : heard) : words.length - 1;
  const time = `${clock(elapsedSeconds(words, speech.index, rate))} / ${clock(totalSeconds(words, rate))}`;
  const Player = player === "ring" ? RingPlayer : PillPlayer;

  return (
    <div role="group" aria-label={live ? "Spoken reply" : "Reply"} onKeyDown={onKeyDown} style={tokens(fill, tone)} className={`flex min-w-0 flex-col gap-2.5 text-(--ta-ink) ${className}`}>
      {(shown >= 0 || !live) && (
        <Words
          words={words} current={speech.index} shown={shown} active={active && !cut} paused={speech.status === "paused"} highlight={mark}
          cut={cut} showUnsaid={showUnsaid} arrive={live} startedAt={speech.startedAt} rate={rate} reduced={reduced}
          onPick={(i) => go(i)}
        />
      )}
      {live ? (
        <LiveStatus
          state={state} rate={rate} blocked={speech.blocked} unsaid={Math.max(0, words.length - heard - 1)} showUnsaid={showUnsaid}
          onToggle={toggle} onRate={changeRate} onShowUnsaid={() => setShowUnsaid((v) => !v)} onContinue={() => go(heard + 1)}
          onSound={() => go(Math.max(0, speech.index))} onAgain={() => go(0)}
        />
      ) : (
        <div className="flex min-h-9 flex-wrap items-center gap-1">
          {actions}
          <Player
            status={speech.status} progress={words.length ? (speech.index + 1) / words.length : 0} time={time} rate={rate}
            onToggle={toggle} onRate={changeRate} onClose={() => { reset(); setUsed(true); }} hint={hint && !used}
          />
        </div>
      )}
      <span role="status" className="sr-only">{SAY[state] ?? ""}</span>
    </div>
  );
}
