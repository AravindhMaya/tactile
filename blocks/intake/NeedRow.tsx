"use client";

import { useId, useRef, useState, type ReactNode, type Ref } from "react";
import { Sheet } from "./Sheet";
import { EASE, ui } from "./styles";
import type { IntakeItem, ItemKind } from "./types";

const THUMB = 38;

interface Props {
  item: IntakeItem;
  /** What to call it if it has no name: "Page 15". */
  fallback: string;
  kind: ItemKind;
  images: boolean;
  open: boolean;
  onFix?: (id: string) => void | Promise<unknown>;
  thumb: Ref<HTMLButtonElement>;
}

/** Opens and closes to the height of what is inside. `inert` puts it out of reach at once. */
function Fold({ open, id, className = "", children }: { open: boolean; id?: string; className?: string; children: ReactNode }) {
  return (
    <div id={id} inert={!open} className={`grid transition-[grid-template-rows,opacity,visibility] duration-[420ms] ${EASE} ${open ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr] opacity-0"} ${className}`}>
      <div className="min-h-0 min-w-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** The one thing that needs a person: what it is, what is wrong, and the button that puts it right. */
export function NeedRow({ item, fallback, kind, images, open, onFix, thumb }: Props) {
  const [state, setState] = useState<"idle" | "working" | "failed">("idle");
  const [looking, setLooking] = useState(false);
  const busy = useRef(false);
  const panel = useId();
  const name = item.name || fallback;
  const image = images ? item.image : undefined;
  const label = state === "working" ? "Working…" : item.fix || "Try again";

  const fix = async () => {
    if (busy.current || !onFix) return;
    busy.current = true;
    setState("working");
    setLooking(false);
    try {
      await onFix(item.id);
      setState("idle");
    } catch {
      setState("failed");
    } finally {
      busy.current = false;
    }
  };

  return (
    <Fold open={open} className="-mx-1">
      {/* The padding leaves room for the focus ring, which the fold would cut off. */}
      <div data-need={item.id} className="p-1 pt-3">
        <div className="rounded-[20px] border border-(--i-line) bg-(--i-card) p-2">
          <div className="flex items-center gap-3">
            <button ref={thumb} type="button" disabled={!image} aria-expanded={image ? looking : undefined} aria-controls={image ? panel : undefined} aria-label={`Look at ${name}`} onClick={() => setLooking((v) => !v)} className={`${ui.look} w-11`}>
              <Sheet image={image} kind={kind} width={THUMB} held />
            </button>
            <p className="m-0 min-w-0 flex-1 text-sm leading-snug">
              <span className="line-clamp-2 font-medium wrap-anywhere">{name}</span>
              {(state === "failed" || item.why) && <span className={`line-clamp-2 text-[13px] wrap-anywhere ${ui.muted}`}>{state === "failed" ? "That didn’t work. Try again." : item.why}</span>}
            </p>
            {onFix && (
              <button type="button" aria-label={`${label} ${name}`} disabled={state === "working"} onClick={fix} className={ui.primary}>
                {label}
              </button>
            )}
          </div>
          {image && (
            <Fold open={looking} id={panel}>
              <img src={image} alt={[name, item.why].filter(Boolean).join(": ")} className="mt-2 max-h-56 w-full rounded-[13px] bg-(--i-soft) object-contain" />
            </Fold>
          )}
        </div>
      </div>
    </Fold>
  );
}
