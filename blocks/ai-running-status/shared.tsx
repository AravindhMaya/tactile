"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { Check, LoaderCircle } from "lucide-react";
import { type StepMore, type Phase, type Item } from "./types";
import { fmt } from "./useRun";

/* ───────────────────────── motion helpers ───────────────────────── */

export function useMotionKit(bounce: number) {
  const reduced = !!useReducedMotion();
  const b = Math.min(1, Math.max(0, bounce)) * 0.5;
  const move: Transition = reduced
    ? { default: { duration: 0 }, opacity: { duration: 0.18 } }
    : { default: { type: "spring", duration: 0.6, bounce: b }, opacity: { duration: 0.22 } };
  // Size changes never overshoot, so the layout stays calm.
  const size: Transition = reduced
    ? { duration: 0 }
    : { type: "spring", duration: 0.5, bounce: 0 };
  return { reduced, move, size };
}

/* ───────────────────────── shared bits ───────────────────────── */

export function StatusIcon({ phase, reduced, big = false }: { phase: Phase; reduced: boolean; big?: boolean }) {
  return (
    <span className={`relative grid shrink-0 place-items-center ${big ? "size-8" : "size-5"}`} aria-hidden>
      <AnimatePresence initial={false}>
        {phase === "running" ? (
          <motion.span
            key="run"
            className={`absolute inset-0 grid place-items-center rounded-full ${big ? "bg-current/10" : ""}`}
            initial={{ opacity: 0 }}
            animate={reduced ? { opacity: [0.4, 1, 0.4] } : { opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              reduced
                ? { opacity: { duration: 1.6, repeat: Infinity, ease: "easeInOut" } }
                : { duration: 0.15 }
            }
          >
            {/* CSS spin: it keeps turning even when this mounts with its entrance animation skipped. */}
            <LoaderCircle size={big ? 20 : 18} strokeWidth={2.25} className={reduced ? "" : "animate-spin [animation-duration:0.9s]"} />
          </motion.span>
        ) : (
          <motion.span
            key={phase}
            className={
              "absolute inset-0 grid place-items-center rounded-full " +
              (phase === "final" ? "bg-(--s-ok) text-white" : "bg-current/10 text-current")
            }
            initial={{ opacity: 0, scale: reduced ? 1 : 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={reduced ? { duration: 0.15 } : { type: "spring", duration: 0.45, bounce: 0.3 }}
          >
            <Check size={big ? 16 : 12} strokeWidth={3} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export function Label({ children, className = "text-[15px]" }: { children: string; className?: string }) {
  return (
    <span className={"w-0 min-w-0 flex-1 truncate font-medium leading-5 " + className} title={children}>
      {children}
    </span>
  );
}

export const Time = ({ ms, phase, className = "text-xs" }: { ms: number; phase: Phase; className?: string }) => (
  <span className={`shrink-0 tabular-nums text-current/55 ${className}`}>{phase === "running" ? "now" : fmt(ms)}</span>
);

/* ───────────────────────── Stack + Deck ───────────────────────── */

/** Soft lift for floating cards. light-dark() follows the colour-scheme of the nearest data-theme. */
export const SHADOW = "shadow-[0_10px_24px_-10px_light-dark(rgba(0,0,0,0.16),rgba(0,0,0,0.65)),0_1px_2px_light-dark(rgba(0,0,0,0.06),rgba(0,0,0,0.3))]";

export const H = 64;
export const GAP = 8;
export const PEEK = 10;
export const FAN = 8;

export interface BaseProps {
  items: Item[];
  open: boolean;
  visible: number;
  border: string;
  listId: string;
  bounce: number;
}

export interface PileProps extends BaseProps {
  mode: "stack" | "deck";
  expanded: string | null;
  onExpand: (key: string | null) => void;
  onClose: () => void;
}

export function MoreBody({
  more,
  onHeight,
  indent = "pl-16",
  detail,
}: {
  more: StepMore;
  onHeight: (h: number) => void;
  indent?: string;
  detail?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const cb = useRef(onHeight);
  useEffect(() => {
    cb.current = onHeight;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const report = () => cb.current(el.offsetHeight);
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <span ref={ref} className={`block pr-4 pb-4 text-left font-normal ${indent}`}>
      {detail && <span className="block font-mono text-[13px] leading-[18px] break-words text-current/45">{detail}</span>}
      {more.text && <span className={`block text-sm leading-[1.5] text-current/75 ${detail ? "mt-2" : ""}`}>{more.text}</span>}
      {more.code && (
        <span className="mt-2 block rounded-[10px] bg-current/8 px-2.5 py-2 font-mono text-xs leading-[1.5] break-words whitespace-pre-wrap text-current/85">
          {more.code}
        </span>
      )}
      {more.chips && more.chips.length > 0 && (
        <span className="mt-2 flex flex-wrap gap-1.5">
          {more.chips.map((c) => (
            <span key={c} className="rounded-full bg-current/8 px-2 py-0.5 text-xs text-current/60">
              {c}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

/** One expandable row for the list styles: hover (mouse), focus-visible, or tap toggles its extra context. */
export function RowShell({
  interactive,
  isExp,
  open,
  itemKey,
  onExpand,
  onClose,
  className,
  style,
  children,
}: {
  interactive: boolean;
  isExp: boolean;
  open: boolean;
  itemKey: string;
  onExpand: (key: string | null) => void;
  onClose: () => void;
  className: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  if (!interactive)
    return (
      <div
        className={`${className} w-full`}
        style={style}
        onClick={(e) => {
          if (open && (e.nativeEvent as PointerEvent).pointerType === "touch") onClose();
        }}
      >
        {children}
      </div>
    );
  return (
    <button
      type="button"
      aria-expanded={isExp}
      style={style}
      className={`${className} w-full cursor-pointer rounded-[inherit] bg-transparent p-0 text-left text-inherit outline-offset-[-3px] outline-(--s-ink) focus-visible:outline-2`}
      onFocus={(e) => {
        if (e.currentTarget.matches(":focus-visible")) onExpand(itemKey);
      }}
      onClick={(e) => {
        const t = (e.nativeEvent as PointerEvent).pointerType;
        if (t === "mouse" || t === "pen") return;
        onExpand(isExp ? null : itemKey);
      }}
    >
      {children}
    </button>
  );
}
