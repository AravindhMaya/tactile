"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, type AnimationPlaybackControls } from "motion/react";
import { ArrowUp, History, RotateCcw, Undo2 } from "lucide-react";
import { type RewindMode, type RewindRuler, type RewindProps, DEMO_MESSAGES, COMPACT_MESSAGES } from "./data";
import { tokens, SHADOW, type Msg, type Path, PAD, EASE, VIEWS, RULERS, start, snippet, cannedReply, Segmented, IconButton } from "./parts";
export { type RewindMode, type RewindCheckpoint, type RewindMessage, type RewindRuler, type RewindProps, DEMO_MESSAGES } from "./data";

/* ───────────────────────── component ───────────────────────── */

export default function Rewind({
  messages: messagesProp,
  mode = "both",
  fill,
  ruler = "scrub",
  magnet = true,
  glide = 60,
  composer: composerProp,
  showViews: showViewsProp,
  tooltips = true,
  defaultOpen,
  autoplay: autoplayProp,
  showHint = false,
  screen = false,
  compact = false,
  suggestion = "Actually, let's try Japan instead.",
  reply,
  onRewind,
  onJump,
  className = "",
}: RewindProps) {
  const messages = messagesProp ?? (compact ? COMPACT_MESSAGES : DEMO_MESSAGES);
  const reduced = !!useReducedMotion();
  const composer = composerProp ?? !compact;
  const showViews = showViewsProp ?? (!compact && !screen);
  const autoplay = autoplayProp ?? compact;
  const signature = messages.map((m) => `${m.role}\u0001${m.text}\u0001${m.checkpoint?.label ?? ""}`).join("\u0000");

  const [path, setPath] = useState<Path>(() => start(messages));
  const [history, setHistory] = useState<Path[]>([]);
  const [drag, setDrag] = useState<number | null>(null); // message under the handle while dragging
  const [hover, setHover] = useState<number | null>(null);
  const [view, setView] = useState<RewindMode>(mode);
  const [style, setStyle] = useState<RewindRuler>(ruler);
  const [open, setOpen] = useState(defaultOpen ?? !composer);
  const [text, setText] = useState("");
  const [found, setFound] = useState(false); // the history button has been used

  const [seen, setSeen] = useState(signature);
  if (seen !== signature) {
    setSeen(signature);
    setPath(start(messages));
    setHistory([]);
  }
  useEffect(() => setView(mode), [mode]);
  useEffect(() => setStyle(ruler), [ruler]);

  const { all, pos } = path;
  const len = all.length;
  const trim = style === "trim";
  // How many messages the ruler covers. Trimmed, it fits only what you kept; it holds still while you drag.
  const span = trim ? pos : len;
  const at = Math.min(span, drag ?? pos);
  const keys = all.flatMap((m, i) => (m.checkpoint ? [i + 1] : []));
  // Without key moments there is nothing to filter, so show every message.
  const shown: RewindMode = keys.length ? view : "messages";

  /** Where message n sits on the ruler, 0–1. Key moments are spread evenly in their own view. */
  const frac = (n: number) => {
    if (n >= span) return 1;
    if (shown !== "checkpoints") return (n - 1) / (span - 1);
    const stops = [...keys.filter((k) => k < span), span];
    if (stops.length < 2) return 1;
    const i = stops.findIndex((k) => k >= n);
    if (i <= 0) return 0;
    const [a, b] = [stops[i - 1]!, stops[i]!];
    return (i - 1 + (n - a) / (b - a)) / (stops.length - 1);
  };
  const left = (f: number) => `calc(${PAD}px + ${f} * (100% - ${PAD * 2}px))`;

  const barRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const tickRefs = useRef<(HTMLElement | null)[]>([]);
  const dragRef = useRef<number | null>(null);
  const touched = useRef(false);
  const timers = useRef<number[]>([]);
  const nextId = useRef(10000);

  /* ── ruler motion: a spring handle, and ticks that rise around it ── */
  const x = useMotionValue(frac(at));
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const paint = (v: number) => {
    if (handleRef.current) handleRef.current.style.left = left(v);
    // The trim frame ends where the handle ends.
    if (frameRef.current) frameRef.current.style.width = `calc(${PAD + 13}px + ${v} * (100% - ${PAD * 2}px))`;
    for (let n = 1; n <= len; n++) {
      const tick = tickRefs.current[n];
      if (!tick) continue;
      const near = Math.max(0, 1 - Math.abs(frac(n) - v) / 0.1);
      tick.style.transform = `scaleY(${1 + (reduced ? 0 : near * near * 0.9)})`;
    }
  };
  useMotionValueEvent(x, "change", paint);
  const target = frac(at);
  useLayoutEffect(() => {
    controls.current?.stop();
    if (reduced || glide <= 0) x.set(target);
    else {
      const stiffness = 700 - Math.min(100, glide) * 5;
      controls.current = animate(x, target, { type: "spring", stiffness, damping: 2 * Math.sqrt(stiffness), restDelta: 0.0005 });
    }
    paint(x.get());
  }, [target, len, span, style, shown, open, reduced, glide]); // eslint-disable-line react-hooks/exhaustive-deps

  /* keep the current message in view, following the fold as it happens */
  useEffect(() => {
    const thread = threadRef.current;
    if (!thread) return;
    let frame = 0;
    const until = performance.now() + (reduced ? 0 : 700);
    const follow = () => {
      const el = thread.querySelector<HTMLElement>(`[data-i="${at}"]`);
      if (el) {
        const to = Math.max(0, el.offsetTop + el.offsetHeight - thread.clientHeight + 12);
        // Ease there, and always finish exactly, even if the browser skipped frames.
        const done = reduced || performance.now() >= until;
        thread.scrollTop = done ? to : thread.scrollTop + (to - thread.scrollTop) * 0.22;
      }
      if (performance.now() < until) frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [at, len, drag, open, reduced]);

  // Open on the latest message, without waiting for an animation frame.
  useLayoutEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [signature]);

  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), []);

  /* ── moving through the conversation ── */
  const moveTo = (n: number) => {
    if (n === pos) return;
    setHistory((h) => [...h, path]);
    setPath({ all, pos: n });
    if (n < pos) onRewind?.(n, len - n);
  };
  const restore = (to: Path) => {
    setPath(to);
    onJump?.(to.pos);
  };
  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory(history.slice(0, -1));
    restore(last);
  };
  const reset = () => {
    setHistory([]);
    restore(start(messages));
  };
  const changed = history.length > 0 || pos < len;

  const send = (raw: string) => {
    const t = raw.trim();
    if (!t) return;
    // Sending from an earlier message drops the later ones. Undo brings them back.
    const kept: Msg[] = [...all.slice(0, pos), { id: ++nextId.current, role: "user", text: t }];
    setHistory((h) => [...h, path]);
    setPath({ all: kept, pos: kept.length });
    timers.current.push(
      window.setTimeout(
        () => {
          const answer = reply ? reply(t, kept) : cannedReply(t, kept.length - 1);
          const msg: Msg = { id: ++nextId.current, role: "assistant", text: answer };
          // Ignore the reply if you have moved away in the meantime.
          setPath((p) => (p.all === kept ? { all: [...kept, msg], pos: kept.length + 1 } : p));
        },
        reduced ? 0 : 650,
      ),
    );
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(text);
    setText("");
  };

  /* ── pointer and keyboard ── */
  const nearest = (clientX: number) => {
    const r = barRef.current!.getBoundingClientRect();
    const f = (clientX - r.left - PAD) / (r.width - PAD * 2);
    let best = span;
    for (let n = 1; n <= span; n++) {
      if (shown === "checkpoints" && !keys.includes(n) && n !== span) continue;
      if (Math.abs(frac(n) - f) < Math.abs(frac(best) - f)) best = n;
    }
    if (shown === "both" && magnet) return keys.find((k) => k <= span && Math.abs(frac(k) - f) < 0.022) ?? best;
    return best;
  };
  const dragTo = (n: number | null) => {
    dragRef.current = n;
    setDrag(n);
  };
  const onDown = (e: ReactPointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setHover(null);
    dragTo(nearest(e.clientX));
  };
  const onMove = (e: ReactPointerEvent) => {
    if (dragRef.current != null) dragTo(nearest(e.clientX));
    else setHover(nearest(e.clientX));
  };
  const onUp = () => {
    if (dragRef.current == null) return;
    moveTo(dragRef.current);
    dragTo(null);
  };
  const onKey = (e: ReactKeyboardEvent) => {
    const step = e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : 0;
    let n = pos;
    if (e.key === "Home") n = shown === "checkpoints" ? keys[0]! : 1;
    else if (e.key === "End") n = span;
    else if (step) {
      n = pos + step;
      while (shown === "checkpoints" && n > 0 && n < span && !keys.includes(n)) n += step;
    } else return;
    e.preventDefault();
    setHover(null);
    if (n >= 1 && n <= span) moveTo(n);
  };

  /* ── demo loop: rewind, let the later messages fold away, undo ── */
  const demo = useRef({ dragTo, moveTo, undo, pos, len, keys });
  demo.current = { dragTo, moveTo, undo, pos, len, keys };
  useEffect(() => {
    if (!autoplay || reduced) return;
    let timer = 0;
    let anim: AnimationPlaybackControls | null = null;
    const after = (fn: () => void, ms: number) => {
      timer = window.setTimeout(() => !touched.current && fn(), ms);
    };
    const cycle = () => {
      const { len, keys } = demo.current;
      const to = keys[1] ?? Math.ceil(len / 3);
      anim = animate(len, to, {
        duration: 1.5,
        ease: [0.4, 0, 0.2, 1],
        onUpdate: (v) => !touched.current && demo.current.dragTo(Math.round(v)),
        onComplete: () =>
          after(() => {
            demo.current.dragTo(null);
            demo.current.moveTo(to);
            after(() => {
              demo.current.undo();
              after(cycle, 2400);
            }, 2600);
          }, 300),
      });
    };
    after(cycle, 1600);
    return () => {
      clearTimeout(timer);
      anim?.stop();
    };
  }, [autoplay, reduced, signature]);
  const touch = () => {
    if (touched.current) return;
    touched.current = true;
    if (autoplay) dragTo(null);
  };

  /* ── what the top row says ── */
  const focus = Math.min(span, drag ?? hover ?? pos);
  const message = all[focus - 1];
  const moment = shown !== "messages" ? message?.checkpoint : undefined;
  const label = !message ? "" : moment ? [message.time, moment.label].filter(Boolean).join(" · ") : snippet(message);
  const count = `${at}/${span}`;
  const t = (duration: number, delay = 0) => (reduced ? { duration: 0 } : { duration, delay, ease: EASE });

  return (
    <div
      data-theme={fill}
      style={{ ...tokens(fill), ...(fill ? { colorScheme: fill } : null) } as CSSProperties}
      className={`w-full min-w-0 text-(--s-ink) ${screen ? "flex h-full min-h-0 flex-col" : ""} ${className}`}
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
    >
      <div className={`w-full overflow-hidden bg-(--s-card) ${screen ? "flex min-h-0 flex-1 flex-col" : "rounded-[28px] border border-(--s-line)"}`}>
        {/* the chat */}
        <div ref={threadRef} role="log" aria-label="Conversation" className={`relative overflow-y-auto px-4 py-3 text-[13px] leading-[1.55] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${screen ? "min-h-0 flex-1 [mask-image:linear-gradient(to_bottom,transparent,#000_32px)]" : compact ? "h-[112px] [mask-image:linear-gradient(to_bottom,transparent,#000_40%)]" : "h-[300px]"}`}>
          <AnimatePresence initial={false}>
            {all.map((m, i) => {
              const n = i + 1;
              const gone = n > pos && drag == null; // set aside: folded away
              const fading = drag != null && n > drag; // about to be set aside
              const wave = Math.min(0.24, Math.max(0, len - n) * 0.018);
              return (
                <motion.div
                  key={m.id}
                  data-i={n}
                  aria-hidden={gone}
                  initial={{ height: 0, opacity: 0, y: 8 }}
                  animate={{ height: gone ? 0 : "auto", opacity: gone ? 0 : fading ? 0.2 : 1, x: gone ? 14 : fading ? 6 : 0, y: 0, filter: gone || fading ? "blur(2px)" : "blur(0px)" }}
                  exit={{ height: 0, opacity: 0, x: 14, filter: "blur(2px)" }}
                  transition={{ default: t(0.32, gone ? wave : 0), height: t(0.36, gone ? wave + 0.08 : 0) }}
                  className="overflow-hidden"
                >
                  <div className={`flex py-[5px] ${m.role === "user" ? "justify-end" : ""}`}>
                    <div className={m.role === "user" ? "max-w-[80%] rounded-2xl bg-(--s-soft) px-3 py-1.5" : "max-w-[92%]"}>{m.text}</div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        <div className="@container border-t border-(--s-line) px-3.5 pt-2.5 pb-3.5">
          {/* the ruler */}
          <motion.div initial={false} animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0, y: open ? 0 : 10 }} transition={t(0.38)} inert={!open} className={open ? "" : "overflow-hidden"}>
            <div className="grid grid-cols-[72px_minmax(0,1fr)_72px] items-center gap-2 @max-[340px]:grid-cols-[1fr_auto] @max-[340px]:gap-y-1">
              <span className="pl-1 text-xs text-(--s-muted) tabular-nums">{count}</span>
              <motion.span key={label} aria-hidden initial={reduced ? false : { opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={t(0.18)} className="truncate text-center text-xs text-(--s-muted) @max-[340px]:order-last @max-[340px]:col-span-2">
                {label}
              </motion.span>
              <div className="flex justify-end gap-2">
                <IconButton tip={tooltips && !compact} label="Undo" disabled={!history.length} onClick={undo}>
                  <Undo2 size={15} aria-hidden />
                </IconButton>
                <IconButton tip={tooltips && !compact} label="Reset" disabled={!changed} onClick={reset}>
                  <RotateCcw size={15} aria-hidden />
                </IconButton>
              </div>
            </div>
            <div
              ref={barRef}
              role="slider"
              tabIndex={0}
              aria-label="Rewind conversation"
              aria-valuemin={1}
              aria-valuemax={span}
              aria-valuenow={at}
              aria-valuetext={`Message ${at} of ${span}. ${label}`}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={() => dragTo(null)}
              onPointerLeave={() => setHover(null)}
              onKeyDown={onKey}
              className={`relative mt-2.5 h-12 touch-none rounded-full bg-(--s-soft)/60 outline-offset-2 outline-(--s-ink) select-none focus-visible:outline-2 ${drag != null ? "cursor-grabbing" : "cursor-grab"}`}
            >
              {trim && <div ref={frameRef} aria-hidden style={{ width: `calc(${PAD + 13}px + ${frac(at)} * (100% - ${PAD * 2}px))` }} className="pointer-events-none absolute inset-y-1.5 left-1.5 rounded-full border border-(--s-ink)/45" />}
              <AnimatePresence initial={false}>
                {all.map((m, i) => {
                  const n = i + 1;
                  const key = shown !== "messages" && !!m.checkpoint;
                  const visible = (shown !== "checkpoints" || key) && n <= span;
                  const lit = n === hover;
                  return (
                    <motion.span
                      key={m.id}
                      initial={{ opacity: 0, scaleY: 0 }}
                      animate={{ opacity: 1, scaleY: 1 }}
                      exit={{ opacity: 0, scaleY: 0 }}
                      transition={t(0.3, Math.min(0.2, i * 0.004))}
                      style={{ left: left(frac(n)) }}
                      className="pointer-events-none absolute top-0 h-full w-px -translate-x-1/2 transition-[left] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none"
                    >
                      <i
                        ref={(el) => {
                          tickRefs.current[n] = el;
                        }}
                        className={`absolute top-1/2 left-0 rounded-full transition-[width,height,margin,opacity,background-color] duration-200 ${
                          n > at
                            ? `-mt-[1.5px] -ml-px size-[3px] bg-(--s-muted) ${lit ? "opacity-100" : "opacity-50"}`
                            : lit
                              ? "-mt-2.5 h-5 w-px bg-(--s-ink)"
                              : key
                                ? "-mt-[7px] h-3.5 w-px bg-(--s-ink)"
                                : "-mt-[5px] h-2.5 w-px bg-(--s-ink) opacity-55"
                        } ${visible ? "" : "opacity-0!"}`}
                      />
                    </motion.span>
                  );
                })}
              </AnimatePresence>
              <div ref={handleRef} style={{ left: left(frac(at)) }} className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className={`grid h-8 w-[38px] place-items-center rounded-full bg-(--s-ink) text-xs font-semibold text-(--s-card) tabular-nums transition-[scale] duration-200 ${drag != null ? "scale-110" : ""} ${SHADOW}`}>{at}</div>
              </div>
            </div>
          </motion.div>
          <div role="status" aria-live="polite" className="sr-only">
            {pos < len ? `On message ${pos} of ${len}. ${len - pos} later messages set aside.` : ""}
          </div>

          <AnimatePresence initial={false}>
            {composer && suggestion && pos < len && drag == null && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={t(0.3)} className="overflow-hidden">
                <button type="button" onClick={() => send(suggestion)} className="mt-2.5 h-[30px] cursor-pointer rounded-full border border-(--s-line) px-3 text-xs outline-offset-[-2px] outline-(--s-ink) hover:bg-(--s-soft) focus-visible:outline-2">
                  {suggestion.replace(/\.$/, "")}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {composer && (
            <form onSubmit={onSubmit} className={`mt-2.5 rounded-3xl border border-(--s-line) bg-(--s-card) transition-colors focus-within:border-(--s-muted) pt-2 pr-2.5 pb-1.5 pl-4 ${SHADOW}`}>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                autoComplete="off"
                aria-label="Message"
                placeholder={pos < len ? `Continue from message ${pos}…` : "Message the agent…"}
                className="h-9 w-full border-0 bg-transparent text-sm text-(--s-ink) outline-none! placeholder:text-(--s-muted)"
              />
              <div className="mt-0.5 flex items-center justify-between">
                <button
                  type="button"
                  aria-pressed={open}
                  aria-label={open ? "Hide history" : "Show history"}
                  onClick={() => {
                    setOpen((o) => !o);
                    setFound(true);
                  }}
                  className={`relative grid size-9 cursor-pointer place-items-center rounded-full outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 ${open ? "bg-(--s-ink) text-(--s-card)" : "text-(--s-muted) hover:bg-(--s-soft) hover:text-(--s-ink)"}`}
                >
                  {showHint && !found && !open && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full border-2 border-(--s-ink) motion-safe:animate-ping" />}
                  <History size={18} aria-hidden />
                </button>
                <button type="submit" aria-label="Send" className="grid size-9 cursor-pointer place-items-center rounded-full bg-(--s-ink) text-(--s-card) outline-offset-2 outline-(--s-ink) focus-visible:outline-2">
                  <ArrowUp size={16} aria-hidden />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {showViews && (
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          <Segmented label="View" options={VIEWS} value={view} onChange={setView} />
          <Segmented label="Ruler" options={RULERS} value={style} onChange={setStyle} />
        </div>
      )}
    </div>
  );
}
