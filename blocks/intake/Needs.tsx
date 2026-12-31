"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { Sheet } from "./Sheet";
import { EASE, ui } from "./styles";
import type { IntakeItem, ItemKind, Words } from "./types";

const STACK = 3;

interface Props {
  /** Everything that has failed at least once, in order. */
  items: { item: IntakeItem; name: string }[];
  kind: ItemKind;
  words: Words;
  images: boolean;
  open: boolean;
  onFix?: (id: string) => void | Promise<unknown>;
  onFixAll?: (ids: string[]) => void | Promise<unknown>;
  onLeaveOut?: (ids: string[]) => void;
}

/** Opens and closes to the height of what is inside. `inert` puts it out of reach at once. */
function Fold({ open, id, className = "", children }: { open: boolean; id?: string; className?: string; children: ReactNode }) {
  return (
    <div id={id} data-fold inert={!open} className={`grid transition-[grid-template-rows,opacity,visibility] duration-[420ms] ${EASE} ${open ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr] opacity-0"} ${className}`}>
      <div className="min-h-0 min-w-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** What needs a person: one item with its buttons, or several in one row that opens. */
export function Needs({ items, kind, words, images, open, onFix, onFixAll, onLeaveOut }: Props) {
  const failed = items.filter(({ item }) => item.status === "failed");
  // While the card folds away it goes on showing what it held.
  const [held, setHeld] = useState(failed);
  if (failed.length > 0 && (failed.length !== held.length || failed.some((f, n) => f.item !== held[n]?.item))) setHeld(failed);
  const shown = failed.length > 0 ? failed : held;

  const [expanded, setExpanded] = useState(false);
  const [looking, setLooking] = useState<string>();
  const [states, setStates] = useState<Record<string, "working" | "failed" | undefined>>({});
  const busy = useRef(new Set<string>());
  const panel = useId();

  const many = shown.length > 1;
  const ids = shown.map(({ item }) => item.id);
  const listed = many && (expanded || !(onFixAll || onLeaveOut));
  const working = ids.some((id) => states[id] === "working");

  const run = async (which: string[], call: () => void | Promise<unknown>) => {
    if (which.some((id) => busy.current.has(id))) return;
    const mark = (state?: "working" | "failed") => setStates((all) => ({ ...all, ...Object.fromEntries(which.map((id) => [id, state])) }));
    which.forEach((id) => busy.current.add(id));
    mark("working");
    setLooking(undefined);
    try {
      await call();
      mark();
    } catch {
      mark("failed");
    } finally {
      which.forEach((id) => busy.current.delete(id));
    }
  };
  const leave = (which: string[]) => {
    setLooking(undefined);
    onLeaveOut?.(which);
  };

  return (
    <Fold open={open && failed.length > 0} className="-mx-1">
      {/* The padding leaves room for the focus ring, which the fold would cut off. */}
      <div data-need className="p-1 pt-3">
        <div className="rounded-[20px] border border-(--i-line) bg-(--i-card) p-2">
          <Fold open={many}>
            <div className="flex items-center gap-3 p-0.5">
              <span aria-hidden="true" className="flex shrink-0">
                {shown.slice(0, STACK).map(({ item }, n) => (
                  <span key={item.id} data-thumb={item.id} className={n > 0 ? "-ml-6" : ""}>
                    <Sheet image={images ? item.image : undefined} kind={kind} width={38} held />
                  </span>
                ))}
              </span>
              <p className="m-0 min-w-0 flex-1 text-sm leading-snug">
                <span className="block font-medium">
                  {shown.length} {words.many} need you
                </span>
                <span className={`block truncate text-[13px] ${ui.muted}`}>{many && ids.some((id) => states[id] === "failed") ? "That didn’t work. Try again." : shown.map((s) => s.name).join(", ")}</span>
              </p>
              {(onFixAll || onLeaveOut) && (
                <button type="button" aria-expanded={listed} aria-controls={panel} aria-label={`See the ${shown.length} ${words.many}`} onClick={() => setExpanded((v) => !v)} className={`${ui.close} mr-0!`}>
                  <svg aria-hidden="true" viewBox="0 0 18 18" className={`size-4 transition-transform duration-300 motion-reduce:transition-none ${listed ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4.5 7l4.5 4.5L13.5 7" />
                  </svg>
                </button>
              )}
            </div>
          </Fold>
          <div id={panel}>
            {items.map(({ item, name }, n) => {
              const image = images ? item.image : undefined;
              const state = states[item.id];
              const here = ids.includes(item.id);
              return (
                <Fold key={item.id} open={here && (!many || listed)}>
                  <div data-item={item.id} className={`p-0.5 ${many ? "mt-1.5 border-t border-(--i-line) pt-2" : ""}`}>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <button type="button" data-thumb={item.id} disabled={!image} aria-expanded={image ? looking === item.id : undefined} aria-controls={image ? `${panel}-${n}` : undefined} aria-label={`Look at ${name}`} onClick={() => setLooking((v) => (v === item.id ? undefined : item.id))} className={`${ui.look} w-11`}>
                        <Sheet image={image} kind={kind} width={many ? 30 : 38} held />
                      </button>
                      <p className="m-0 min-w-32 flex-1 text-sm leading-snug">
                        <span className="line-clamp-2 font-medium wrap-anywhere">{name}</span>
                        {(state === "failed" || item.why) && <span className={`line-clamp-2 text-[13px] wrap-anywhere ${ui.muted}`}>{state === "failed" ? "That didn’t work. Try again." : item.why}</span>}
                      </p>
                      {(onLeaveOut || onFix) && (
                        // One item: the buttons sit beside it if there is room, and share the width below it if not.
                        <span className={many ? "ml-auto flex max-w-full items-center gap-1" : "mt-1 flex w-full gap-2 *:flex-1 @min-[400px]:mt-0 @min-[400px]:w-auto @min-[400px]:max-w-1/2 @min-[400px]:*:flex-initial"}>
                          {onLeaveOut && (
                            <button type="button" aria-label={`Leave out ${name}`} disabled={state === "working"} onClick={() => leave([item.id])} className={many ? `${ui.quiet} mr-0!` : ui.secondary}>
                              Leave out
                            </button>
                          )}
                          {onFix && (
                            <button type="button" aria-label={`${state === "working" ? "Working…" : item.fix || "Try again"} ${name}`} disabled={state === "working"} onClick={() => run([item.id], () => onFix(item.id))} className={many ? ui.secondary : ui.primary}>
                              {state === "working" ? "Working…" : item.fix || "Try again"}
                            </button>
                          )}
                        </span>
                      )}
                    </div>
                    {image && (
                      <Fold open={looking === item.id} id={`${panel}-${n}`}>
                        <img src={image} alt={[name, item.why].filter(Boolean).join(": ")} className="mt-2 max-h-56 w-full rounded-[13px] bg-(--i-soft) object-contain" />
                      </Fold>
                    )}
                  </div>
                </Fold>
              );
            })}
          </div>
          {many && (onLeaveOut || onFixAll) && (
            <div className="mt-2 flex gap-2">
              {onLeaveOut && (
                <button type="button" disabled={working} onClick={() => leave(ids)} className={`${ui.secondary} flex-1`}>
                  Leave all out
                </button>
              )}
              {onFixAll && (
                <button type="button" disabled={working} onClick={() => run(ids, () => onFixAll(ids))} className={`${ui.primary} flex-1`}>
                  {working ? "Working…" : words.all}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </Fold>
  );
}
