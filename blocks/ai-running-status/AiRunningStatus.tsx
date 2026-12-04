"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react";
import { Check, LoaderCircle, RotateCcw, Sparkles } from "lucide-react";

/* ───────────────────────── types ───────────────────────── */

export type StatusVariant = "stack" | "ticker" | "timeline" | "deck";

/** What a card shows when it opens up: a sentence, a snippet or diff, and small facts. */
export interface StepMore {
  text?: string;
  code?: string;
  chips?: string[];
}

export interface StatusStep {
  /** Short, human headline: "Found the cause". */
  label: string;
  /** Exact place or fact under the headline: "src/billing/invoice.ts · line 84". */
  detail?: string;
  /** Extra context shown when the card opens. Without it the card doesn't expand. */
  more?: StepMore;
  /** Simulated length at 1× speed, in ms. Optional. */
  ms?: number;
}

export interface AiRunningStatusProps {
  /** Strings, or `{ label, ms }` with the simulated length at 100% speed. */
  steps?: ReadonlyArray<string | StatusStep>;
  /** Look of the widget. Also the first one shown when the switcher is on. */
  variant?: StatusVariant;
  /** Colour scheme. Omit to inherit Tactile's `data-theme` from a parent. */
  fill?: "light" | "dark";
  /** Thin border around the cards. */
  stroke?: boolean;
  /** How fast steps advance, in percent. 100 is normal. */
  speed?: number;
  /** How many steps stay readable when collapsed, 1–5. The ticker ignores it. */
  visible?: number;
  /** How lively the motion feels, 0–100. Capped to a soft spring. */
  bounce?: number;
  /** What the agent is working on, shown before the step count: "Fixing invoice rounding". */
  title?: string;
  /** Label of the last item. */
  doneLabel?: string;
  /** Result shown under the last item: "1 file changed · 24 tests passed". */
  doneDetail?: string;
  /** Show the small second line under each step. Screen readers still hear it. */
  showDetail?: boolean;
  /** On the wall: reserve a slot, so the header stays put while the open list grows the tile. */
  float?: boolean;
  /** Show the Stack / Ticker / Timeline / Deck switcher under the widget. Off in compact mode. */
  showStyles?: boolean;
  /** Show the Replay button. Defaults to on, except in compact mode. */
  showReplay?: boolean;
  /** Start over by itself a moment after finishing. Defaults to on in compact mode. */
  loop?: boolean;
  /** Tighter use (wall tiles, chat bubbles): no Replay button, loops. */
  compact?: boolean;
  /** Change this value to start the sequence over. */
  replayKey?: string | number;
  onDone?: () => void;
  className?: string;
}

const STYLES: { id: StatusVariant; label: string }[] = [
  { id: "stack", label: "Stack" },
  { id: "ticker", label: "Ticker" },
  { id: "timeline", label: "Timeline" },
  { id: "deck", label: "Deck" },
];

const DEFAULT_STEPS: StatusStep[] = [
  {
    label: "Understood the bug",
    detail: "Invoice totals are off by a cent",
    more: { text: "You said totals are a cent off on orders with tax, mostly on larger carts.", chips: ["From your message"] },
    ms: 1000,
  },
  {
    label: "Found the cause",
    detail: "src/billing/invoice.ts · line 84",
    more: {
      text: "Each line is rounded before tax is added, so the cents drift.",
      code: "const total = Math.round(sub * rate * 100) / 100",
      chips: ["Searched 12 files", "0.4s"],
    },
    ms: 1600,
  },
  {
    label: "Checked who else uses it",
    detail: "3 callers, all safe",
    more: { text: "checkout.ts, refund.ts and export.ts all call the same helper, so one change covers them.", chips: ["Read 3 files"] },
    ms: 1300,
  },
  {
    label: "Fixing the rounding",
    detail: "Editing invoice.ts · change 1 of 2",
    more: {
      text: "Rounding once at the end instead of on every line.",
      code: "- Math.round(sub * rate * 100) / 100\n+ roundOnce(sub * rate)",
      chips: ["Editing", "1 file"],
    },
    ms: 1900,
  },
  {
    label: "Running the tests",
    detail: "24 tests in src/billing",
    more: { text: "Running the billing suite to make sure nothing else moved.", chips: ["24 tests"] },
    ms: 1500,
  },
  {
    label: "Checking the result",
    detail: "Totals now match to the cent",
    more: { text: "Re-ran the three carts from your report.", chips: ["3 carts"] },
    ms: 1200,
  },
];

