"use client";

import { useId, useState } from "react";
import { Fold } from "./Fold";
import { aside, evidence, routineAside, routineTitle, stepAt, waiting } from "./logic";
import { Mark, type MarkKind } from "./Marks";
import { Roll } from "./Roll";
import { EASE, ui } from "./styles";
import { RoutineItems } from "./Timeline";
import type { LayoutProps } from "./types";

/** Past this many, single segments are too thin to read, so they join into one bar. */
const MAX_SEGMENTS = 12;

/** One pill that rolls through the steps, then through the changes, one decision at a time. */
export function Ticker({ steps, changes, routine, reviewing, openId, routineOpen, previewId, onOpen, onRoutine, panel }: LayoutProps) {
  const [listing, setListing] = useState(false);
  const below = useId();
  const at = stepAt(steps);
  const step = steps[at < 0 ? steps.length - 1 : at];
  const current = changes.find((c) => c.id === openId);
  const left = waiting(changes).length;
  const listed = reviewing && (listing || routineOpen);

  let mark: MarkKind = at < 0 ? "finished" : "running";
  let label = at < 0 ? "All done" : (step?.label ?? "");
  let end = at < 0 ? "" : "now";
  if (reviewing) {
    mark = listed ? "step" : current ? current.status : left ? "review" : "finished";
    label = listed ? "All changes" : current ? current.title : left ? "Choose a change" : changes.length ? "All reviewed" : "Nothing to review";
    end = !listed && current ? aside(current) : "";
  }
  const parts = reviewing ? changes.map((c) => c.status !== "review") : steps.map((_, i) => at < 0 || i < at);
  const filled = parts.filter(Boolean).length;
  const bars = parts.length > MAX_SEGMENTS ? [filled / parts.length] : parts.map(Number);

  return (
    <div>
      <button
        type="button"
        data-head=""
        aria-expanded={listed}
        aria-controls={below}
        aria-label={reviewing ? `${label}. ${listed ? "Hide" : "Show"} all changes` : label}
        onClick={() => {
          if (!reviewing) return;
          if (routineOpen) onRoutine();
          setListing(!listed);
        }}
        className={`flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[28px] px-4 py-3 text-left outline-offset-2 outline-(--r-ink) focus-visible:outline-2 ${ui.card}`}
      >
        <Mark key={mark} kind={mark} />
        <span className="min-w-0 flex-1">
          <Roll text={label} wrap className="text-[15px] leading-5 font-medium" />
          <span aria-hidden="true" className="mt-2 flex gap-1">
            {bars.map((fill, i) => (
              <span key={i} data-filled={fill === 1} className="h-1 flex-1 overflow-hidden rounded-full bg-current/10">
                <span className={`block h-full origin-left rounded-full bg-current transition-transform duration-500 ${EASE}`} style={{ transform: `scaleX(${fill})` }} />
              </span>
            ))}
          </span>
        </span>
        {end && <span className={`max-w-[35%] shrink-0 truncate text-xs ${ui.muted}`}>{end}</span>}
      </button>
      <div id={below}>
        <Fold open={reviewing && (listed || Boolean(current))}>
          {/* The bottom padding leaves room for the shadow, which the fold would cut. */}
          <div className="px-0.5 pt-2 pb-5">
            <div className={`rounded-[24px] px-4 py-2 ${ui.card}`}>
              {changes.map((c) => (
                <Fold key={c.id} open={!listed && current?.id === c.id}>
                  <div className="pt-2 pb-2">{panel(c, evidence(c))}</div>
                </Fold>
              ))}
              <Fold open={listed}>
                <ul aria-label="Changes" className="m-0 list-none p-0">
                  {changes.map((c) => (
                    <li key={c.id} data-status={c.status}>
                      <button
                        type="button"
                        onClick={(e) => {
                          // The list folds away, so focus goes back to the pill.
                          e.currentTarget.closest("section")?.querySelector<HTMLElement>("[data-head]")?.focus({ preventScroll: true });
                          setListing(false);
                          onOpen(c.id);
                        }}
                        className={`flex min-h-11 w-full cursor-pointer items-center gap-3 py-1 text-left ${ui.row}`}
                      >
                        <Mark key={c.status} kind={c.status} />
                        <span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere]">{c.title}</span>
                        <span className={`max-w-[45%] shrink-0 truncate text-xs ${ui.muted}`}>{aside(c)}</span>
                      </button>
                    </li>
                  ))}
                  {routine && (
                    <li>
                      <button
                        type="button"
                        aria-expanded={routineOpen}
                        onClick={() => {
                          setListing(true);
                          onRoutine();
                        }}
                        className={`flex min-h-11 w-full cursor-pointer items-center gap-3 py-1 text-left ${ui.row}`}
                      >
                        <Mark kind="step" />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{routineTitle(routine)}</span>
                        <span className={`shrink-0 text-xs ${ui.muted}`}>{routineAside(routine, changes, previewId)}</span>
                      </button>
                      <Fold open={routineOpen}>
                        <RoutineItems items={routine.items} />
                      </Fold>
                    </li>
                  )}
                </ul>
              </Fold>
            </div>
          </div>
        </Fold>
      </div>
    </div>
  );
}
