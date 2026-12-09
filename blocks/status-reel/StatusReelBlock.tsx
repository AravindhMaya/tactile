"use client";

import { useEffect, useState } from "react";
import StatusLabel from "./StatusLabel";
import StatusReel from "./StatusReel";
import { STATES, type StatusState } from "./states";

interface Props {
  fill?: "light" | "dark";
  shimmer?: boolean;
  sound?: boolean;
  radius?: number;
  /** "label" shows the single status line, as it sits in a chat. */
  view?: "reel" | "label";
  compact?: boolean;
}

const RUN: StatusState[] = ["queued", "thinking", "working", "responding", "completed"];

/** Demo only: moves through a list of states. */
function useCycle(states: readonly StatusState[], playing: boolean) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setIndex((i) => i + 1), 2200);
    return () => window.clearInterval(id);
  }, [playing]);
  return states[index % states.length] ?? "working";
}

export default function StatusReelBlock({ fill, shimmer = true, sound = true, radius = 999, view = "reel", compact = false }: Props) {
  const [stopped, setStopped] = useState(false);
  const single = view === "label" || compact;
  const state = useCycle(view === "label" ? RUN : STATES, single && !stopped);

  return (
    <div data-theme={fill} className={`flex w-full min-w-0 text-tactile-ink ${view === "label" ? "justify-start" : "justify-center"} ${compact ? "" : "items-center self-stretch"}`}>
      {single ? (
        <StatusLabel state={stopped ? "stopped" : state} variant={view === "label" ? "plain" : "pill"} shimmer={shimmer} onStop={view === "label" ? () => setStopped(true) : undefined} announce={false} />
      ) : (
        <StatusReel shimmer={shimmer} sound={sound} radius={radius} />
      )}
    </div>
  );
}
