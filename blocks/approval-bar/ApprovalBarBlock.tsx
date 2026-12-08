"use client";

import { useEffect, useState } from "react";
import ApprovalBar from "./ApprovalBar";
import { SAMPLES, type SampleId } from "./samples";
import type { CheckPosition, DetailsPosition, ScopeStyle, Status } from "./types";

interface Props {
  fill?: "light" | "dark";
  scopeStyle?: ScopeStyle;
  checkPosition?: CheckPosition;
  detailsPosition?: DetailsPosition;
  defaultOpen?: boolean;
  /** Start state, to look at each one. */
  status?: Status;
  /** Which example. Left out, `risk` picks one. */
  sample?: SampleId;
  risk?: "low" | "high";
  compact?: boolean;
}

/** The demo: one bar and a pretend run after you approve. */
export default function ApprovalBarBlock({ fill, scopeStyle = "menu", checkPosition, detailsPosition, defaultOpen = true, status: start = "pending", sample, risk = "low", compact = false }: Props) {
  const id: SampleId = sample ?? (risk === "high" ? "finance" : "code");
  const [status, setStatus] = useState<Status>(start);
  const [round, setRound] = useState(0);
  useEffect(() => setStatus(start), [id, start]);
  useEffect(() => {
    if (status !== "running") return;
    const t = setTimeout(() => setStatus("done"), 1600);
    return () => clearTimeout(t);
  }, [status]);

  const reset = () => {
    setStatus("pending");
    setRound((r) => r + 1);
  };

  return (
    <div data-theme={fill} className={`flex w-full min-w-0 flex-col items-center text-tactile-ink ${compact ? "" : "self-stretch"}`}>
      <div className={`flex w-full justify-center ${compact ? "" : "my-auto pt-4"}`}>
        <ApprovalBar
          key={`${id}:${round}:${defaultOpen}`}
          request={SAMPLES[id]}
          status={status}
          scopeStyle={scopeStyle}
          checkPosition={checkPosition}
          detailsPosition={detailsPosition}
          defaultOpen={defaultOpen}
          fill={fill}
          onDecide={(d) => setStatus(d.approved ? "running" : "denied")}
          onRetry={() => setStatus("running")}
          onUndo={reset}
        />
      </div>
    </div>
  );
}
