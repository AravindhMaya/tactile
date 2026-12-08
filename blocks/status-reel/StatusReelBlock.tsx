"use client";

import { useEffect, useState } from "react";
import { Fleet, HeaderChat } from "./Scenes";
import StatusLabel from "./StatusLabel";
import StatusReel from "./StatusReel";
import { STATES, type StatusState } from "./states";

interface Props {
  fill?: "light" | "dark";
  shimmer?: boolean;
  sound?: boolean;
  /** "fleet" and "header" are the product screens in the In context tab. */
  view?: "reel" | "fleet" | "header";
  compact?: boolean;
}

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

export default function StatusReelBlock({ fill, shimmer = true, sound = true, view = "reel", compact = false }: Props) {
  const state = useCycle(STATES, compact);

  if (view !== "reel") {
    return (
      <div data-theme={fill} className="h-full w-full min-w-0 text-tactile-ink">
        {view === "fleet" ? <Fleet shimmer={shimmer} /> : <HeaderChat shimmer={shimmer} />}
      </div>
    );
  }

  return (
    <div data-theme={fill} className={`flex w-full min-w-0 justify-center text-tactile-ink ${compact ? "" : "items-center self-stretch"}`}>
      {compact ? <StatusLabel state={state} shimmer={shimmer} announce={false} /> : <StatusReel shimmer={shimmer} sound={sound} />}
    </div>
  );
}
