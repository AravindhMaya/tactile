"use client";

import { useReducedMotion } from "motion/react";
import Rundown from "./Rundown";
import { ROUTINE, TITLE } from "./sample";
import { tokens, ui } from "./styles";
import { useRundownDemo } from "./useRundownDemo";

interface Props {
  fill?: "light" | "dark";
  /** Show the routine changes for a moment before they fold away. */
  intro?: boolean;
  /** "auto" loops on the wall. */
  play?: "auto" | "off";
  compact?: boolean;
  className?: string;
}

/** The demo: a coding agent's finished run, with nothing real behind the buttons. */
export default function RundownBlock({ fill, intro = true, play = "auto", compact = false, className = "" }: Props) {
  const reduced = Boolean(useReducedMotion());
  const demo = useRundownDemo(compact && play === "auto" && !reduced);
  return (
    <div style={tokens(fill)} data-theme={fill} className={`mx-auto flex w-full min-w-0 max-w-[400px] flex-col items-center gap-3 text-(--r-ink) ${className}`}>
      <Rundown
        key={demo.round}
        fill={fill}
        intro={intro}
        title={TITLE}
        changes={demo.changes}
        routine={ROUTINE}
        defaultOpen="session"
        openId={demo.openId}
        previewId={demo.previewId}
        onKeep={(id) => demo.mark(id, "kept")}
        onUndo={(id) => demo.mark(id, "undone")}
        onRedo={(id) => demo.mark(id, "review")}
        onAsk={(id) => demo.mark(id, "asked")}
      />
      {!compact && demo.done && (
        <button type="button" onClick={demo.restart} className={`${ui.soft} flex-none`}>
          Start again
        </button>
      )}
    </div>
  );
}
