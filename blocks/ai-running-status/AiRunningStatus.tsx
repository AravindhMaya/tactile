"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { type StatusVariant, type StatusStep, type AiRunningStatusProps, STYLES, DEFAULT_STEPS, type Item } from "./types";
import { useRun, fmt } from "./useRun";
import { Pile } from "./Pile";
import { Timeline } from "./Timeline";
import { Ticker } from "./Ticker";
export { type StatusVariant, type StepMore, type StatusStep, type AiRunningStatusProps } from "./types";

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
      className={`w-full min-w-0 [overflow-wrap:anywhere] text-(--s-ink) ${switcher ? "flex flex-col self-stretch" : ""} ${float ? "min-h-[196px]" : ""} ${className}`}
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
