"use client";

import { useReducedMotion } from "motion/react";
import Rundown from "./Rundown";
import { ROUTINE, TITLE, WORKING } from "./sample";
import { ui } from "./styles";
import { useRundownDemo } from "./useRundownDemo";

interface Props {
  fill?: "light" | "dark";
  /** Every change on one line, or a pill with one decision at a time. */
  variant?: "timeline" | "ticker";
  /** Play the run that leads up to the review. */
  intro?: boolean;
  /** "auto" loops on the wall. */
  play?: "auto" | "off";
  compact?: boolean;
  className?: string;
}

/** The demo: a coding agent's run and its review, with nothing real behind the buttons. */
export default function RundownBlock({ fill, variant = "timeline", intro = true, play = "auto", compact = false, className = "" }: Props) {
  const reduced = Boolean(useReducedMotion());
  // The wall tile starts at the review. Playing the run first made it look like AI running status.
  const run = intro && !compact;
  const demo = useRundownDemo({ work: run && !reduced, autoplay: compact && play === "auto" && !reduced });
  return (
    <Rundown
      key={demo.round}
      className={`mx-auto ${className}`}
      fill={fill}
      variant={variant}
      intro={run}
      title={demo.finished ? TITLE : WORKING}
      steps={demo.steps}
      changes={demo.changes}
      routine={ROUTINE}
      // The line shows every change at once, so it can open on the richest one. The pill shows one, so it starts with the riskiest.
      defaultOpen={variant === "timeline" ? "session" : undefined}
      openId={demo.openId}
      previewId={demo.previewId}
      onKeep={(id) => demo.mark(id, "kept")}
      onUndo={(id) => demo.mark(id, "undone")}
      onRedo={(id) => demo.mark(id, "review")}
      onAsk={(id) => demo.mark(id, "asked")}
      action={
        !compact && (
          <button type="button" aria-label="Replay" onClick={demo.restart} className={ui.icon}>
            <svg aria-hidden="true" viewBox="0 0 18 18" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.5 3v4h4M3.8 7A6 6 0 1 1 3 10.5" />
            </svg>
          </button>
        )
      }
    />
  );
}
