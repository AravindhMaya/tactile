import type { FocusEvent, PointerEvent } from "react";
import { Diff } from "./Diff";
import { undoLabel } from "./logic";
import { ui } from "./styles";
import type { Change } from "./types";

interface Props {
  change: Change;
  /** What was checked, assumed or undone. */
  note: string;
  previewing: boolean;
  working: boolean;
  failed: boolean;
  onPreview: (on: boolean) => void;
  onKeep?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onAsk?: () => void;
  /** Go to the next change. Left out when none are waiting. */
  onNext?: () => void;
}

/** The proof for one change, and what to do about it. */
export function ChangePanel({ change, note, previewing, working, failed, onPreview, onKeep, onUndo, onRedo, onAsk, onNext }: Props) {
  const { status } = change;
  const undone = status === "undone";
  // One button, so focus stays on it as Undo turns into Redo.
  const act = undone ? { label: "Redo", run: onRedo } : change.undoable ? { label: undoLabel(change), run: onUndo } : status === "asked" ? undefined : { label: "Ask for a fix", run: onAsk };
  // Leaning on Undo shows what it will do. Touch has no hover, so there the label says it.
  const lean = change.undoable && !undone && {
    onPointerEnter: (e: PointerEvent) => e.pointerType === "mouse" && onPreview(true),
    onPointerLeave: () => onPreview(false),
    onFocus: (e: FocusEvent) => e.target.matches(":focus-visible") && onPreview(true),
    onBlur: () => onPreview(false),
  };

  return (
    <>
      <Diff before={change.before ?? []} after={change.after ?? []} state={undone ? "back" : previewing ? "lean" : "now"} />
      {note && <p className={`m-0 text-[13px] leading-snug [overflow-wrap:anywhere] ${ui.muted}`}>{note}</p>}
      <p role="alert" className={failed ? "m-0 mt-1.5 text-[13px] font-medium" : "sr-only"}>
        {failed ? "That didn’t work. Check before you try again." : ""}
      </p>
      <div className="mt-3 flex gap-2 empty:hidden">
        {status === "review" && onKeep && (
          <button type="button" disabled={working} onClick={onKeep} className={ui.soft}>
            Keep
          </button>
        )}
        {status !== "review" && onNext && (
          <button type="button" onClick={onNext} className={ui.soft}>
            Next
          </button>
        )}
        {act?.run && (
          <button key="act" type="button" aria-disabled={working} onClick={working ? undefined : act.run} {...lean} className={`${ui.primary} ${working ? "opacity-60" : ""}`}>
            {working ? "Working…" : act.label}
          </button>
        )}
      </div>
    </>
  );
}
