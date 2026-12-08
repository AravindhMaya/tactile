"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import ApprovalBar from "./ApprovalBar";
import { SCRIPT } from "./autoplay";
import { SAMPLES, type SampleId } from "./samples";
import type { CheckPosition, DetailsPosition, ScopeStyle, Status } from "./types";

interface Props {
  fill?: "light" | "dark";
  scopeStyle?: ScopeStyle;
  checkPosition?: CheckPosition;
  detailsPosition?: DetailsPosition;
  defaultOpen?: boolean;
  /** "auto" plays the states in a loop until you touch the bar. */
  status?: Status | "auto";
  /** Which example. Left out, `risk` picks one. */
  sample?: SampleId;
  risk?: "low" | "high";
  compact?: boolean;
}

/** The demo: one bar and a pretend run after you approve. */
export default function ApprovalBarBlock({ fill, scopeStyle = "button", checkPosition, detailsPosition, defaultOpen = true, status: start = "auto", sample, risk = "low", compact = false }: Props) {
  const id: SampleId = sample ?? (risk === "high" ? "finance" : "code");
  const reduced = useReducedMotion();
  const [manual, setManual] = useState<Status>(start === "auto" ? "pending" : start);
  const [touched, setTouched] = useState(false);
  const [beat, setBeat] = useState(0);
  const [round, setRound] = useState(0);
  const playing = start === "auto" && !touched && !reduced;
  const step = SCRIPT[beat % SCRIPT.length];
  const status = playing && step ? step.status : manual;

  useEffect(() => {
    setManual(start === "auto" ? "pending" : start);
    setTouched(false);
    setBeat(0);
  }, [id, start]);
  useEffect(() => {
    if (!playing || !step) return;
    const t = setTimeout(() => setBeat((b) => b + 1), step.ms);
    return () => clearTimeout(t);
  }, [playing, step, beat]);
  useEffect(() => {
    if (playing || manual !== "running") return;
    const t = setTimeout(() => setManual("done"), 1600);
    return () => clearTimeout(t);
  }, [playing, manual]);

  /** The first touch hands the bar over to the visitor. */
  const takeOver = () => {
    if (!playing) return;
    setTouched(true);
    setManual("pending");
  };

  const reset = () => {
    setManual("pending");
    setRound((r) => r + 1);
  };

  return (
    <div data-theme={fill} className={`flex w-full min-w-0 flex-col items-center text-tactile-ink ${compact ? "" : "self-stretch"}`}>
      <div onPointerDownCapture={takeOver} onKeyDownCapture={takeOver} className={`flex min-h-[260px] w-full items-start justify-center ${compact ? "" : "my-auto pt-4"}`}>
        <ApprovalBar
          key={`${id}:${round}:${defaultOpen}`}
          request={SAMPLES[id]}
          status={status}
          scopeStyle={scopeStyle}
          checkPosition={checkPosition}
          detailsPosition={detailsPosition}
          defaultOpen={defaultOpen}
          fill={fill}
          pressing={playing ? step?.press : undefined}
          announce={!playing}
          onDecide={(d) => setManual(d.approved ? "running" : "denied")}
          onRetry={() => setManual("running")}
          onUndo={reset}
        />
      </div>
    </div>
  );
}