type Phase = "running" | "done" | "final";
interface Item {
  key: string;
  label: string;
  detail?: string;
  more?: StepMore;
  phase: Phase;
  ms: number;
}

/* ───────────────────────── sequence ───────────────────────── */

const DEFAULT_MS = [1000, 1600, 1300, 1900, 1400, 1700];

interface Run {
  idx: number;
  doneMs: number[];
  runMs: number;
  progress: number;
  totalMs: number;
  finished: boolean;
}

function useRun(
  steps: StatusStep[],
  speed: number,
  replayKey: unknown,
  onDone?: () => void,
): Run {
  const speedRef = useRef(speed);
  const doneRef = useRef(onDone);
  useEffect(() => {
    speedRef.current = Math.max(0.1, speed);
    doneRef.current = onDone;
  });

  const [run, setRun] = useState<Run>({
    idx: 0, doneMs: [], runMs: 0, progress: 0, totalMs: 0, finished: steps.length === 0,
  });

  useEffect(() => {
    const base = steps.map((s, i) => s.ms ?? DEFAULT_MS[i % DEFAULT_MS.length] ?? 1000);
    const doneMs: number[] = [];
    let idx = 0, v = 0, stepReal = 0, total = 0;
    let last = performance.now();
    setRun({ idx: 0, doneMs: [], runMs: 0, progress: 0, totalMs: 0, finished: base.length === 0 });
    if (base.length === 0) return;

    const id = setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      total += dt;
      stepReal += dt;
      v += dt * speedRef.current;
      while (idx < base.length && v >= (base[idx] ?? 0)) {
        v -= base[idx] ?? 0;
        doneMs.push(stepReal);
        stepReal = v / speedRef.current;
        idx++;
      }
      const finished = idx >= base.length;
      setRun({
        idx, doneMs: [...doneMs], runMs: stepReal,
        progress: finished ? 1 : v / (base[idx] ?? 1), totalMs: total, finished,
      });
      if (finished) {
        clearInterval(id);
        doneRef.current?.();
      }
    }, 60);
    return () => clearInterval(id);
  }, [steps, replayKey]);

  return run;
}

const fmt = (ms: number) => {
  const s = ms / 1000;
  return s < 10 ? `${s.toFixed(1)}s` : `${Math.round(s)}s`;
};

/* ───────────────────────── theme ───────────────────────── */

