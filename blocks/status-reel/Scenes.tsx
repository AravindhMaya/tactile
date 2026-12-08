"use client";

// Demo only: the label inside two product screens, on sample data.
import { useEffect, useState } from "react";
import StatusLabel from "./StatusLabel";
import type { StatusState } from "./states";

const AGENTS: { name: string; task: string; states: StatusState[] }[] = [
  { name: "Researcher", task: "Q4 market summary", states: ["working", "responding", "completed"] },
  { name: "Billing", task: "Refund for order 4182", states: ["needs-input"] },
  { name: "Deployer", task: "Release 2.4 to staging", states: ["failed", "retrying", "working"] },
  { name: "Triage", task: "New support tickets", states: ["thinking", "working", "thinking"] },
  { name: "Reporter", task: "Weekly digest", states: ["queued"] },
  { name: "Migrator", task: "Move old invoices", states: ["paused"] },
];

function useBeat(ms: number) {
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setBeat((b) => b + 1), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return beat;
}

/** Many agents at once: scan the column, find the one that needs you. */
export function Fleet({ shimmer }: { shimmer: boolean }) {
  const beat = useBeat(2600);
  const [stopped, setStopped] = useState<string[]>([]);

  return (
    <ul className="h-full w-full overflow-y-auto px-4 text-[13px]">
      {AGENTS.map(({ name, task, states }) => (
        <li key={name} className="flex items-center gap-3 border-b border-tactile-line py-2 last:border-0">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{name}</p>
            <p className="truncate text-tactile-muted">{task}</p>
          </div>
          <div className="flex w-[148px] shrink-0 pl-3">
            <StatusLabel
              variant="plain"
              state={stopped.includes(name) ? "stopped" : (states[beat % states.length] ?? "queued")}
              shimmer={shimmer}
              settle={false}
              announce={false}
              onStop={() => setStopped((list) => [...list, name])}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

const TURNS: StatusState[] = ["thinking", "working", "responding", "needs-input"];

/** A messaging screen: the state sits under the agent's name, like "typing…". */
export function HeaderChat({ shimmer }: { shimmer: boolean }) {
  const beat = useBeat(2400);

  return (
    <div className="flex h-full w-full flex-col text-[13px]">
      <header className="border-b border-tactile-line px-4 py-2">
        <p className="text-sm font-semibold">Research agent</p>
        <StatusLabel variant="plain" className="sr-small" state={TURNS[beat % TURNS.length] ?? "thinking"} shimmer={shimmer} announce={false} />
      </header>
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-3 px-4 py-4">
        <p className="max-w-[85%] self-end rounded-[18px_18px_6px_18px] bg-tactile-soft px-3 py-2">Summarise this quarter.</p>
        <p>Reading the files now. I may need your OK to open the finance folder.</p>
      </div>
      <div aria-hidden="true" className="mx-3 mb-3 flex h-12 shrink-0 items-center rounded-full border border-tactile-line pl-4 text-tactile-muted">Reply</div>
    </div>
  );
}
