"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, type AnimationPlaybackControls } from "motion/react";
import { ArrowUp, History, RotateCcw, Undo2 } from "lucide-react";

/* ───────────────────────── types ───────────────────────── */

export type RewindMode = "messages" | "checkpoints" | "both";

/** A turning point in the chat. Hover it on the timeline to read the summary. */
export interface RewindCheckpoint {
  label: string;
  summary?: string;
  /** Optional: what sort of turning point this is. Not drawn differently. */
  kind?: "decision" | "change";
}

export interface RewindMessage {
  role: "user" | "assistant";
  text: string;
  /** Shown above the ruler with a key moment, e.g. "3:40". */
  time?: string;
  /** Your own short preview. Otherwise the first few words of `text` are used. */
  preview?: string;
  /** Mark this message as a checkpoint. You can set these by hand, by rule, or from a model. */
  checkpoint?: RewindCheckpoint;
}

/** Scrub keeps the whole chat on the ruler. Trim resizes the ruler to what you kept. */
export type RewindRuler = "scrub" | "trim";

export interface RewindProps {
  /** The conversation. Omit it to see a sample trip-planning chat. */
  messages?: ReadonlyArray<RewindMessage>;
  /** What the ruler shows: every message, only key moments, or both. */
  mode?: RewindMode;
  /** Colour scheme. Omit to inherit Tactile's `data-theme` from a parent. */
  fill?: "light" | "dark";
  /** How the ruler behaves when you let go. */
  ruler?: RewindRuler;
  /** Pull the handle gently onto nearby checkpoints. Checkpoints mode always snaps. */
  magnet?: boolean;
  /** How softly the handle follows your finger, 0–100. 0 is instant. */
  glide?: number;
  /** Show the reply box with the rewind button under it. Defaults to on, except in compact mode. */
  composer?: boolean;
  /** Show the view and ruler switches under the card. Off in compact mode. */
  showViews?: boolean;
  /** Name tooltips on Undo and Reset. Never shown in compact mode. */
  tooltips?: boolean;
  /** Start with the ruler open. Defaults to off; on where there is no reply box to switch it on from. */
  defaultOpen?: boolean;
  /** Demo loop: rewind, show the ghost branch, jump back. Stops on first touch. Defaults to on in compact mode. */
  autoplay?: boolean;
  /** Be the whole chat screen: fill the parent's height, with no card around it and no switches. */
  screen?: boolean;
  /** Shorter chat, for tiles and small panels. */
  compact?: boolean;
  /** A one-tap new direction offered right after a rewind. */
  suggestion?: string;
  /** Called for each new message you send. Return the assistant's reply, or leave a canned one. */
  reply?: (text: string, path: ReadonlyArray<RewindMessage>) => string;
  /** After a rewind lands: the message you are now on, and how many messages were set aside. */
  onRewind?: (to: number, ghosted: number) => void;
  /** After Undo or Reset: the message you landed on. */
  onJump?: (to: number) => void;
  className?: string;
}

/* ───────────────────────── sample chat ───────────────────────── */

const cp = (label: string, summary: string, kind: "decision" | "change" = "decision"): RewindCheckpoint => ({ label, summary, kind });

