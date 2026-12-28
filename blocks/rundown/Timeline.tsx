import type { ReactNode } from "react";
import { Fold } from "./Fold";
import { aside, evidence, routineAside, routineTitle, stepAt } from "./logic";
import { Mark } from "./Marks";
import { EASE, ui } from "./styles";
import type { LayoutProps } from "./types";

/** The most steps shown at once. Older ones drop off the top. */
const STEPS_SHOWN = 4;

/** A piece of the line, from the row above to the row below. */
function Line({ first, last, short }: { first: boolean; last: boolean; short?: boolean }) {
  const middle = short ? "5px" : "22px";
  return <span aria-hidden="true" className="absolute left-[9.5px] w-px bg-(--r-line)" style={{ top: first ? middle : 0, ...(last ? { height: first ? 0 : middle } : { bottom: 0 }) }} />;
}

const Aside = ({ children }: { children: ReactNode }) => <span className={`max-w-[45%] shrink-0 truncate text-xs ${ui.muted}`}>{children}</span>;

/** The work and its changes on one line. Finished steps shrink to dots, and the line carries on into what they changed. */
export function Timeline({ steps, changes, routine, reviewing, openId, routineOpen, previewId, onOpen, onRoutine, panel }: LayoutProps) {
  const at = stepAt(steps);
  const reached = at < 0 ? steps.length : at + 1;
  const firstStep = Math.max(0, reached - STEPS_SHOWN);
  const ROW = `flex min-h-11 w-full items-center gap-3 py-1 text-left`;

  return (
    <div className={`rounded-[24px] px-4 py-2 ${ui.card}`}>
      <ol aria-label="Steps" className="m-0 list-none p-0">
        {steps.map((s, i) => {
          const shown = i >= firstStep && i < reached;
          return (
            <li key={i} aria-hidden={!shown} data-step={s.status} className={`relative overflow-hidden transition-[height,opacity] duration-[450ms] ${EASE}`} style={{ height: !shown ? 0 : reviewing ? 10 : 44, opacity: shown ? 1 : 0 }}>
              <Line first={i === firstStep} last={!reviewing && i === reached - 1} short={reviewing} />
              <span className={`flex items-center gap-3 ${reviewing ? "h-2.5" : "h-11"}`}>
                <span className="relative grid size-5 shrink-0 place-items-center">
                  {reviewing ? <span className="size-[5px] rounded-full bg-[color-mix(in_srgb,var(--r-ink)_45%,var(--r-card))]" /> : <Mark kind={s.status === "running" || s.status === "waiting" ? "running" : "step"} />}
                </span>
                <span className={`flex min-w-0 flex-1 items-center gap-3 transition-opacity duration-200 motion-reduce:transition-none ${reviewing ? "opacity-0" : ""}`}>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{s.label}</span>
                  <Aside>{s.status === "done" ? s.time : "now"}</Aside>
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <Fold open={reviewing}>
        <ul aria-label="Changes" className="m-0 list-none p-0">
          {changes.map((c, i) => {
            const open = openId === c.id;
            const last = !routine && i === changes.length - 1;
            return (
              <li key={c.id} data-status={c.status} className="relative min-w-0">
                <Line first={!steps.length && i === 0} last={last} />
                <button type="button" data-head={c.id} aria-expanded={open} onClick={() => onOpen(open ? null : c.id)} className={`${ROW} cursor-pointer ${ui.row}`}>
                  <Mark key={c.status} kind={c.status} />
                  <span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere]">{c.title}</span>
                  <Aside>{aside(c)}</Aside>
                </button>
                <Fold open={open}>
                  <div className="pt-0.5 pb-3 pl-8">{panel(c, evidence(c))}</div>
                </Fold>
              </li>
            );
          })}
          {routine && (
            <li className="relative min-w-0">
              <Line first={!steps.length && !changes.length} last />
              <button type="button" aria-expanded={routineOpen} onClick={onRoutine} className={`${ROW} cursor-pointer ${ui.row}`}>
                <Mark kind="step" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{routineTitle(routine)}</span>
                <Aside>{routineAside(routine, changes, previewId)}</Aside>
              </button>
              <Fold open={routineOpen}>
                <RoutineItems items={routine.items} />
              </Fold>
            </li>
          )}
        </ul>
      </Fold>
    </div>
  );
}

export function RoutineItems({ items = [] }: { items?: string[] }) {
  return (
    <ul className={`m-0 list-none pt-0.5 pr-0 pb-3 pl-8 text-[13px] leading-relaxed [overflow-wrap:anywhere] ${ui.muted}`}>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
