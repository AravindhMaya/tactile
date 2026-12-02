"use client";

import {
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

export interface StatusStep {
  label: string;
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
  /** Word before the step count in the line above. */
  verb?: string;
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
  { label: "Reading your request", ms: 1000 },
  { label: "Searching files", ms: 1500 },
  { label: "Comparing the config against the latest changelog and migration notes", ms: 1300 },
  { label: "Planning the changes", ms: 1200 },
  { label: "Writing code", ms: 1800 },
  { label: "Running tests", ms: 1500 },
];

type Phase = "running" | "done" | "final";
interface Item {
  key: string;
  label: string;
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
            initial={{ opacity: 0, rotate: 0 }}
            animate={reduced ? { opacity: [0.4, 1, 0.4] } : { opacity: 1, rotate: 360 }}
            exit={{ opacity: 0 }}
            transition={
              reduced
                ? { opacity: { duration: 1.6, repeat: Infinity, ease: "easeInOut" } }
                : { opacity: { duration: 0.15 }, rotate: { duration: 0.9, ease: "linear", repeat: Infinity } }
            }
          >
            <LoaderCircle size={big ? 20 : 18} strokeWidth={2.25} />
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

interface PileProps {
  items: Item[];
  open: boolean;
  visible: number;
  mode: "stack" | "deck";
  border: string;
  listId: string;
  bounce: number;
}

function Pile({ items, open, visible, mode, border, listId, bounce }: PileProps) {
  const { reduced, move, size } = useMotionKit(bounce);
  const n = items.length;
  const rows = Math.min(visible, n);
  const peeks = rows - 1;
  // Stack: the newest `visible` cards stay readable; up to two older ones peek out above them.
  const full = rows;
  const edges = mode === "stack" ? Math.min(2, n - full) : 0;
  const stackTop = edges * PEEK;
  const height = open
    ? n * H + (n - 1) * GAP
    : mode === "stack" ? stackTop + full * H + (full - 1) * GAP : H + peeks * FAN + 6;

  const pose = (i: number) => {
    const d = n - 1 - i;
    if (open) return { x: 0, y: i * (H + GAP), scale: 1, rotate: 0, opacity: 1 };
    if (mode === "stack") {
      if (d < full) return { x: 0, y: stackTop + (full - 1 - d) * (H + GAP), scale: 1, rotate: 0, opacity: 1 };
      const k = d - full + 1;
      return k <= edges
        ? { x: 0, y: stackTop - k * PEEK, scale: 1 - k * 0.05, rotate: 0, opacity: 1 - (k - 1) * 0.35 }
        : { x: 0, y: 0, scale: 1 - (edges + 1) * 0.05, rotate: 0, opacity: 0 };
    }
    const top = peeks * FAN + 6;
    return d >= rows
      ? { x: -rows * 5, y: top - rows * FAN, scale: 0.92, rotate: -rows * 3, opacity: 0 }
      : { x: -d * 5, y: top - d * FAN, scale: 1 - d * 0.02, rotate: -d * 3, opacity: Math.max(0.35, 1 - d * 0.16) };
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
          return (
            <motion.li
              key={item.key}
              className={`absolute inset-x-0 top-0 rounded-[24px] border transition-[background-color,box-shadow] duration-300 ${border} ${surface} ${readable ? SHADOW : ""}`}
              style={{
                height: H,
                zIndex: i,
                transformOrigin: mode === "deck" ? "50% 100%" : "50% 0%",
              }}
              initial={enter}
              animate={p}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={move}
            >
              <motion.div
                className="flex h-full items-center gap-4 px-4"
                animate={{ opacity: readable ? 1 : 0 }}
                transition={{ duration: reduced ? 0.15 : 0.22 }}
              >
                <StatusIcon phase={item.phase} reduced={reduced} big />
                <Label className={`text-[17px] ${item.phase === "done" ? "text-current/60" : ""}`}>{item.label}</Label>
                <Time ms={item.ms} phase={item.phase} className="text-sm" />
              </motion.div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </motion.ol>
  );
}

/* ───────────────────────── Timeline ───────────────────────── */

const ROW = 34;

function Timeline({ items, open, visible, border, listId, bounce }: Omit<PileProps, "mode">) {
  const { reduced, move, size } = useMotionKit(bounce);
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
            const h = full ? ROW : peek ? 10 : 0;
            const dot = open ? 20 : d < visible ? 8 : 5;
            const running = item.phase === "running";
            const final = item.phase === "final";
            return (
              <motion.li
                key={item.key}
                className="relative flex items-center gap-3 overflow-hidden"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: h, opacity: h === 0 ? 0 : 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ default: size, opacity: { duration: 0.2 } }}
              >
                {/* line segment through this row's dot */}
                <span
                  aria-hidden
                  className="absolute left-[9.5px] w-px bg-(--s-line)"
                  style={{ top: i === firstShown ? "50%" : 0, bottom: i === n - 1 ? "50%" : 0 }}
                />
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
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
    </div>
  );
}

/* ───────────────────────── Ticker ───────────────────────── */

interface TickerProps {
  items: Item[];
  run: Run;
  total: number;
  open: boolean;
  border: string;
  listId: string;
  bounce: number;
}

function Ticker({ items, run, total, open, border, listId, bounce }: TickerProps) {
  const { reduced, move, size } = useMotionKit(bounce);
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
          {items.map((item) => (
            <motion.li
              key={item.key}
              className="flex h-9 items-center gap-3 px-2"
              initial={{ opacity: 0, y: reduced ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={move}
            >
              <StatusIcon phase={item.phase} reduced={reduced} />
              <Label className="text-sm">{item.label}</Label>
              <Time ms={item.ms} phase={item.phase} />
            </motion.li>
          ))}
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
  verb = "Thinking",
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
  const signature = steps.map((s) => (typeof s === "string" ? s : `${s.label}\u0001${s.ms ?? ""}`)).join("\u0000");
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
        phase: done ? "done" : "running",
        ms: done ? run.doneMs[i] ?? 0 : run.runMs,
      });
    }
    if (run.finished) out.push({ key: "done", label: "Done", phase: "final", ms: run.totalMs });
    return out;
  }, [list, n, run]);

  /* open / close: hover, keyboard focus, tap */
  const [open, setOpen] = useState(false);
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
  const summary = run.finished ? `Finished in ${fmt(run.totalMs)}` : `${verb} · step ${run.idx + 1} of ${n}`;
  const announce = run.finished
    ? `Done. Finished in ${Math.max(1, Math.round(run.totalMs / 1000))} seconds.`
    : `Step ${run.idx + 1} of ${n}: ${list[run.idx]?.label ?? ""}`;
  const radius = style === "ticker" ? "rounded-[28px]" : "rounded-[24px]";

  return (
    <div
      ref={rootRef}
      data-theme={fill}
      data-variant={style}
      data-open={open}
      style={{ ...tokens(fill), ...(fill ? { colorScheme: fill } : null) }}
      className={`w-full min-w-0 text-(--s-ink) ${switcher ? "flex flex-col self-stretch" : ""} ${className}`}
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
      >
        {style === "stack" || style === "deck" ? (
          <Pile items={items} open={open} visible={visible} mode={style} border={border} listId={listId} bounce={bounce} />
        ) : style === "timeline" ? (
          <Timeline items={items} open={open} visible={visible} border={border} listId={listId} bounce={bounce} />
        ) : (
          <Ticker items={items} run={run} total={n} open={open} border={border} listId={listId} bounce={bounce} />
        )}

        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={open ? "Collapse steps" : "Expand steps"}
          className="absolute inset-0 z-10 cursor-pointer rounded-[inherit] bg-transparent outline-offset-4 outline-(--s-ink) focus-visible:outline-2"
          onPointerDown={(e) => { lastPointer.current = e.pointerType; }}
          onClick={() => {
            const t = lastPointer.current;
            lastPointer.current = null;
            if (t === "mouse" || t === "pen") return; // hover already handles it
            setOpen((o) => !o);
          }}
          onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setOpen(true); }}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
        />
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