const PALETTE = {
  light: { page: "#ffffff", ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1", ok: "#2a9d6a" },
  dark: { page: "#0f1011", ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f", ok: "#4cc38a" },
} as const;

function tokens(fill?: "light" | "dark"): CSSProperties {
  const out: Record<string, string> = {};
  (Object.keys(PALETTE.light) as Array<keyof typeof PALETTE.light>).forEach((k) => {
    out[`--s-${k}`] = fill ? PALETTE[fill][k] : `var(--tactile-${k}, ${PALETTE.light[k]})`;
  });
  return out as CSSProperties;
}

/* ───────────────────────── motion helpers ───────────────────────── */

function useMotionKit(bounce: number) {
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

function StatusIcon({ phase, reduced, big = false }: { phase: Phase; reduced: boolean; big?: boolean }) {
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

function Label({ children, className = "text-[15px]" }: { children: string; className?: string }) {
  return (
    <span className={"w-0 min-w-0 flex-1 truncate font-medium leading-5 " + className} title={children}>
      {children}
    </span>
  );
}

const Time = ({ ms, phase, className = "text-xs" }: { ms: number; phase: Phase; className?: string }) => (
  <span className={`shrink-0 tabular-nums text-current/55 ${className}`}>{phase === "running" ? "now" : fmt(ms)}</span>
);

/* ───────────────────────── Stack + Deck ───────────────────────── */

/** Soft lift for floating cards. light-dark() follows the colour-scheme of the nearest data-theme. */
const SHADOW = "shadow-[0_10px_24px_-10px_light-dark(rgba(0,0,0,0.16),rgba(0,0,0,0.65)),0_1px_2px_light-dark(rgba(0,0,0,0.06),rgba(0,0,0,0.3))]";

const H = 64;
const GAP = 8;
const PEEK = 10;
const FAN = 8;

interface BaseProps {
  items: Item[];
  open: boolean;
  visible: number;
  border: string;
  listId: string;
  bounce: number;
}

interface PileProps extends BaseProps {
  mode: "stack" | "deck";
  expanded: string | null;
  onExpand: (key: string | null) => void;
  onClose: () => void;
}

function MoreBody({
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
function RowShell({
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

function Pile({ items, open, visible, mode, border, listId, bounce, expanded, onExpand, onClose }: PileProps) {
  const { reduced, move, size } = useMotionKit(bounce);
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const report = useCallback(
    (key: string, h: number) => setMeasured((m) => (m[key] === h ? m : { ...m, [key]: h })),
    [],
  );
  const n = items.length;
  const rows = Math.min(visible, n);
  const peeks = rows - 1;
  // Stack: the newest `visible` cards stay readable; up to two older ones peek out above them.
  const full = rows;
  const edges = mode === "stack" ? Math.min(2, n - full) : 0;
  const stackTop = edges * PEEK;

  // Open list: a card that is expanded gets taller and pushes the ones below it down.
  const extras = items.map((it) => (open && expanded === it.key ? measured[it.key] ?? 0 : 0));
  const openY: number[] = [];
  let acc = 0;
  items.forEach((_, i) => {
    openY.push(acc);
    acc += H + (extras[i] ?? 0) + GAP;
  });
  const openHeight = Math.max(0, acc - GAP);
  const height = open
    ? openHeight
    : mode === "stack" ? stackTop + full * H + (full - 1) * GAP : H + peeks * FAN + 6;

  const pose = (i: number) => {
    const d = n - 1 - i;
    if (open) return { x: 0, y: openY[i] ?? 0, height: H + (extras[i] ?? 0), scale: 1, rotate: 0, opacity: 1 };
    if (mode === "stack") {
      if (d < full) return { x: 0, y: stackTop + (full - 1 - d) * (H + GAP), height: H, scale: 1, rotate: 0, opacity: 1 };
      const k = d - full + 1;
      return k <= edges
        ? { x: 0, y: stackTop - k * PEEK, height: H, scale: 1 - k * 0.05, rotate: 0, opacity: 1 - (k - 1) * 0.35 }
        : { x: 0, y: 0, height: H, scale: 1 - (edges + 1) * 0.05, rotate: 0, opacity: 0 };
    }
    const top = peeks * FAN + 6;
    return d >= rows
      ? { x: -rows * 5, y: top - rows * FAN, height: H, scale: 0.92, rotate: -rows * 3, opacity: 0 }
      : { x: -d * 5, y: top - d * FAN, height: H, scale: 1 - d * 0.02, rotate: -d * 3, opacity: Math.max(0.35, 1 - d * 0.16) };
  };

  return (
    <motion.ol
      id={listId}
      aria-label="Steps"
      className="relative m-0 list-none p-0"
      initial={false}
      animate={{ height }}
      transition={size}
    >
      <AnimatePresence>
        {items.map((item, i) => {
          const d = n - 1 - i;
          const p = pose(i);
          const active = d === 0;
          const behind = !open && d >= (mode === "stack" ? full : 1);
          const readable = open || (mode === "stack" ? d < full : active);
          const isExp = open && expanded === item.key;
          const enter = reduced
            ? { ...p, opacity: 0 }
            : mode === "deck"
              ? { ...p, x: p.x + 28, y: p.y + 16, rotate: p.rotate + 8, opacity: 0 }
              : { ...p, y: p.y + 28, scale: p.scale * 0.96, opacity: 0 };
          const surface =
            mode === "deck" && active
              ? "bg-(--s-ink) text-(--s-page)"
              : behind
                ? "bg-[color-mix(in_oklab,var(--s-card),var(--s-ink)_11%)] text-(--s-ink)"
                : "bg-(--s-card) text-(--s-ink)";
          const interactive = open && !!item.more;
          const body = (
            <>
              <motion.span
                className="flex items-center gap-4 px-4"
                style={{ height: H }}
                animate={{ opacity: readable ? 1 : 0 }}
                transition={{ duration: reduced ? 0.15 : 0.22 }}
              >
                <StatusIcon phase={item.phase} reduced={reduced} big />
                <span className="flex w-0 min-w-0 flex-1 flex-col">
                  <span className={`block truncate text-[17px] leading-[22px] font-medium ${item.phase === "done" ? "text-current/60" : ""}`} title={item.label}>
                    {item.label}
                  </span>
                  {item.detail && (
                    <span className="block truncate font-mono text-[13px] leading-[18px] font-normal text-current/45" title={item.detail}>
                      {item.detail}
                    </span>
                  )}
                </span>
                <Time ms={item.ms} phase={item.phase} className="text-sm" />
              </motion.span>
              {item.more && (
                <motion.span
                  className="block"
                  inert={!isExp}
                  animate={{ opacity: isExp ? 1 : 0 }}
                  transition={{ duration: reduced ? 0.15 : 0.2, delay: isExp && !reduced ? 0.08 : 0 }}
                >
                  <MoreBody more={item.more} onHeight={(h) => report(item.key, h)} />
                </motion.span>
              )}
            </>
          );
          return (
            <motion.li
              key={item.key}
              className={`absolute inset-x-0 top-0 overflow-hidden rounded-[24px] border transition-[background-color,box-shadow] duration-300 ${border} ${surface} ${readable ? SHADOW : ""}`}
              style={{
                zIndex: i,
                transformOrigin: mode === "deck" ? "50% 100%" : "50% 0%",
              }}
              initial={enter}
              animate={p}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={move}
              onPointerEnter={(e) => {
                if (interactive && e.pointerType === "mouse") onExpand(item.key);
              }}
            >
              {interactive ? (
                <button
                  type="button"
                  aria-expanded={isExp}
                  className="block w-full cursor-pointer rounded-[inherit] bg-transparent p-0 text-left text-inherit outline-offset-[-3px] outline-(--s-ink) focus-visible:outline-2"
                  onFocus={(e) => {
                    if (e.currentTarget.matches(":focus-visible")) onExpand(item.key);
                  }}
                  onClick={(e) => {
                    const t = (e.nativeEvent as PointerEvent).pointerType;
                    if (t === "mouse" || t === "pen") return; // hover already handles it
                    onExpand(isExp ? null : item.key);
                  }}
                >
                  {body}
                </button>
              ) : (
                <div onClick={(e) => {
                  const t = (e.nativeEvent as PointerEvent).pointerType;
                  if (open && t === "touch") onClose();
                }}>{body}</div>
              )}
            </motion.li>
          );
        })}
      </AnimatePresence>
    </motion.ol>
  );
}

/* ───────────────────────── Timeline ───────────────────────── */

const ROW = 34;

interface ListProps {
  expanded: string | null;
  onExpand: (key: string | null) => void;
  onClose: () => void;
}

function Timeline({ items, open, visible, border, listId, bounce, expanded, onExpand, onClose }: BaseProps & ListProps) {
  const { reduced, move, size } = useMotionKit(bounce);
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const report = useCallback(
    (key: string, h: number) => setMeasured((m) => (m[key] === h ? m : { ...m, [key]: h })),
    [],
  );
  const n = items.length;
  const firstShown = open ? 0 : Math.max(0, n - (visible + 2));

  return (
    <div className={`rounded-[24px] border bg-(--s-card) px-4 py-3 text-(--s-ink) ${SHADOW} ${border}`}>
      <ol id={listId} aria-label="Steps" className="relative m-0 list-none p-0">
        <AnimatePresence initial={false}>
          {items.map((item, i) => {
            const d = n - 1 - i;
            const full = open || d < visible;
            const peek = !full && d < visible + 2;
            const interactive = open && full && !!item.more;
            const isExp = open && full && expanded === item.key;
            const extra = isExp ? measured[item.key] ?? 0 : 0;
            const h = (full ? ROW : peek ? 10 : 0) + extra;
            const dot = open ? 20 : d < visible ? 8 : 5;
            const running = item.phase === "running";
            const final = item.phase === "final";
            return (
              <motion.li
                key={item.key}
                className="relative flex flex-col justify-center overflow-hidden"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: h, opacity: h === 0 ? 0 : 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ default: size, opacity: { duration: 0.2 } }}
                onPointerEnter={(e) => {
                  if (interactive && e.pointerType === "mouse") onExpand(item.key);
                }}
              >
                {/* line segment through this row's dot */}
                <span
                  aria-hidden
                  className="absolute left-[9.5px] w-px bg-(--s-line)"
                  style={{
                    top: i === firstShown ? (full ? ROW / 2 : "50%") : 0,
                    bottom: i === n - 1 ? (full && extra === 0 ? ROW / 2 : "50%") : 0,
                  }}
                />
                <RowShell interactive={interactive} isExp={isExp} open={open} itemKey={item.key} onExpand={onExpand} onClose={onClose} className="flex shrink-0 items-center gap-3" style={{ height: ROW }}>
                <span className="relative z-[1] grid size-5 shrink-0 place-items-center" aria-hidden>
                  {running || final ? (
                    <StatusIcon phase={item.phase} reduced={reduced} />
                  ) : (
                    <motion.span
                      className="grid place-items-center overflow-hidden rounded-full bg-current/10"
                      initial={false}
                      animate={{
                        width: dot,
                        height: dot,
                        backgroundColor: open ? "rgba(128,128,128,0.16)" : "rgba(128,128,128,0.55)",
                      }}
                      transition={move}
                    >
                      <motion.span
                        className="text-(--s-ok)"
                        animate={{ opacity: open ? 1 : 0, scale: open ? 1 : 0.4 }}
                        transition={{ duration: reduced ? 0.15 : 0.25 }}
                      >
                        <Check size={12} strokeWidth={3} />
                      </motion.span>
                    </motion.span>
                  )}
                </span>
                <motion.span
                  className="flex min-w-0 flex-1 items-center gap-3"
                  animate={{ opacity: full ? (running || final || open ? 1 : 0.6) : 0 }}
                  transition={{ duration: 0.22 }}
                >
                  <Label className="text-sm">{item.label}</Label>
                  <Time ms={item.ms} phase={item.phase} />
                </motion.span>
                </RowShell>
                {item.more && (
                  <motion.span
                    className="block shrink-0 overflow-hidden"
                    inert={!isExp}
                    initial={false}
                    animate={{ height: extra, opacity: isExp ? 1 : 0 }}
                    transition={{ default: size, opacity: { duration: reduced ? 0.15 : 0.2 } }}
                  >
                    <MoreBody more={item.more} detail={item.detail} indent="pl-8" onHeight={(hh) => report(item.key, hh)} />
                  </motion.span>
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
    </div>
  );
}

/* ───────────────────────── Ticker ───────────────────────── */

interface TickerProps extends Omit<BaseProps, "visible"> {
  run: Run;
  total: number;
}

function Ticker({ items, run, total, open, border, listId, bounce, expanded, onExpand, onClose }: TickerProps & ListProps) {
  const { reduced, move, size } = useMotionKit(bounce);
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const report = useCallback(
    (key: string, h: number) => setMeasured((m) => (m[key] === h ? m : { ...m, [key]: h })),
    [],
  );
  const cur = items[items.length - 1] ?? { key: "idle", label: "", phase: "running" as Phase, ms: 0 };

  return (
    <div>
      <div
        aria-hidden
        className={`flex items-center gap-3 rounded-[28px] border bg-(--s-card) px-4 py-3 text-(--s-ink) ${SHADOW} ${border}`}
      >
        <StatusIcon phase={cur.phase} reduced={reduced} />
        <div className="min-w-0 flex-1">
          <div className="relative h-5 overflow-hidden">
            <AnimatePresence initial={false}>
              <motion.div
                key={cur.key}
                className="absolute inset-0 truncate text-[15px] font-medium leading-5"
                initial={reduced ? { opacity: 0 } : { y: "110%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { y: "-110%", opacity: 0 }}
                transition={move}
              >
                {cur.label}
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="mt-2 flex gap-1">
            {Array.from({ length: total }, (_, i) => {
              const fill = run.finished || i < run.idx ? 1 : i === run.idx ? run.progress : 0;
              return (
                <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-current/10">
                  <span
                    className={
                      "block h-full origin-left rounded-full bg-current " +
                      (reduced ? "" : "transition-transform duration-100 ease-linear")
                    }
                    style={{ transform: `scaleX(${reduced ? (fill > 0 ? 1 : 0) : fill})`, opacity: reduced && fill < 1 ? 0.5 : 1 }}
                  />
                </span>
              );
            })}
          </div>
        </div>
        <Time ms={cur.ms} phase={cur.phase} />
      </div>

      <motion.div
        inert={!open}
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={{ default: size, opacity: { duration: 0.2 } }}
        className="overflow-hidden"
      >
        <ol
          id={listId}
          aria-label="Steps"
          className={`m-0 mt-2 flex list-none flex-col gap-0.5 rounded-[24px] border bg-(--s-card) p-2 text-(--s-ink) ${SHADOW} ${border}`}
        >
          {items.map((item) => {
            const interactive = open && !!item.more;
            const isExp = open && expanded === item.key;
            const extra = isExp ? measured[item.key] ?? 0 : 0;
            return (
              <motion.li
                key={item.key}
                className="overflow-hidden rounded-[16px]"
                initial={{ opacity: 0, y: reduced ? 0 : 6 }}
                animate={{ opacity: 1, y: 0, height: 36 + extra }}
                transition={{ default: move, height: size }}
                onPointerEnter={(e) => {
                  if (interactive && e.pointerType === "mouse") onExpand(item.key);
                }}
              >
                <RowShell interactive={interactive} isExp={isExp} open={open} itemKey={item.key} onExpand={onExpand} onClose={onClose} className="flex items-center gap-3 px-2" style={{ height: 36 }}>
                  <StatusIcon phase={item.phase} reduced={reduced} />
                  <Label className="text-sm">{item.label}</Label>
                  <Time ms={item.ms} phase={item.phase} />
                </RowShell>
                {item.more && (
                  <motion.span
                    className="block overflow-hidden"
                    inert={!isExp}
                    initial={false}
                    animate={{ height: extra, opacity: isExp ? 1 : 0 }}
                    transition={{ default: size, opacity: { duration: reduced ? 0.15 : 0.2 } }}
                  >
                    <MoreBody more={item.more} detail={item.detail} indent="pl-10" onHeight={(hh) => report(item.key, hh)} />
                  </motion.span>
                )}
              </motion.li>
            );
          })}
        </ol>
      </motion.div>
    </div>
  );
}

/* ───────────────────────── main component ───────────────────────── */

export default function AiRunningStatus({
  steps = DEFAULT_STEPS,
  variant = "stack",
  fill,
  stroke = false,
  speed = 100,
  visible: visibleProp = 2,
  title = "Thinking it through",
  doneLabel = "All done, here you go",
  doneDetail,
  showDetail = false,
  float = false,
  bounce: bouncePct = 30,
  showStyles,
  showReplay,
  loop,
  compact = false,
  replayKey,
  onDone,
  className = "",
}: AiRunningStatusProps) {
  const bounce = bouncePct / 100;
  const [style, setStyle] = useState<StatusVariant>(variant);
  useEffect(() => setStyle(variant), [variant]);
  const switcher = showStyles ?? !compact;
  const [nonce, setNonce] = useState(0);
  const signature = steps
    .map((s) => (typeof s === "string" ? s : `${s.label}\u0001${s.detail ?? ""}\u0001${s.ms ?? ""}\u0001${JSON.stringify(s.more ?? "")}`))
    .join("\u0000");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo<StatusStep[]>(() => steps.map((s) => (typeof s === "string" ? { label: s } : s)), [signature]);

  const run = useRun(list, speed / 100, `${replayKey ?? ""}:${nonce}`, onDone);
  const n = list.length;
  const visible = Math.min(5, Math.max(1, Math.round(visibleProp)));

  const items = useMemo<Item[]>(() => {
    const shown = run.finished ? n : Math.min(n, run.idx + 1);
    const out: Item[] = [];
    for (let i = 0; i < shown; i++) {
      const done = i < run.idx;
      out.push({
        key: `s${i}`,
        label: list[i]?.label ?? "",
        detail: showDetail ? list[i]?.detail : undefined,
        more: list[i]?.more,
        phase: done ? "done" : "running",
        ms: done ? run.doneMs[i] ?? 0 : run.runMs,
      });
    }
    if (run.finished) out.push({ key: "done", label: doneLabel, detail: showDetail ? doneDetail : undefined, phase: "final", ms: run.totalMs });
    return out;
  }, [list, n, run, doneLabel, doneDetail, showDetail]);

  /* open / close: hover, keyboard focus, tap */
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  useEffect(() => {
    if (!open) setExpanded(null);
  }, [open]);
  const rootRef = useRef<HTMLDivElement>(null);
  const lastPointer = useRef<string | null>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const looping = loop ?? compact;
  useEffect(() => {
    if (!looping || !run.finished || open) return;
    const id = setTimeout(() => setNonce((c) => c + 1), 2600);
    return () => clearTimeout(id);
  }, [looping, run.finished, open]);

  const border = stroke ? "border-(--s-line)" : "border-transparent";
  const summary = run.finished ? `All done in ${fmt(run.totalMs)}` : `${title} · step ${run.idx + 1} of ${n}`;
  const announce = run.finished
    ? `${doneLabel}${doneDetail ? `. ${doneDetail}` : ""}. Finished in ${Math.max(1, Math.round(run.totalMs / 1000))} seconds.`
    : `Step ${run.idx + 1} of ${n}: ${list[run.idx]?.label ?? ""}${list[run.idx]?.detail ? `, ${list[run.idx]?.detail}` : ""}`;
  const cardsInteractive = open;
  const radius = style === "ticker" ? "rounded-[28px]" : "rounded-[24px]";

  return (
    <div
      ref={rootRef}
      data-theme={fill}
      data-variant={style}
      data-open={open}
      style={{ ...tokens(fill), ...(fill ? { colorScheme: fill } : null) }}
      className={`w-full min-w-0 text-(--s-ink) ${switcher ? "flex flex-col self-stretch" : ""} ${float ? "min-h-[196px]" : ""} ${className}`}
    >
      <div className={`mx-auto w-full max-w-[400px] ${switcher ? "pt-12" : ""}`}>
      <div className="mb-2.5 flex h-8 items-center justify-between gap-2 px-1">
        <p className="m-0 flex items-center gap-2 text-[15px] font-medium tabular-nums text-current/55" aria-hidden>
          <Sparkles size={16} strokeWidth={2} />
          {summary}
        </p>
        {(showReplay ?? !compact) && (
          <button
            type="button"
            aria-label="Replay"
            onClick={() => setNonce((c) => c + 1)}
            className="grid size-8 cursor-pointer place-items-center rounded-full bg-transparent text-current/60 outline-offset-2 outline-(--s-ink) transition-colors hover:bg-(--s-soft) hover:text-(--s-ink) focus-visible:outline-2"
          >
            <RotateCcw size={16} aria-hidden />
          </button>
        )}
      </div>
      <div role="status" aria-live="polite" className="sr-only">
        {announce}
      </div>

      <div
        className={`relative ${radius}`}
        onPointerEnter={(e) => e.pointerType !== "touch" && setOpen(true)}
        onPointerLeave={(e) => e.pointerType !== "touch" && setOpen(false)}
        onFocus={(e) => {
          if (e.target.matches(":focus-visible")) setOpen(true);
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={open ? "Collapse steps" : "Expand steps"}
          tabIndex={cardsInteractive ? -1 : 0}
          className={`absolute inset-0 z-10 cursor-pointer rounded-[inherit] bg-transparent outline-offset-4 outline-(--s-ink) focus-visible:outline-2 ${cardsInteractive ? "pointer-events-none" : ""}`}
          onPointerDown={(e) => { lastPointer.current = e.pointerType; }}
          onClick={() => {
            const t = lastPointer.current;
            lastPointer.current = null;
            if (t === "mouse" || t === "pen") return; // hover already handles it
            setOpen((o) => !o);
          }}
        />

        {style === "stack" || style === "deck" ? (
          <Pile items={items} open={open} visible={visible} mode={style} border={border} listId={listId} bounce={bounce} expanded={expanded} onExpand={setExpanded} onClose={() => setOpen(false)} />
        ) : style === "timeline" ? (
          <Timeline items={items} open={open} visible={visible} border={border} listId={listId} bounce={bounce} expanded={expanded} onExpand={setExpanded} onClose={() => setOpen(false)} />
        ) : (
          <Ticker items={items} run={run} total={n} open={open} border={border} listId={listId} bounce={bounce} expanded={expanded} onExpand={setExpanded} onClose={() => setOpen(false)} />
        )}

      </div>
      </div>
      {switcher && (
        <div className="mt-auto pt-14">
        <div
          role="group"
          aria-label="Style"
          className="mx-auto flex w-fit gap-0.5 rounded-full bg-(--s-soft) p-0.5"
        >
          {STYLES.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={style === v.id}
              onClick={() => setStyle(v.id)}
              className={
                "h-8 cursor-pointer rounded-full px-3.5 text-[13px] font-medium outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 " +
                (style === v.id ? "bg-(--s-card) text-(--s-ink)" : "text-current/55 hover:text-(--s-ink)")
              }
            >
              {v.label}
            </button>
          ))}
        </div>
        </div>
      )}
    </div>
  );
}
