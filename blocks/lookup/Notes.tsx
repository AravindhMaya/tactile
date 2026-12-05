import { Undo2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useState, type RefObject, useEffect, useRef } from "react";
import { Marker } from "./Marker";
import { SideWindow, type Layout } from "./SideWindow";
import { SHADOW } from "./data";
import { useMarkerSpots } from "./useLayout";
import type { Threads } from "./useThreads";

/** Everything layered over the chat: markers, the open side window and Undo. */
export function Notes({ rootRef, threads, layout, compact, version }: { version: number; rootRef: RefObject<HTMLElement | null>; threads: Threads; layout: Layout; compact: boolean }) {
  const { open, removed } = threads;
  const spots = useMarkerSpots(rootRef, threads.threads, version);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [focusUndo, setFocusUndo] = useState(false);
  const focused = useCallback(() => setFocusId(null), []);

  const remove = (id: string, keyboard: boolean) => {
    setFocusUndo(keyboard);
    threads.remove(id);
  };
  const undo = () => {
    if (removed) setFocusId(removed.id);
    threads.undo();
  };

  return (
    <>
      {spots.map((spot) => {
        const thread = threads.threads.find((t) => t.id === spot.id);
        return thread && thread !== open && <Marker key={spot.id} spot={spot} thread={thread} focus={focusId === spot.id} onFocused={focused} onOpen={() => threads.reopen(spot.id)} onDelete={(keyboard) => remove(spot.id, keyboard)} />;
      })}
      {open && (
        <SideWindow
          key={open.id}
          layout={layout}
          compact={compact}
          rootRef={rootRef}
          thread={open}
          byReader={threads.byReader}
          onDraft={(text) => threads.setDraft(open.id, text)}
          onAsk={(text) => threads.ask(open, text)}
          onStop={() => threads.stop(open.id)}
          onRetry={() => threads.retry(open)}
          onScroll={(scroll) => threads.setScroll(open.id, scroll)}
          onDelete={() => remove(open.id, false)}
          onMinimize={(refocus) => {
            if (refocus) setFocusId(open.id);
            threads.minimize();
          }}
        />
      )}
      {removed && <UndoToast key={removed.id} focus={focusUndo} onUndo={undo} onExpire={threads.forget} />}
    </>
  );
}

const LIFE_MS = 6000;

interface UndoProps {
  /** Take focus, when the delete came from the keyboard. */
  focus: boolean;
  onUndo: () => void;
  onExpire: () => void;
}

/** "Note deleted · Undo". It waits while hovered or focused. */
export function UndoToast({ focus, onUndo, onExpire }: UndoProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  });
  useEffect(() => {
    if (focus) ref.current?.focus({ preventScroll: true });
  }, [focus]);
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => expire.current(), LIFE_MS);
    return () => clearTimeout(timer);
  }, [held]);

  return (
    <motion.div
      data-lookup-pill
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      style={{ x: "-50%" }}
      initial={{ opacity: 0, y: reduced ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0.1 } : { type: "spring", stiffness: 420, damping: 32 }}
      className={`absolute bottom-24 left-1/2 z-30 flex items-center gap-3 rounded-full border border-(--s-line) bg-(--s-card) py-1 pr-1 pl-4 text-[13px] whitespace-nowrap ${SHADOW}`}
    >
      <span role="status">Note deleted</span>
      <button ref={ref} type="button" onClick={onUndo} className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-(--s-ink) px-3 font-medium text-(--s-card) outline-offset-2 outline-(--s-ink) focus-visible:outline-2">
        <Undo2 size={13} aria-hidden />
        Undo
      </button>
    </motion.div>
  );
}
