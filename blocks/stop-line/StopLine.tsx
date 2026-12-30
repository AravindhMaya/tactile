"use client";

import { useRef, useState } from "react";
import { Check } from "./Check";
import { Line } from "./Line";
import { arrange, cleanItems, cleanSteps, GAP, goLabel, kept, PAD, phaseOf, placeOf, places, progress, ROW, shift, spoken, stopAt } from "./logic";
import { GLIDE, tokens, ui } from "./styles";
import type { CheckItem, PlanStep } from "./types";
import { useHeight } from "./useHeight";

export type { CheckItem, PlanStep, StepStatus } from "./types";

const END = "Runs to the end";
const FOOT = 36;

export interface StopLineProps {
  /** The plan, in order, with where each step stands. */
  steps: PlanStep[];
  /** The step to stop after, or null to run to the end. Left out, the line starts above the first step that can't be undone. */
  stop?: string | null;
  /** The person moved the line. Your app must really hold the agent there. */
  onStop?: (stop: string | null) => void;
  /** What the agent made, shown when it reaches the line. */
  items?: CheckItem[];
  onLeaveOut?: (id: string, out: boolean) => void;
  /** Show the unusual ones first, or everything. */
  list?: "unusual" | "all";
  /** The six dots: always faint, or only on hover. Touch screens always show them. */
  grip?: "always" | "hover";
  fill?: "light" | "dark";
  className?: string;
}

/** The agent's plan with a line across it. It works up to the line, then shows you what it made. */
export default function StopLine({ steps: given, stop, onStop, items: made, onLeaveOut, list = "unusual", grip = "always", fill, className = "" }: StopLineProps) {
  const steps = cleanSteps(given);
  const items = cleanItems(made);
  const [own, setOwn] = useState<string | null>();
  const [aim, setAim] = useState<number | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [panel, panelHeight] = useHeight();
  const line = useRef<HTMLDivElement>(null);

  const place = placeOf(steps, stop !== undefined ? stop : own);
  const phase = phaseOf(steps, place);
  const waiting = phase === "waiting";
  const blocked = waiting && items.length > 0 && kept(items) === 0;
  const open = blocked ? [place] : places(steps);
  const { done, running } = progress(steps);
  const dragging = aim !== null;
  const shown = aim ?? place;
  const room = phase === "done" ? 0 : GAP + (waiting && !dragging ? panelHeight : 0);
  const plan = arrange(steps.length, shown, room);
  const { rows } = plan;
  // Room for the last landing place, which sits under the final row.
  const height = plan.height + (choosing && shown < steps.length ? FOOT : 0);

  const move = (to: number) => {
    setChoosing(false);
    if (to === place) return;
    const next = stopAt(steps, to);
    setOwn(next);
    onStop?.(next);
  };
  const go = () => {
    move(shift(open, place, 1));
    // The button is about to go, so focus waits on the line, where it can be pulled back.
    line.current?.focus({ preventScroll: true });
  };
  const nameOf = (n: number) => steps[n - 1]?.check && n < steps.length ? steps[n - 1]!.check! : END;

  if (!steps.length) return null;
  return (
    <section
      aria-label="The agent's plan"
      data-phase={phase}
      style={{ ...tokens(fill), height }}
      onKeyDown={(e) => e.key === "Escape" && setChoosing(false)}
      className={`group/plan relative w-full overflow-hidden rounded-[18px] border border-(--s-line) bg-(--s-card) text-(--s-ink) transition-[height] ${GLIDE} ${className}`}
    >
      <p role="status" className="sr-only">
        {spoken(steps, phase, place, items)}
      </p>
      <ol className="m-0 list-none p-0">
        {steps.map((step, i) => {
          const held = i >= done && i >= shown;
          return (
            <li key={step.id} aria-current={i === running ? "step" : undefined} className={`absolute inset-x-0 top-0 flex items-center justify-between gap-3 px-4 transition-transform ${GLIDE}`} style={{ height: ROW, transform: `translateY(${rows[i]}px)` }}>
              <span className={`truncate text-[14px] ${held ? ui.muted : ""} ${i === running ? "animate-pulse motion-reduce:animate-none" : ""}`}>{step.label}</span>
              <span className={`shrink-0 text-[13px] tabular-nums ${ui.muted}`}>{step.detail || (i >= done && i !== running && step.undoable === false ? "Can’t undo" : "")}</span>
              {i < done && <span className="sr-only">, done</span>}
            </li>
          );
        })}
      </ol>

      {/* Where else it can stop: dotted while you drag, and buttons once you tap the line. */}
      {phase !== "done" &&
        open
          .filter((n) => n !== shown)
          .map((n) => (
            <Landing key={n} name={nameOf(n)} top={n === steps.length ? plan.height - PAD + (choosing ? FOOT / 2 : 0) : (rows[n] ?? 0)} choosing={choosing} dragging={dragging} quiet={waiting} onPick={() => move(n)} />
          ))}

      {phase !== "done" && (
        <Line ref={line} place={place} places={open} label={nameOf(shown)} top={PAD + place * ROW} waiting={waiting} dragging={dragging} grip={grip} onAim={setAim} onMove={move} onTap={() => setChoosing((now) => !now && open.length > 1)} />
      )}

      {waiting && (
        <div ref={panel} inert={dragging} className={`absolute inset-x-0 top-0 transition-opacity motion-reduce:transition-none ${dragging ? "opacity-0" : ""}`} style={{ transform: `translateY(${PAD + place * ROW + GAP}px)` }}>
          <Check items={items} list={list} go={goLabel(steps[place], items)} blocked={blocked} onGo={go} onLeaveOut={onLeaveOut} />
        </div>
      )}
    </section>
  );
}

interface LandingProps {
  name: string;
  top: number;
  choosing: boolean;
  dragging: boolean;
  /** While you are checking, places stay hidden until you ask for them. */
  quiet: boolean;
  onPick: () => void;
}

function Landing({ name, top, choosing, dragging, quiet, onPick }: LandingProps) {
  const seen = choosing || dragging ? "opacity-100" : quiet ? "opacity-0" : "opacity-0 group-hover/plan:opacity-50";
  return (
    <div data-landing className={`pointer-events-none absolute inset-x-0 top-0 z-[5] transition-[opacity,transform] ${GLIDE} ${seen}`} style={{ transform: `translateY(${top}px)` }}>
      <span aria-hidden="true" className="absolute inset-x-4 border-t-2 border-dotted border-current opacity-40" />
      {choosing && (
        <button type="button" onClick={onPick} className="pointer-events-auto absolute -top-[22px] left-1/2 grid h-11 -translate-x-1/2 cursor-pointer place-items-center rounded-full px-2 outline-(--s-ink) focus-visible:outline-2">
          <span className="rounded-full border border-(--s-line) bg-(--s-card) px-3 py-1 text-[13px] leading-none font-medium hover:bg-(--s-soft)">{name}</span>
        </button>
      )}
    </div>
  );
}
