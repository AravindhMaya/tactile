import { motion, useReducedMotion, useDragControls } from "motion/react";
import { type KeyboardEvent, type ReactNode, type RefObject, useEffect } from "react";
import { SHADOW } from "./data";
import type { Anchor } from "./text";
import { usePlacement, useKeyboardInset } from "./useLayout";

/** What the floating card and the bottom sheet both receive. */
export interface FrameProps {
  frameRef: RefObject<HTMLDivElement | null>;
  rootRef: RefObject<HTMLElement | null>;
  anchor: Anchor;
  onKeyDown: (e: KeyboardEvent) => void;
  onDismiss: () => void;
  /** Move focus into the frame on open. */
  takeFocus: boolean;
  children: ReactNode;
}

/** Below this height the quick chips would push the ask box out of the card. */
const SHORT = 320;

/** Desktop: a card with an arrow, attached to the excerpt. */
export function FloatingFrame({ frameRef, rootRef, anchor, onKeyDown, children }: FrameProps) {
  const placement = usePlacement(rootRef, anchor);
  const reduced = useReducedMotion();
  if (!placement) return null;

  const { side, left, width, offset, maxHeight, arrow } = placement;
  const below = side === "below";
  return (
    <motion.div
      ref={frameRef}
      role="dialog"
      aria-label="Side clarification"
      onKeyDown={onKeyDown}
      style={{ left, width, [below ? "top" : "bottom"]: offset, transformOrigin: `${arrow}px ${below ? "top" : "bottom"}` }}
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: below ? -6 : 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={reduced ? { duration: 0.1 } : { type: "spring", stiffness: 420, damping: 32 }}
      className="absolute z-20 text-[14px] leading-[1.55]"
    >
      <span aria-hidden style={{ left: arrow - 6 }} className={`absolute size-3 rotate-45 border-(--s-line) bg-(--s-card) ${below ? "-top-1.5 border-t border-l" : "-bottom-1.5 border-r border-b"}`} />
      <div style={{ maxHeight }} data-short={maxHeight < SHORT || undefined} className={`flex flex-col gap-3 overflow-y-auto rounded-[28px] border border-(--s-line) bg-(--s-card) p-3 ${SHADOW}`}>
        {children}
      </div>
    </motion.div>
  );
}

/** Phones: a sheet at the bottom of the chat. Swipe the handle down to minimize. */
export function SheetFrame({ frameRef, rootRef, onKeyDown, onDismiss, takeFocus, children }: FrameProps) {
  const reduced = useReducedMotion();
  const drag = useDragControls();
  const inset = useKeyboardInset(rootRef);
  // Focus the sheet, not the input, so the keyboard does not cover it on open.
  useEffect(() => {
    if (takeFocus) frameRef.current?.focus({ preventScroll: true });
  }, [frameRef, takeFocus]);

  return (
    <motion.div
      ref={frameRef}
      role="dialog"
      aria-label="Side clarification"
      tabIndex={-1}
      data-sheet
      onKeyDown={onKeyDown}
      drag="y"
      dragControls={drag}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.8 }}
      onDragEnd={(_, info) => {
        if (info.offset.y > 80 || info.velocity.y > 500) onDismiss();
      }}
      style={{ bottom: inset }}
      initial={reduced ? { opacity: 0 } : { y: "100%" }}
      animate={reduced ? { opacity: 1 } : { y: 0 }}
      transition={reduced ? { duration: 0.1 } : { type: "spring", stiffness: 380, damping: 36 }}
      className={`absolute inset-x-0 z-20 flex max-h-[80%] flex-col gap-3 rounded-t-[28px] border border-b-0 border-(--s-line) bg-(--s-card) px-4 pb-4 text-[15px] leading-[1.55] outline-none ${SHADOW}`}
    >
      <div aria-hidden onPointerDown={(e) => drag.start(e)} className="-mx-4 -mb-2 flex h-7 shrink-0 cursor-grab touch-none items-center justify-center">
        <span className="h-1 w-9 rounded-full bg-(--s-line)" />
      </div>
      {children}
    </motion.div>
  );
}
