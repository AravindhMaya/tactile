"use client";

import { useReducedMotion } from "motion/react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import ArcTurner from "./ArcTurner";
import FlipDisplay from "./FlipDisplay";
import { formatTime } from "./time";
import { clampMinutes } from "./turner";
import { useAudio } from "./useAudio";
import { useClock, useStopwatch } from "./useClocks";
import "./tick.css";

const DARK_COLOURS: TickColor[] = ["teal", "aubergine", "midnight"];

export type TickColor = "oxblood" | "teal" | "aubergine" | "olive" | "midnight" | "clay" | "classic";

export type TickMode = "clock" | "stopwatch" | "timer";

const MODES: { id: TickMode; label: string }[] = [
  { id: "clock", label: "Clock" },
  { id: "stopwatch", label: "Stopwatch" },
  { id: "timer", label: "Timer" },
];

export interface TickProps {
  /** Colour pairing. "classic" (default) is black and white and follows `fill`. */
  color?: TickColor;
  /** Light or dark card, for the classic colour. */
  fill?: "light" | "dark";
  /** Thin border around the card. */
  stroke?: boolean;
  /** How far a flap rebounds when it lands, 0–100. */
  bounce?: number;
  /** Wait between one flipping column and the next, 0–120 ms. */
  stagger?: number;
  /** Soft click on every change. */
  sound?: boolean;
  /** Volume for clicks and the end beep, 0–100. */
  volume?: number;
  /** Mode shown first. */
  defaultMode?: TickMode;
  /** Show the Clock / Stopwatch / Timer tabs. */
  showModes?: boolean;
  /** Minutes set at the start, 0–99. */
  defaultMinutes?: number;
  /** Start the stopwatch or timer as soon as it appears. */
  autoStart?: boolean;
  /** Smaller digits, for cards and tight spaces. */
  compact?: boolean;
  /** Where Space / R work: anywhere on the page, only when Tick has focus, or not at all. */
  keyboard?: "page" | "self" | "off";
  /** Rock the dial gently until it is first turned. */
  showHint?: boolean;
  className?: string;
}