const PAIRS: [string, string][] = [
  ["Help me plan a 5-day trip in May.", "Happy to. Do you want food, culture or nature as the main theme?"],
  ["Food first, then culture.", "Great. Southern Europe has the best value in May. Want me to compare a few cities?"],
  ["Sure, compare Lisbon and Porto.", "Lisbon: pastel de nata, Alfama, easy day trips. Porto: wine cellars, river walks."],
  ["Lisbon sounds right. What is day one?", "Day 1: Alfama walk, lunch at a tasca, Fado dinner."],
  ["And day two?", "Day 2: Belém, the tram to Estrela, sunset at a miradouro."],
  ["Add a budget please.", "About $1,450 total with flights from the US."],
  ["Which neighborhood should I stay in?", "Baixa for transit, Príncipe Real for cafés and quiet."],
  ["Go with Príncipe Real.", "Good pick. Look for places near Jardim do Príncipe Real."],
  ["How do I get from the airport?", "Metro red line to Saldanha then green, or a 20-minute taxi for about €18."],
  ["What about day three?", "Day 3: day trip to Sintra, starting early to beat the tour buses."],
  ["Which palaces should I pick?", "Pena Palace and Quinta da Regaleira cover the best of it."],
  ["Day four ideas?", "Day 4: LX Factory, a food market and a sunset sail on the Tagus."],
  ["Any good food tours?", "A pastry and petiscos walking tour runs about €60 for 3 hours."],
  ["What about day five?", "Day 5: slow morning, last pastel de nata, then the airport."],
  ["What should I pack?", "Light layers, comfortable shoes for cobblestones and a small rain jacket."],
  ["What is a good Fado venue?", "Smaller casas in Alfama feel more authentic than big dinner shows."],
  ["Can I add a beach?", "Cascais or Carcavelos are a 40-minute train ride away."],
  ["Swap day four for the beach.", "Done. Day 4 becomes Cascais with a seafood lunch."],
  ["Is the budget still right?", "Add about €40 for Cascais. The total is near $1,500."],
  ["Can you summarize the plan?", "Five days: Alfama, Belém, Sintra, Cascais, and a slow last morning."],
];

/** Checkpoints of the sample chat, by message number. */
const DEMO_CP: Record<number, RewindCheckpoint> = {
  4: cp("Theme: food + culture", "You chose food first, then culture as the trip theme."),
  7: cp("Lisbon chosen", "Compared Lisbon and Porto, then went with Lisbon.", "change"),
  12: cp("First budget", "Day one and two planned; budget set near $1,450."),
  16: cp("Stay: Príncipe Real", "Picked Príncipe Real as the neighborhood to stay in."),
  20: cp("Day trip: Sintra", "Day three became a Sintra day trip with two palaces."),
  24: cp("Day 4 planned", "LX Factory, a food market and a sunset sail."),
  36: cp("Beach swap", "Replaced day four with a Cascais beach day.", "change"),
  38: cp("Budget updated", "Total now near $1,500 with the beach day."),
  40: cp("Plan summarized", "Five days: Alfama, Belém, Sintra, Cascais, a slow last morning."),
};

const clock = (i: number) => `${3 + Math.floor((10 + i * 1.6) / 60)}:${String(Math.floor(10 + i * 1.6) % 60).padStart(2, "0")}`;

/** The sample chat: a trip plan with nine checkpoints. Export it to start from. */
export const DEMO_MESSAGES: RewindMessage[] = PAIRS.flatMap(([u, a]) => [
  { role: "user" as const, text: u },
  { role: "assistant" as const, text: a },
]).map((m, i) => (({ ...m, time: clock(i), ...(DEMO_CP[i + 1] ? { checkpoint: DEMO_CP[i + 1] } : null) })));

const COMPACT_MESSAGES = DEMO_MESSAGES.slice(0, 16);

/* ───────────────────────── theme ───────────────────────── */

