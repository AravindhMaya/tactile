"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellRing, Phone, RotateCcw } from "lucide-react";
import Answer from "./Answer";
import { APPS, PHRASES, SAMPLE } from "./samples";
import type { AnswerAction, AnswerStatus, ConnectedApp } from "./types";

interface Props {
  fill?: "light" | "dark";
  blur?: number;
  showName?: boolean;
  pills?: "sentence" | "paragraph" | "stack";
  /** "stream" writes it live. "ready" shows a finished answer at once. "cutoff" stops partway. */
  mode?: "stream" | "ready" | "cutoff";
  compact?: boolean;
}

interface Beat {
  status: AnswerStatus;
  text?: string;
  count: number;
  ms: number;
}

function script(mode: Props["mode"], all: number): Beat[] {
  const lead: Beat[] = [
    { status: "waiting", count: 0, ms: 700 },
    { status: "working", text: PHRASES[0], count: 0, ms: 800 },
    { status: "working", text: PHRASES[1], count: 0, ms: 800 },
  ];
  const write = (to: number): Beat[] => Array.from({ length: to }, (_, i) => ({ status: "writing" as const, count: i + 1, ms: 560 }));
  return mode === "cutoff" ? [...lead, ...write(3), { status: "cutoff", count: 3, ms: 6000 }] : [...lead, ...write(all), { status: "done", count: all, ms: 6000 }];
}

/** Demo only: plays an answer arriving. In your product the status and sentences come from your agent. */
export default function AnswerBlock({ fill, blur = 4, showName = true, pills = "sentence", mode = "stream", compact = false }: Props) {
  const [round, setRound] = useState(0);
  const [beat, setBeat] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [apps, setApps] = useState<ConnectedApp[]>(APPS);
  const [reminded, setReminded] = useState(false);
  const sample = compact ? SAMPLE.slice(0, 3) : SAMPLE;
  const steps = script(mode, sample.length);
  const ready = mode === "ready";
  const step: Beat = steps[Math.min(beat, steps.length - 1)] ?? { status: "done", count: sample.length, ms: 0 };
  const last = beat >= steps.length - 1;

  const replay = useCallback(() => {
    setBeat(0);
    setStopped(false);
    setRound((r) => r + 1);
  }, []);

  // Depends only on the beat, so a parent that re-renders often never restarts the timer.
  const wait = step.ms;
  useEffect(() => {
    if (ready || stopped) return;
    if (last && !compact) return;
    const id = window.setTimeout(() => (last ? replay() : setBeat((b) => b + 1)), wait);
    return () => window.clearTimeout(id);
  }, [beat, ready, stopped, last, compact, wait, replay]);

  const status: AnswerStatus = ready ? "done" : stopped ? "stopped" : step.status;
  const actions: AnswerAction[] = compact
    ? []
    : [
        { label: "Call issuer", icon: <Phone aria-hidden="true" />, href: "https://support.issuer.example/contact" },
        { label: reminded ? "Reminder set" : "Remind me Dec 9", icon: reminded ? <BellRing aria-hidden="true" /> : <Bell aria-hidden="true" />, onClick: () => setReminded((r) => !r) },
      ];
  const count = ready ? sample.length : step.count;
  return (
    <div data-theme={fill} className={`flex w-full min-w-0 max-w-[520px] flex-col text-tactile-ink ${compact ? "" : "my-auto self-stretch pt-4"}`}>
      <div className={compact ? "" : "min-h-[300px]"}>
        <Answer key={`${mode}:${round}`} sentences={sample.slice(0, count)} status={status} statusText={step.text} blur={blur} showName={showName} pills={pills} fill={fill} actions={actions} connected={apps} checked="2h ago" onConnect={(name) => setApps((list) => list.map((a) => (a.name === name ? { ...a, state: "idle", note: "Connected, not read yet" } : a)))} onStop={() => setStopped(true)} onRetry={replay} announce={!compact} className={compact ? "an-compact" : ""} />
      </div>
      {!compact && !ready && (
        <button type="button" onClick={replay} className="mt-3 inline-flex h-9 w-fit cursor-pointer items-center gap-1.5 rounded-full border border-tactile-line px-3 text-[13px] text-tactile-muted transition-colors hover:bg-tactile-soft hover:text-tactile-ink">
          <RotateCcw size={13} aria-hidden="true" />
          Replay
        </button>
      )}
    </div>
  );
}
