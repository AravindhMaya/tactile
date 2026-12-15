import { useEffect, useRef, type MutableRefObject } from "react";
import type { LoaderStage } from "./stage";

export interface Phase {
  stage: LoaderStage;
  /** The stage before this one. */
  from: LoaderStage;
  /** performance.now() when this stage began. */
  at: number;
}

/** Remembers when each stage began, in a ref the canvas reads every frame (so a stage change never restarts the canvas). */
export function usePhase(stage: LoaderStage): MutableRefObject<Phase> {
  const phase = useRef<Phase>({ stage, from: "working", at: 0 });
  useEffect(() => {
    if (phase.current.stage !== stage || phase.current.at === 0) phase.current = { stage, from: phase.current.stage, at: performance.now() };
  }, [stage]);
  return phase;
}
