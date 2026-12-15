"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { safeRate, wordAtChar, wordMs, type Word } from "./logic";

export type SpeechStatus = "idle" | "speaking" | "paused" | "done";

interface Options {
  words: ReadonlyArray<Word>;
  rate: number;
  /** Speak out loud. Off: the words still move, timed by estimate. */
  sound: boolean;
  lang?: string;
  /** Called each time the voice reaches a new word. */
  onWord?: (index: number) => void;
}

const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);
/** Browsers block sound until the page has been touched. */
const touched = () => typeof navigator === "undefined" || !("userActivation" in navigator) || navigator.userActivation.hasBeenActive;

/**
 * Speaks words with the browser's voice and reports which word is being said.
 * It follows the speech engine's word events where it sends them, and otherwise times words by estimate,
 * so the words move the same with sound off, in browsers without word events, or before the page is touched.
 */
export function useSpeech({ words, rate, sound, lang = "en-US", onWord }: Options) {
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const [index, setIndex] = useState(-1);
  /** Sound was wanted but the browser blocked it; a tap on the page lets it through. */
  const [blocked, setBlocked] = useState(false);
  const startedAt = useRef(0);
  const run = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const live = useRef({ words, rate, sound, lang, onWord, index: -1 });
  // The latest options, read when speaking starts, so the controls below never change identity.
  Object.assign(live.current, { words, rate, sound, lang, onWord });

  const stop = useCallback(() => {
    run.current++;
    clearTimeout(timer.current);
    synth()?.cancel();
  }, []);

  const reach = useCallback((i: number) => {
    if (live.current.index === i) return;
    live.current.index = i;
    startedAt.current = performance.now();
    setIndex(i);
    live.current.onWord?.(i);
  }, []);

  const finish = useCallback(() => {
    stop();
    reach(live.current.words.length - 1);
    setStatus("done");
  }, [reach, stop]);

  /** Start speaking from a word. Pass `atRate` when the speed has just changed. */
  const play = useCallback((from = 0, atRate?: number) => {
    stop();
    const my = run.current;
    const { words: all, sound: loud, lang: tongue } = live.current;
    const r = safeRate(atRate ?? live.current.rate);
    if (!all.length) return setStatus("done");
    const start = Math.min(Math.max(0, from), all.length - 1);
    live.current.index = start - 1;
    setStatus("speaking");
    let heard = false;
    // The estimate keeps the words moving until the engine reports its first word, and for the whole reply if it never does.
    const tick = (k: number) => {
      if (my !== run.current || heard) return;
      if (k >= all.length) return finish();
      reach(k);
      timer.current = setTimeout(() => tick(k + 1), wordMs(all[k]!.text) / r);
    };
    const engine = synth();
    const allowed = touched();
    setBlocked(loud && !!engine && !allowed);
    if (loud && engine && allowed) {
      const spoken = all.slice(start).map((w) => w.text).join(" ");
      const u = new SpeechSynthesisUtterance(spoken);
      u.rate = r;
      u.lang = tongue;
      u.onboundary = (e) => {
        if (my !== run.current || (e.name && e.name !== "word")) return;
        heard = true;
        clearTimeout(timer.current);
        const k = wordAtChar(all, start, e.charIndex);
        reach(k);
        // Some voices go quiet mid-reply without ending (Chrome's online voices after about 15 s).
        // If the next word is long overdue, the estimate carries the words on to the end.
        timer.current = setTimeout(() => {
          heard = false;
          tick(k + 1);
        }, (wordMs(all[k]!.text) * 3) / r + 1500);
      };
      u.onend = () => {
        if (my === run.current && heard) finish();
      };
      u.onpause = () => clearTimeout(timer.current);
      u.onerror = (e) => {
        if (my === run.current && e.error === "not-allowed") setBlocked(true);
      };
      engine.speak(u);
    }
    tick(start);
  }, [finish, reach, stop]);

  const pause = useCallback(() => {
    stop();
    setStatus((s) => (s === "speaking" ? "paused" : s));
  }, [stop]);

  /** Stop and forget the place, for a new reply. */
  const reset = useCallback(() => {
    stop();
    live.current.index = -1;
    setIndex(-1);
    setStatus("idle");
    setBlocked(false);
  }, [stop]);

  /** Where play() should carry on from. */
  const resumeAt = () => (index + 1 >= words.length ? 0 : index + 1);

  // Turning sound on or off mid-reply carries on from the current word.
  const speaking = useRef(false);
  useEffect(() => {
    speaking.current = status === "speaking";
  }, [status]);
  const firstSound = useRef(true);
  useEffect(() => {
    if (firstSound.current) {
      firstSound.current = false;
      return;
    }
    if (speaking.current) play(Math.max(0, live.current.index));
  }, [sound, play]);

  useEffect(() => stop, [stop]);

  return { status, index, blocked, startedAt, play, pause, stop, reset, resumeAt, setStatus };
}
