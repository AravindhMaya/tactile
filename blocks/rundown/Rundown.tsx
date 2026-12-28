"use client";

import { useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ChangePanel } from "./ChangePanel";
import { Count } from "./Count";
import { arrange, nextAfter, routineLine, spoken, subtitle, tally } from "./logic";
import { Row } from "./Row";
import { tokens, ui } from "./styles";
import type { Change, Routine } from "./types";
import { useArrival } from "./useArrival";
import { useRunOnce, type Action } from "./useRunOnce";

export type * from "./types";

const ROUTINE = "rundown:routine";

export interface RundownProps {
  /** What the agent finished: "Fixed the login timeout". */
  title: string;
  /** The changes worth a look. The riskiest are moved to the top. */
  changes: Change[];
  /** Everything else, folded into one row. */
  routine?: Routine;
  /** The change to open first. Left out, it is the riskiest one. */
  defaultOpen?: string;
  /** Show the routine changes for a moment before they fold away. On by default. */
  intro?: boolean;
  fill?: "light" | "dark";
  onKeep?: (id: string) => void;
  /** Take it back, along with anything in `linked`. Return a promise to show it working; reject it if it failed. */
  onUndo?: Action;
  onRedo?: Action;
  /** For a change that can't be undone: ask the agent to put it right. */
  onAsk?: Action;
  /** Open a row from outside; null closes all. Left out, the component decides. */
  openId?: string | null;
  /** Show the undo preview for this change from outside. */
  previewId?: string | null;
  className?: string;
}

/** What the agent changed, the few that need your eyes, and a way back. */
export default function Rundown({ title, changes: given, routine, defaultOpen, intro = true, fill, onKeep, onUndo, onRedo, onAsk, openId, previewId, className = "" }: RundownProps) {
  const changes = arrange(given);
  const reduced = Boolean(useReducedMotion());
  const arriving = useArrival(intro && !reduced && Boolean(routine));
  // undefined until something is pressed; null when everything is closed.
  const [picked, setPicked] = useState<string | null>();
  const [leaning, setLeaning] = useState<string | null>(null);
  const { run, working, failed } = useRunOnce();
  const heads = useRef(new Map<string, HTMLButtonElement>());

  const first = changes.find((c) => c.id === defaultOpen && c.status === "review")?.id ?? nextAfter(changes);
  const open = openId !== undefined ? openId : picked !== undefined ? picked : arriving ? ROUTINE : first;
  const preview = previewId ?? leaning;
  const { total, left, all } = tally(changes, routine);

  const toggle = (id: string) => setPicked(open === id ? null : id);
  // Focus goes with you, since the button you pressed is folding away.
  const goNext = (id: string) => {
    const next = nextAfter(changes, id);
    setPicked(next);
    setLeaning(null);
    heads.current.get(next ?? id)?.focus({ preventScroll: true });
  };
  const act = (id: string, action?: Action) =>
    action &&
    (() => {
      setPicked(id);
      setLeaning(null);
      void run(id, action);
    });

  return (
    <section aria-label={title || "Changes"} style={tokens(fill)} data-theme={fill} className={`w-full min-w-0 max-w-[400px] overflow-hidden rounded-[22px] border border-(--r-line) bg-(--r-card) p-1.5 text-(--r-ink) ${className}`}>
      <div className="px-3 pt-2.5 pb-2">
        <p className="m-0 line-clamp-2 text-sm font-semibold [overflow-wrap:anywhere]">{title}</p>
        <p aria-hidden="true" className={`m-0 mt-0.5 flex gap-1 text-xs ${ui.muted}`}>
          {total > 0 && changes.length > 0 ? (
            <>
              <span>{all},</span>
              <Count value={left ? String(left) : "all"} />
              <span>{left ? "to review" : "reviewed"}</span>
            </>
          ) : (
            spoken(changes, routine)
          )}
        </p>
        <p role="status" className="sr-only">
          {spoken(changes, routine)}
        </p>
      </div>
      <ul className="m-0 list-none p-0">
        {changes.map((c) => (
          <Row
            key={c.id}
            title={c.title}
            line={subtitle(c)}
            status={c.status}
            open={open === c.id}
            onToggle={() => toggle(c.id)}
            headRef={(el) => {
              if (el) heads.current.set(c.id, el);
              else heads.current.delete(c.id);
            }}
          >
            <ChangePanel
              change={c}
              previewing={preview === c.id}
              working={working.includes(c.id)}
              failed={failed.includes(c.id)}
              onPreview={(on) => setLeaning(on ? c.id : null)}
              onKeep={
                onKeep &&
                (() => {
                  onKeep(c.id);
                  goNext(c.id);
                })
              }
              onUndo={act(c.id, onUndo)}
              onRedo={act(c.id, onRedo)}
              onAsk={act(c.id, onAsk)}
              onNext={nextAfter(changes, c.id) ? () => goNext(c.id) : undefined}
            />
          </Row>
        ))}
        {routine && routine.count > 0 && (
          <Row title={`${routine.count} routine ${routine.count === 1 ? "change" : "changes"}`} line={routineLine(routine, changes, preview)} lit={Boolean(changes.find((c) => c.id === preview)?.linked)} open={open === ROUTINE} onToggle={() => toggle(ROUTINE)}>
            <ul className={`m-0 list-none p-0 text-[13px] leading-relaxed [overflow-wrap:anywhere] ${ui.muted}`}>
              {(routine.items ?? []).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </Row>
        )}
      </ul>
    </section>
  );
}
