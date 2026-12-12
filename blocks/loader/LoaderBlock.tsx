"use client";

import { useEffect, useState } from "react";
import Loader from "./Loader";
import { toForm, type LoaderForm } from "./forms";
import { useAwaiting } from "./useAwaiting";

interface Props {
  fill?: "light" | "dark";
  form?: LoaderForm;
  tone?: "accent" | "ink";
  size?: number;
  speed?: number;
  /** Show "Thinking…" under the dots. */
  words?: boolean;
  /** Demo only: how long the pretend reply takes, in ms. Under 200 the loader never shows. */
  latency?: number;
  /** In a chat the loader sits on the left, with no demo caption. */
  compact?: boolean;
}

const DONE_MS = 1100;

/** Demo only: a pretend request that takes `latency` ms, then rests, then asks again. */
function useRequest(latency: number) {
  const [waiting, setWaiting] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setWaiting((w) => !w), waiting ? Math.max(0, latency) : DONE_MS);
    return () => window.clearTimeout(id);
  }, [waiting, latency]);
  return waiting;
}

export default function LoaderBlock({ fill, form = "arc", tone = "accent", size = 64, speed = 1.4, words = false, latency = 2400, compact = false }: Props) {
  const waiting = useRequest(Number.isFinite(latency) ? latency : 2400);
  const visible = useAwaiting(waiting);

  const loader = <Loader form={toForm(form)} tone={tone} size={size} speed={speed} label={words ? "Thinking…" : undefined} />;
  return (
    <div data-theme={fill} className={`flex w-full min-w-0 text-tactile-ink ${compact ? "justify-start" : "items-center justify-center self-stretch"}`}>
      {compact ? (
        visible && loader
      ) : (
        <div className="flex min-h-40 flex-col items-center justify-center gap-5 text-center">
          <div className="flex h-24 items-center justify-center">{visible ? loader : <span className="text-sm text-tactile-muted">{waiting ? "" : "Reply arrived"}</span>}</div>
          <p className="max-w-[16rem] text-xs text-tactile-muted" aria-hidden="true">
            {latency < 200 ? "Reply under 200 ms: no loader, so nothing flashes." : "Shows after 200 ms, stays at least 400 ms."}
          </p>
        </div>
      )}
    </div>
  );
}
