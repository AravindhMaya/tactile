"use client";

import { useState, type Ref } from "react";
import { Sheet } from "./Sheet";
import type { IntakeItem, ItemKind } from "./types";

const DROP = 220;

/** Runs once, as the sheet that has been read leaves through the slot. */
function drop(el: HTMLElement | null) {
  el?.animate([{ transform: "none" }, { transform: "translateY(110%)" }], { duration: DROP, easing: "cubic-bezier(.5,0,.8,.6)", fill: "forwards" });
}

/** Runs once, when the reading is closed. */
function leave(el: HTMLElement | null) {
  el?.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-110%)", opacity: 0 }], { duration: DROP * 1.5, easing: "cubic-bezier(.5,0,.8,.6)", fill: "forwards" });
}

interface Props {
  items: IntakeItem[];
  at: number;
  next: number;
  /** Everything is in: the last sheet rests half way through. */
  finished: boolean;
  kind: ItemKind;
  images: boolean;
  size: number;
  reduced: boolean;
  /** The person closed it: the sheet leaves the way it came. */
  closed: boolean;
  /** Where sheets fly from and to. */
  mouth: Ref<HTMLSpanElement>;
}

/** Sheets feed into a slot, one at a time. */
export function Slot({ items, at, next, finished, kind, images, size, reduced, closed, mouth }: Props) {
  const now = items[at];
  // The sheet before this one is kept for as long as it takes to drop through.
  const [pair, setPair] = useState({ now: now?.id, before: undefined as string | undefined });
  if (pair.now !== now?.id) setPair({ now: now?.id, before: pair.now });
  const before = items.find((i) => i.id === pair.before && i.status === "read");
  const queued = items[next];
  const picture = (item: IntakeItem) => (images ? item.image : undefined);

  return (
    <span aria-hidden="true" data-slot={closed ? "empty" : finished ? "full" : "feeding"} className="relative block shrink-0" style={{ width: size + 8, height: size * 1.3 + 7 }}>
      <span ref={mouth} className="absolute inset-x-1 top-0 bottom-[7px] overflow-hidden">
        {queued && !closed && <Sheet key={`queued-${queued.id}`} image={picture(queued)} kind={kind} width={size} className="absolute! top-0 left-0 opacity-50" />}
        {now && !(closed && reduced) && (
          <span key={closed ? "closed" : now.id} ref={closed ? leave : undefined} data-now className={`absolute top-0 left-0 ${finished ? "translate-y-[42%]" : ""}`}>
            <Sheet image={picture(now)} kind={kind} width={size} />
          </span>
        )}
        {before && !reduced && !finished && !closed && (
          <span key={`gone-${before.id}`} ref={drop} className="absolute top-0 left-0">
            <Sheet image={picture(before)} kind={kind} width={size} />
          </span>
        )}
      </span>
      <span className="absolute inset-x-0 bottom-[3px] h-[3px] rounded-full bg-current/60" />
    </span>
  );
}