export default function Tick({
  color = "classic",
  defaultMode = "timer",
  showModes = true,
  fill = "light",
  stroke = false,
  bounce = 45,
  stagger = 45,
  sound = false,
  volume = 100,
  defaultMinutes = 5,
  autoStart = false,
  compact = false,
  keyboard = "page",
  showHint = false,
  className = "",
}: TickProps) {
  const reducedMotion = useReducedMotion() ?? false;
  const audio = useAudio();
  const [mode, setMode] = useState<TickMode>(defaultMode);
  const clock = useClock();
  const stopwatch = useStopwatch(autoStart && defaultMode === "stopwatch");
  const initial = Math.round(clampMinutes(defaultMinutes)) * 60;

  const [setTo, setSetTo] = useState(initial);
  const [left, setLeft] = useState(initial * 1000);
  const [running, setRunning] = useState(autoStart && defaultMode === "timer" && initial > 0);
  const endsAt = useRef(0);
  const timerSeconds = Math.ceil(left / 1000);
  const seconds = mode === "clock" ? clock : mode === "stopwatch" ? stopwatch.seconds : timerSeconds;

  const latest = useRef({ left, sound, volume, reducedMotion });
  latest.current = { left, sound, volume, reducedMotion };

  useEffect(() => {
    if (!running) return;
    endsAt.current = performance.now() + latest.current.left;
    const id = window.setInterval(() => {
      const next = Math.max(0, endsAt.current - performance.now());
      setLeft(next);
      if (next > 0) return;
      setRunning(false);
      if (!latest.current.reducedMotion) audio.beep(latest.current.volume / 100);
    }, 50);
    return () => window.clearInterval(id);
  }, [running, audio]);

  const lastShown = useRef(seconds);
  useEffect(() => {
    if (lastShown.current === seconds) return;
    lastShown.current = seconds;
    const now = latest.current;
    if (now.sound && !now.reducedMotion) audio.tick(now.volume / 100);
  }, [seconds, audio]);

  const turnTo = (minutes: number) => {
    audio.unlock();
    setRunning(false);
    setSetTo(minutes * 60);
    setLeft(minutes * 60_000);
  };

  const toggle = () => {
    audio.unlock();
    if (mode === "clock") return;
    if (mode === "stopwatch") {
      stopwatch.toggle();
    } else if (running) {
      setLeft(Math.max(0, endsAt.current - performance.now()));
      setRunning(false);
    } else if (left > 0) {
      setRunning(true);
    } else if (setTo > 0) {
      setLeft(setTo * 1000);
      setRunning(true);
    }
  };

  const reset = () => {
    if (mode === "stopwatch") stopwatch.reset();
    if (mode !== "timer") return;
    setRunning(false);
    setLeft(setTo * 1000);
  };

  const active = mode === "stopwatch" ? stopwatch.running : mode === "timer" && running;
  const label = MODES.find((m) => m.id === mode)!.label;

  // Space toggles Start/Pause, R resets.
  const keys = useRef({ toggle, reset });
  keys.current = { toggle, reset };
  const handleKey = useCallback((e: KeyboardEvent | ReactKeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    const target = e.target as HTMLElement | null;
    const tag = target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
    if (e.key === " ") {
      if (tag === "BUTTON") return; // let the focused button do its own thing
      e.preventDefault();
      keys.current.toggle();
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      keys.current.reset();
    }
  }, []);

  useEffect(() => {
    if (keyboard !== "page") return;
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [keyboard, handleKey]);

  return (
    <div
      data-theme={color === "classic" ? fill : DARK_COLOURS.includes(color) ? "dark" : "light"}
      data-tick-color={color}
      className={`flex justify-center ${className}`} onKeyDown={keyboard === "self" ? handleKey : undefined}>
      <section
        aria-label="Tick"
        className={`@container flex w-full max-w-[400px] flex-col items-center gap-4 rounded-[32px] border bg-tick-card text-tick-ink ${
          compact ? "tick-compact px-4 py-5" : "px-4 py-7"
        } ${stroke ? "border-tick-line" : "border-transparent"}`}
      >
        {showModes && (
          <div role="group" aria-label="Mode" className="flex h-11 items-center gap-1 rounded-full bg-tick-soft p-1">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={m.id === mode}
                onClick={() => setMode(m.id)}
                className={`h-full rounded-full px-3.5 text-sm font-medium transition-colors @max-[270px]:px-2 ${
                  m.id === mode ? "bg-tick-card text-tick-ink shadow-sm" : "text-tick-muted hover:text-tick-ink"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
        {/* Keyed by mode, so switching shows the new time without flipping. */}
        <FlipDisplay
          key={mode}
          text={formatTime(seconds, mode === "clock")}
          label={label}
          bounce={bounce}
          stagger={stagger}
          reducedMotion={reducedMotion}
        />
        <div className="flex min-h-[72px] items-center justify-center">
          {mode === "timer" ? (
            <ArcTurner minutes={left / 60_000} onTurn={turnTo} hint={showHint} reducedMotion={reducedMotion} />
          ) : (
            <p className="text-sm text-tick-muted">{mode === "clock" ? "Local time" : "Counts up"}</p>
          )}
        </div>
        <div className="flex h-14 items-center justify-center gap-3 @max-[270px]:gap-2">
          {mode !== "clock" && (
            <>
              <button
                type="button"
                onClick={toggle}
                disabled={mode === "timer" && !running && left <= 0 && setTo <= 0}
                aria-keyshortcuts="Space"
                className="inline-flex h-14 min-w-36 items-center justify-center gap-2 rounded-full bg-tick-ink px-7 text-base font-medium text-tick-card transition-opacity hover:opacity-90 disabled:opacity-35 @max-[270px]:min-w-0 @max-[270px]:px-3.5"
              >
                {active ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
                {active ? "Pause" : "Start"}
              </button>
              <button
                type="button"
                onClick={reset}
                aria-keyshortcuts="R"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-tick-soft px-6 text-base font-medium text-tick-ink transition-colors hover:bg-tick-line @max-[270px]:px-3.5"
              >
                <RotateCcw size={18} aria-hidden="true" />
                Reset
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
