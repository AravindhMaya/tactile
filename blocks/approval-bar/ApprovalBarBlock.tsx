"use client";

import { useEffect, useState } from "react";
import ApprovalBar from "./ApprovalBar";
import { SAMPLES, SAMPLE_TABS, type SampleId } from "./samples";
import type { ScopeStyle, Status } from "./types";

interface Props {
  fill?: "light" | "dark";
  scopeStyle?: ScopeStyle;
  /** Start state, to look at each one. */
  status?: Status;
  sample?: SampleId;
  compact?: boolean;
}

/** The demo: one bar, six domains, and a pretend run after you approve. */
export default function ApprovalBarBlock({ fill, scopeStyle = "menu", status: start = "pending", sample = "code", compact = false }: Props) {
  const [id, setId] = useState<SampleId>(sample);
  const [status, setStatus] = useState<Status>(start);
  const [round, setRound] = useState(0);
  useEffect(() => setStatus(start), [start]);
  useEffect(() => setId(sample), [sample]);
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
          key={`${id}:${round}`}
          request={SAMPLES[id]}
          status={status}
          scopeStyle={scopeStyle}
          fill={fill}
          onDecide={(d) => setStatus(d.approved ? "running" : "denied")}
          onRetry={() => setStatus("running")}
          onUndo={reset}
        />
      </div>
      {!compact && (
        <div className="mt-auto pt-14">
          <div role="group" aria-label="Example" className="mx-auto grid w-fit grid-cols-3 gap-0.5 rounded-[18px] bg-tactile-soft p-0.5 sm:flex sm:rounded-full">
            {SAMPLE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={t.id === id}
                onClick={() => {
                  setId(t.id);
                  reset();
                }}
                className={`h-8 cursor-pointer rounded-full px-3.5 text-[13px] font-medium outline-offset-2 outline-tactile-ink focus-visible:outline-2 ${t.id === id ? "bg-tactile-card" : "text-current/55"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