const PALETTE = {
  light: { page: "#ffffff", ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1", muted: "#8a8b8f" },
  dark: { page: "#0f1011", ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f", muted: "#808287" },
} as const;

function tokens(fill?: "light" | "dark"): CSSProperties {
  const out: Record<string, string> = {};
  (Object.keys(PALETTE.light) as Array<keyof typeof PALETTE.light>).forEach((k) => {
    out[`--s-${k}`] = fill ? PALETTE[fill][k] : `var(--tactile-${k}, ${PALETTE.light[k]})`;
  });
  return out as CSSProperties;
}

/** Soft lift for floating cards. light-dark() follows the colour-scheme of the nearest data-theme. */
const SHADOW = "shadow-[0_10px_24px_-10px_light-dark(rgba(0,0,0,0.16),rgba(0,0,0,0.65)),0_1px_2px_light-dark(rgba(0,0,0,0.06),rgba(0,0,0,0.3))]";

/* ───────────────────────── helpers ───────────────────────── */

interface Msg extends RewindMessage {
  id: number;
}
/** The conversation, and the message you are on. Later ones are set aside until you send something new. */
interface Path {
  all: Msg[];
  pos: number;
}

const PAD = 26;
const EASE = [0.2, 0.8, 0.2, 1] as const;
const VIEWS: { id: RewindMode; label: string }[] = [
  { id: "messages", label: "All prompts" },
  { id: "checkpoints", label: "Key moments" },
  { id: "both", label: "Both" },
];

const RULERS: { id: RewindRuler; label: string }[] = [
  { id: "scrub", label: "Scrub" },
  { id: "trim", label: "Trim" },
];

const start = (list: ReadonlyArray<RewindMessage>): Path => ({ all: list.map((m, i) => ({ ...m, id: i + 1 })), pos: list.length });

/** Three to seven words of a message, without code, markdown or polite openers. */
function snippet(m: RewindMessage) {
  const who = m.role === "user" ? "You" : "AI";
  if (m.preview) return `${who}: ${m.preview}`;
  const plain = m.text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[*_`#>]/g, "")
    .replace(/^\s*(can you|could you|would you|please)\s+/i, "")
    .trim();
  const words = plain.split(/\s+/);
  const cut = words.slice(0, 7).join(" ");
  const out = cut.charAt(0).toUpperCase() + cut.slice(1);
  return `${who}: ${words.length > 7 ? `${out.replace(/[,.;:?!]$/, "")}…` : out}`;
}

function cannedReply(text: string, n: number) {
  return /japan|kyoto|osaka/i.test(text)
    ? "Japan works too. For food first, I would split it: 3 nights in Osaka, then 2 in Kyoto."
    : `Got it. Continuing from message ${n}.`;
}

function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex w-fit gap-0.5 rounded-full bg-(--s-soft) p-0.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`h-8 cursor-pointer rounded-full px-3.5 text-[13px] font-medium outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 ${value === o.id ? "bg-(--s-card) text-(--s-ink)" : "text-current/55 hover:text-(--s-ink)"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function IconButton({ label, tip, disabled, onClick, children }: { label: string; tip: boolean; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled}
      onClick={() => !disabled && onClick()}
      className={`group/tip relative grid size-8 place-items-center rounded-full bg-(--s-soft) outline-offset-2 outline-(--s-ink) transition-[color,scale] focus-visible:outline-2 ${
        disabled ? "cursor-default text-(--s-muted) opacity-55" : "cursor-pointer text-(--s-ink) active:scale-90"
      }`}
    >
      {children}
      {tip && (
      <span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 rounded-full bg-(--s-ink) px-2.5 py-1 text-xs whitespace-nowrap text-(--s-card) opacity-0 transition-[opacity,translate] group-hover/tip:translate-y-0 group-hover/tip:opacity-100 group-focus-visible/tip:translate-y-0 group-focus-visible/tip:opacity-100">
        {label}
      </span>
      )}
    </button>
  );
}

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

        <div className="border-t border-(--s-line) px-3.5 pt-2.5 pb-3.5">
          {/* the ruler */}
          <motion.div initial={false} animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0, y: open ? 0 : 10 }} transition={t(0.38)} inert={!open} className={open ? "" : "overflow-hidden"}>
            <div className="grid grid-cols-[72px_minmax(0,1fr)_72px] items-center gap-2">
              <span className="pl-1 text-xs text-(--s-muted) tabular-nums">{count}</span>
              <motion.span key={label} aria-hidden initial={reduced ? false : { opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={t(0.18)} className="truncate text-center text-xs text-(--s-muted)">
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
                  onClick={() => setOpen((o) => !o)}
                  className={`grid size-9 cursor-pointer place-items-center rounded-full outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 ${open ? "bg-(--s-ink) text-(--s-card)" : "text-(--s-muted) hover:bg-(--s-soft) hover:text-(--s-ink)"}`}
                >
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
