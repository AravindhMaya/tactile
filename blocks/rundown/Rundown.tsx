"use client";

import { useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { ChangePanel } from "./ChangePanel";
import { arrange, cleanSteps, nextAfter, spoken, stepAt, waiting } from "./logic";
import { Sparkles } from "./Marks";
import { Roll } from "./Roll";
import { tokens, ui } from "./styles";
import { Ticker } from "./Ticker";
import { Timeline } from "./Timeline";
import type { Change, Routine, Step } from "./types";
import { useArrival } from "./useArrival";
import { useRunOnce, type Action } from "./useRunOnce";

export type { Change, ChangeStatus, Routine, Step } from "./types";

const ROUTINE = "rundown:routine";

export interface RundownProps {
  /** What the agent is doing, then what it did: "Fixed the login bug". */
  title: string;
  /** The changes worth a look. The riskiest are moved to the top. */
  changes: Change[];
  /** Everything else, folded into one row. */
  routine?: Routine;
  /** The work that led here. The review waits until every step is done, then takes their place. */
  steps?: Step[];
  /** "timeline" shows every change on one line. "ticker" is a pill with one decision at a time. */
  variant?: "timeline" | "ticker";
  /** The change to open first. Left out, it is the riskiest one. */
  defaultOpen?: string;
  /** Rest on the finished steps for a moment before the review. On by default. */
  intro?: boolean;
  fill?: "light" | "dark";
  onKeep?: (id: string) => void;
  /** Take it back, along with anything in `linked`. Return a promise to show it working; reject it if it failed. */
  onUndo?: Action;
  onRedo?: Action;
  /** For a change that can't be undone: ask the agent to put it right. */
  onAsk?: Action;
  /** Open a change from outside; null closes all. Left out, the component decides. */
  openId?: string | null;
  /** Show the undo preview for this change from outside. */
  previewId?: string | null;
  /** Something small for the end of the top line, such as a replay button. */
  action?: ReactNode;
  className?: string;
}

/** What the agent changed, the few that need your eyes, and a way back. */
export default function Rundown({ title, changes: given, routine: other, steps: sent, variant = "timeline", defaultOpen, intro = true, fill, onKeep, onUndo, onRedo, onAsk, openId, previewId, action, className = "" }: RundownProps) {
  const changes = arrange(given);
  const steps = cleanSteps(sent);
  const routine = other && other.count > 0 ? other : undefined;
  const reduced = Boolean(useReducedMotion());
  const at = stepAt(steps);
  const reviewing = useArrival(at < 0, intro && !reduced && steps.length > 0);
  // undefined until something is pressed; null when everything is closed.
  const [picked, setPicked] = useState<string | null>();
  const [leaning, setLeaning] = useState<string | null>(null);
  const { run, working, failed } = useRunOnce();
  const root = useRef<HTMLElement>(null);

  const first = changes.find((c) => c.id === defaultOpen && c.status === "review")?.id ?? nextAfter(changes);
  const open = openId !== undefined ? openId : picked !== undefined ? picked : first;
  const preview = previewId ?? leaning;
  const left = waiting(changes).length;
  const said = !reviewing ? (at < 0 ? "done" : `step ${at + 1} of ${steps.length}`) : changes.length ? (left ? `${left} to review` : "all reviewed") : "";
  const announced = reviewing ? spoken(changes, routine) : at < 0 ? "Done" : `Step ${at + 1} of ${steps.length}: ${steps[at]?.label ?? ""}`;

  // Focus goes with you, since the button you pressed is folding away.
  const goNext = (id: string) => {
    const next = nextAfter(changes, id);
    setPicked(next);
    setLeaning(null);
    const heads = [...(root.current?.querySelectorAll<HTMLElement>("[data-head]") ?? [])];
    (heads.find((h) => h.dataset.head === (next ?? id)) ?? heads[0])?.focus({ preventScroll: true });
  };
  const act = (id: string, does?: Action) =>
    does &&
    (() => {
      setPicked(id);
      setLeaning(null);
      void run(id, does);
    });

  const Layout = variant === "ticker" ? Ticker : Timeline;

  return (
    <section ref={root} aria-label={title || "Changes"} data-theme={fill} data-variant={variant} data-phase={reviewing ? "review" : "work"} style={tokens(fill)} className={`@container w-full min-w-0 max-w-[400px] text-(--r-ink) ${className}`}>
      <div className="mb-2.5 flex min-h-8 items-center gap-2 px-1">
        <p aria-hidden="true" className={`m-0 flex min-w-0 flex-1 items-center text-sm font-medium tabular-nums @[380px]:text-[15px] ${ui.muted}`}>
          <Sparkles />
          <span className="truncate">{title}</span>
          {said && (
            <>
              <span className="shrink-0 whitespace-pre"> · </span>
              <Roll text={said} className="shrink-0" />
            </>
          )}
        </p>
        {action}
      </div>
      <p role="status" className="sr-only">
        {announced}
      </p>
      {(steps.length > 0 || changes.length > 0 || routine) && (
        <Layout
          steps={steps}
          changes={changes}
          routine={routine}
          reviewing={reviewing}
          openId={open === ROUTINE ? null : open}
          routineOpen={open === ROUTINE}
          previewId={preview}
          onOpen={setPicked}
          onRoutine={() => setPicked(open === ROUTINE ? null : ROUTINE)}
          panel={(c, note) => (
            <ChangePanel
              change={c}
              note={note}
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
          )}
        />
      )}
    </section>
  );
}
