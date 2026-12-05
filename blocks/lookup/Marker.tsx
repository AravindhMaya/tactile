import { MessageSquareText, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { SHADOW } from "./data";
import type { Spot } from "./useLayout";
import { isBusy, type SideThread } from "./useThreads";

interface Props {
  spot: Spot;
  thread: SideThread;
  /** Take focus, after the card was closed from the keyboard or its button. */
  focus: boolean;
  onFocused: () => void;
  onOpen: () => void;
  /** `keyboard` is true when focus should move to Undo. */
  onDelete: (keyboard: boolean) => void;
}

/**
 * The note a minimized thread collapses into. It pulses while a reply is still running,
 * and grows a delete button on hover or focus.
 */
export function Marker({ spot, thread, focus, onFocused, onOpen, onDelete }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const busy = isBusy(thread);
  const count = thread.messages.filter((m) => m.role === "user").length;

  useEffect(() => {
    if (!focus) return;
    ref.current?.focus({ preventScroll: true });
    onFocused();
  }, [focus, onFocused]);

  return (
    <motion.div
      data-lookup-marker
      // Anchored by its left side, so growing on hover never shifts the part under the pointer.
      style={spot.dot ? { left: spot.x - 6, top: spot.y - 6 } : { left: spot.x, top: spot.y, y: "-50%" }}
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reduced ? { duration: 0.1 } : { type: "spring", stiffness: 500, damping: 28 }}
      onKeyDown={(e) => {
        if (e.key === "Delete" || e.key === "Backspace") onDelete(true);
      }}
      className={`group absolute z-10 flex items-center rounded-full border text-[11px] ${spot.dot ? "size-3 border-(--s-card) bg-(--s-ink)" : "h-5 border-(--s-line) bg-(--s-card)"} leading-none font-medium text-(--s-ink) tabular-nums ${SHADOW}`}
    >
      <button
        ref={ref}
        type="button"
        onClick={onOpen}
        aria-label={`Open side note on “${thread.anchor.quote}”, ${count} ${count === 1 ? "question" : "questions"}${busy ? ", replying" : ""}`}
        aria-keyshortcuts="Delete"
        className={`relative flex h-full cursor-pointer items-center gap-1 rounded-full outline-offset-2 outline-(--s-ink) after:absolute focus-visible:outline-2 ${spot.dot ? "w-full after:-inset-3" : "px-1.5 after:inset-x-0 after:-inset-y-1"}`}
      >
        {!spot.dot && (
          <>
            <MessageSquareText size={11} aria-hidden />
            {count > 0 && count}
            {busy && <motion.i aria-hidden className="size-1.5 rounded-full bg-(--s-ink)" animate={reduced ? undefined : { opacity: [0.25, 1, 0.25] }} transition={{ duration: 1, repeat: Infinity }} />}
          </>
        )}
      </button>
      {!spot.dot && (
        <button
          type="button"
          aria-label={`Delete side note on “${thread.anchor.quote}”`}
          // detail is 0 for a keyboard "click".
          onClick={(e) => onDelete(e.detail === 0)}
          className="grid h-4 w-0 cursor-pointer place-items-center overflow-hidden rounded-full bg-(--s-soft) opacity-0 outline-(--s-ink) transition-[width,opacity,margin] duration-200 group-focus-within:mr-0.5 group-focus-within:w-4 group-focus-within:opacity-100 group-hover:mr-0.5 group-hover:w-4 group-hover:opacity-100 focus-visible:outline-2 motion-reduce:transition-none pointer-coarse:hidden"
        >
          <X size={10} aria-hidden />
        </button>
      )}
    </motion.div>
  );
}
