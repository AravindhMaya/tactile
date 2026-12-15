"use client";

import { useEffect, useState } from "react";
import Loader from "./Loader";
import type { LoaderForm } from "./limits";
import type { TetherSwing } from "./tether";
import type { TrailShape } from "./trails";
import { useLoaderStage } from "./useLoaderStage";

interface Props {
  fill?: "light" | "dark";
  /** chase or tether. */
  form?: LoaderForm;
  /** Tether: how the dots swing. */
  swing?: TetherSwing;
  /** Chase: a swell runs along each thread. Default: on. */
  pulse?: boolean;
  /** Chase: the loop, the number of dots, the trail length and the accent colour. */
  shape?: TrailShape;
  dots?: number;
  tail?: number;
  lead?: string;
  /** Trails: size of each dot. */
  size1?: number;
  size2?: number;
  size3?: number;
  size4?: number;
  size?: number;
  speed?: number;
  /** Show "Thinking…" under the dots. */
  words?: boolean;
  /** Chase: draw the fading trail behind each dot. Default: on. */
  thread?: boolean;
  /** Demo only: how long the pretend reply takes, in ms. Under 200 the loader never shows. Below 0 the reply never arrives and the loader keeps playing. */
  latency?: number;
  /** In a chat the loader sits on the left, with no demo caption. */
  compact?: boolean;
}

const DONE_MS = 1100;

/** Demo only: a pretend request that takes `latency` ms, then rests, then asks again. */
function useRequest(latency: number) {
  const [waiting, setWaiting] = useState(true);
  useEffect(() => {
    // A negative latency means the reply never arrives, so the loader plays on.
    if (latency < 0 && waiting) return;
    const id = window.setTimeout(() => setWaiting((w) => !w), waiting ? Math.max(0, latency) : DONE_MS);
    return () => window.clearTimeout(id);
  }, [waiting, latency]);
  return waiting;
}

export default function LoaderBlock({ fill, form = "chase", swing = "sweep", pulse, shape = "wavy", dots = 4, tail = 33, lead, size1 = 1, size2 = 1.1, size3 = 1.2, size4 = 1.3, size = 18, speed = 1.4, words = true, thread = true, latency = -1, compact = false }: Props) {
  const waiting = useRequest(Number.isFinite(latency) ? latency : -1);
  const { visible, stage } = useLoaderStage(waiting);

  // The loader always sits in a status line, the way a chat shows it, so it looks the same here as in context.
  // Small dots get a boost to stay legible beside the words.
  const dotSizes = [size1, size2, size3, size4, 1.4].map((n) => n * 1.7);
  const loader = <Loader form={form} swing={swing} pulse={pulse} lead={lead} shape={shape} dots={dots} tail={Math.min(tail, 20)} sizes={dotSizes} size={size} speed={speed} stage={stage} label={words ? "Reading the Q4 report" : undefined} longLabel="Still working on it" thread={thread} inline />;
  return (
    <div data-theme={fill} className={`flex w-full min-w-0 text-tactile-ink ${compact ? "justify-start" : "items-center justify-center self-stretch"}`}>
      {compact ? (
        visible && loader
      ) : (
        <div className="flex min-h-56 flex-col items-center justify-center gap-5 text-center">
          <div className="flex h-24 items-center justify-center">{visible && loader}</div>
          <p className="max-w-[16rem] text-xs text-tactile-muted" aria-hidden="true">
            {latency < 0 ? "Playing on: the reply never arrives. Pick Quick or Slow to see the timing rule." : latency < 200 ? "Reply under 200 ms: no loader, so nothing flashes." : "Shows after 200 ms, stays at least 400 ms."}
          </p>
        </div>
      )}
    </div>
  );
}
