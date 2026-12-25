"use client";

import { useState, type FormEvent } from "react";
import { hueAt, ui, wash } from "./styles";
import type { Candidate } from "./types";

/** "+ Add": pick who is available, say what they should do. */
export function AddHelper({ available, next, onAdd }: { available: Candidate[]; next: number; onAdd: (candidate: Candidate, task: string) => void }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Candidate>();
  const [task, setTask] = useState("");
  const close = () => {
    setOpen(false);
    setPicked(undefined);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!picked) return;
    onAdd(picked, task.trim() || picked.task || "");
    close();
  };

  if (!open)
    return (
      <button type="button" aria-expanded={false} onClick={() => setOpen(true)} className={`${ui.soft} self-start`}>
        + Add
      </button>
    );

  return (
    <div role="group" aria-label="Add a helper" onKeyDown={(e) => e.key === "Escape" && close()} className={`flex min-w-0 flex-col gap-2.5 rounded-[18px] p-3 ${ui.card}`}>
      <div className="flex flex-wrap items-center gap-2">
        {available.map((c) => (
          <button key={c.id} type="button" autoFocus={c === available[0]} aria-pressed={picked?.id === c.id} onClick={() => { setPicked(c); setTask(c.task ?? ""); }} className={`${ui.soft} max-w-full gap-2 border border-transparent aria-pressed:border-(--h-ink)`} style={{ background: wash(hueAt(next)) }}>
            <span className="truncate">{c.name}</span>
          </button>
        ))}
        <button type="button" onClick={close} className={`${ui.soft} bg-transparent! ${ui.muted}`}>Cancel</button>
      </div>
      {picked && (
        <form onSubmit={submit} className="flex min-w-0 items-center gap-2 rounded-full border border-(--h-line) py-0.5 pr-0.5 pl-4 focus-within:border-(--h-ink)">
          <input value={task} onChange={(e) => setTask(e.target.value)} aria-label={`What should ${picked.name} do?`} placeholder={`What should ${picked.name} do?`} className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none @md:text-sm" />
          <button type="submit" className={`${ui.primary} h-10`}>Add {picked.name}</button>
        </form>
      )}
    </div>
  );
}
