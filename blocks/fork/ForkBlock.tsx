"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import Fork from "./Fork";
import { next, SCRIPT } from "./autoplay";
import { SAMPLES, type SampleId } from "./samples";
import type { ForkLayout } from "./types";

interface Props {
  fill?: "light" | "dark";
  layout?: ForkLayout;
  /** Which question to show: a time (pick one), people (pick several) or a title (text). */
  sample?: SampleId;
  /** "auto" plays the wall loop until you touch it. */
  play?: "auto" | "off";
  compact?: boolean;
}

/** The demo: a pretend agent that asks, then carries on once you answer. */
export default function ForkBlock({ fill, layout = "card", sample = "time", play = "auto", compact = false }: Props) {
  const reduced = useReducedMotion();
  const [touched, setTouched] = useState(false);
  const [beat, setBeat] = useState(0);
  const [round, setRound] = useState(0);
  const playing = play === "auto" && compact && !touched && !reduced;
  const step = SCRIPT[beat % SCRIPT.length];

  useEffect(() => {
    if (!playing || !step) return;
    const id = window.setTimeout(() => setBeat((b) => next(b)), step.ms);
    return () => window.clearTimeout(id);
  }, [playing, step, beat]);

  const id: SampleId = playing && step ? step.sample : sample;
  const status = playing && step?.answered ? "answered" : undefined;

  /** The first touch hands the question over to the visitor. */
  const takeOver = () => {
    if (!playing) return;
    setTouched(true);
    setRound((r) => r + 1);
  };

  return (
    <div data-theme={fill} className={`flex w-full min-w-0 flex-col items-center text-tactile-ink ${compact ? "" : "my-auto self-stretch pt-4"}`}>
      <div onPointerDownCapture={takeOver} onKeyDownCapture={takeOver} className="flex w-full justify-center">
        <Fork
          key={`${id}:${round}:${layout}`}
          question={SAMPLES[id]}
          layout={layout}
          fill={fill}
          status={status}
          answer={status && step?.selected ? { ids: step.selected } : undefined}
          selected={playing ? step?.selected : undefined}
          pressing={playing ? step?.press : undefined}
          announce={!compact}
        />
      </div>
    </div>
  );
}
