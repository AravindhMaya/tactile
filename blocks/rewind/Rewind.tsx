"use client";

import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  type AnimationPlaybackControls,
} from "motion/react";
import { ArrowUp, History } from "lucide-react";

/* ───────────────────────── types ───────────────────────── */

export type RewindMode = "messages" | "checkpoints" | "both";

/** A turning point in the chat. Hover it on the timeline to read the summary. */
export interface RewindCheckpoint {
  label: string;
  summary?: string;
  /** "decision" is a filled dot, "change" (a change of direction) is a diamond. */
  kind?: "decision" | "change";
}

export interface RewindMessage {
  role: "user" | "assistant";
  text: string;
  /** Mark this message as a checkpoint. You can set these by hand, by rule, or from a model. */
  checkpoint?: RewindCheckpoint;
}

export interface RewindProps {
  /** The conversation. Omit it to see a sample trip-planning chat. */
  messages?: ReadonlyArray<RewindMessage>;
  /** What the timeline shows: every message, only checkpoints, or both. */
  mode?: RewindMode;
  /** Colour scheme. Omit to inherit Tactile's `data-theme` from a parent. */
  fill?: "light" | "dark";
  /** Pull the handle gently onto nearby checkpoints. Checkpoints mode always snaps. */
  magnet?: boolean;
  /** How softly the handle follows your finger, 0–100. 0 is instant. */
  glide?: number;
  /** Show the reply box with the rewind button under it. Defaults to on, except in compact mode. */
  composer?: boolean;
  /** Start with the timeline open. */
  defaultOpen?: boolean;
  /** Demo loop: rewind, show the ghost branch, jump back. Stops on first touch. Defaults to on in compact mode. */
  autoplay?: boolean;
  /** Shorter chat, for tiles and small panels. */
  compact?: boolean;
  /** A one-tap new direction offered right after a rewind. */
  suggestion?: string;
  /** Called for each new message you send. Return the assistant's reply, or leave a canned one. */
  reply?: (text: string, path: ReadonlyArray<RewindMessage>) => string;
  /** After a rewind lands: the message you are now on, and how many messages became a ghost. */
  onRewind?: (to: number, ghosted: number) => void;
  /** After jumping to another path: the message you landed on. */
  onJump?: (to: number) => void;
  className?: string;
}

interface Msg {
  id: number;
  role: "user" | "assistant";
  text: string;
  cp?: RewindCheckpoint;
}
interface Ghost {
  id: number;
  msgs: Msg[];
  fresh: boolean;
}
interface Store {
  all: Msg[];
  ghosts: Ghost[];
  pos: number;
  draft: boolean;
  grab: boolean;
  toast: string | null;
  justK: number | null;
  snap: { all: Msg[]; ghosts: Ghost[] } | null;
  collapse: number | null;
  uid: number;
}
interface Tip {
  x: number;
  small: string;
  title: string;
  body?: string;
  hint?: string;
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

/** The sample chat: a trip plan with nine checkpoints. Export it to start from. */
export const DEMO_MESSAGES: RewindMessage[] = PAIRS.flatMap(([u, a]) => [
  { role: "user" as const, text: u },
  { role: "assistant" as const, text: a },
]).map((m, i) => (DEMO_CP[i + 1] ? { ...m, checkpoint: DEMO_CP[i + 1] } : m));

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

const PAD = 28;
const LANE0 = 38;
const LANE_GAP = 14;

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const isPrefix = (a: Msg[], b: Msg[]) => {
  if (a.length > b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};

/** Keep an old path as a ghost, unless it is already contained in the current path or another ghost. */
function addGhostTo(st: Store, arr: Msg[]) {
  if (!arr.length || isPrefix(arr, st.all) || st.ghosts.some((h) => isPrefix(arr, h.msgs))) return;
  st.ghosts = st.ghosts.filter((h) => !isPrefix(h.msgs, arr));
  st.ghosts.push({ id: ++st.uid, msgs: arr.slice(), fresh: true });
}
function pruneStore(st: Store) {
  st.ghosts = st.ghosts.filter((g) => !isPrefix(g.msgs, st.all) && !st.ghosts.some((h) => h !== g && h.msgs.length > g.msgs.length && isPrefix(g.msgs, h.msgs)));
}

function fromProps(list: ReadonlyArray<RewindMessage>): Store {
  let uid = 0;
  const all: Msg[] = list.map((m) => ({ id: ++uid, role: m.role, text: m.text, cp: m.checkpoint }));
  return { all, ghosts: [], pos: all.length, draft: false, grab: false, toast: null, justK: null, snap: null, collapse: null, uid };
}

function cannedReply(text: string, n: number) {
  return /japan|kyoto|osaka/i.test(text)
    ? "Japan works too. For food first, I would split it: 3 nights in Osaka, then 2 in Kyoto."
    : `Got it. Continuing from message ${n}, and the earlier path stays untouched.`;
}

/* ───────────────────────── component ───────────────────────── */

export default function Rewind({
  messages = DEMO_MESSAGES,
  mode = "both",
  fill,
  magnet = true,
  glide = 60,
  composer: composerProp,
  defaultOpen = true,
  autoplay: autoplayProp,
  compact = false,
  suggestion = "Actually, let's try Japan instead.",
  reply,
  onRewind,
  onJump,
  className = "",
}: RewindProps) {
  const reduced = !!useReducedMotion();
  const composer = composerProp ?? !compact;
  const autoplay = autoplayProp ?? compact;
  const uid = useId();
  const signature = messages.map((m) => `${m.role}\u0001${m.text}\u0001${m.checkpoint?.label ?? ""}`).join("\u0000");

  const S = useRef<Store>(null as unknown as Store);
  if (!S.current) S.current = fromProps(messages);
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const sigRef = useRef(signature);
  if (sigRef.current !== signature) {
    sigRef.current = signature;
    S.current = fromProps(messages);
  }
  const s = S.current;

  const [open, setOpen] = useState(defaultOpen);
  // The panel clips while it animates open or shut, then lets the tooltip rise above it.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!open) {
      setSettled(false);
      return;
    }
    const t = window.setTimeout(() => setSettled(true), reduced ? 0 : 440);
    return () => clearTimeout(t);
  }, [open, reduced]);
  const [tip, setTip] = useState<Tip | null>(null);
  const [barW, setBarW] = useState(0);
  const [text, setText] = useState("");

  const barRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLElement>(null);
  const aheadRef = useRef<HTMLElement>(null);
  const tickRefs = useRef<(HTMLElement | null)[]>([]);
  const nodeRefs = useRef<(HTMLElement | null)[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const follow = useRef(false);
  const touched = useRef(false);
  const scrollAnim = useRef<AnimationPlaybackControls | null>(null);
  const timers = useRef<number[]>([]);
  const autoTimers = useRef<number[]>([]);
  const autoAnim = useRef<AnimationPlaybackControls | null>(null);
  const dragging = useRef(false);

  const len = s.all.length;
  const total = Math.max(2, len, ...s.ghosts.map((g) => g.msgs.length));
  const showTicks = mode !== "checkpoints";
  const showNodes = mode !== "messages";
  const cpIdx: number[] = [];
  s.all.forEach((m, i) => {
    if (m.cp) cpIdx.push(i + 1);
  });
  const hasCp = cpIdx.length > 0;
  // With no checkpoints, "checkpoints" mode would be an empty bar: fall back to messages.
  const effTicks = showTicks || !hasCp;
  const effNodes = showNodes && hasCp;

  const disp = useMotionValue(s.pos);
  const target = useRef(s.pos);
  const dispControls = useRef<AnimationPlaybackControls | null>(null);

  const X = (i: number) => `calc(${PAD}px + ${(i - 1) / (total - 1)} * (100% - ${PAD * 2}px))`;
  const xp = (i: number, N = total) => PAD + ((i - 1) / (N - 1)) * ((barW || barRef.current?.clientWidth || 600) - PAD * 2);
  const prefixLen = (arr: Msg[]) => {
    let k = 0;
    while (k < arr.length && k < len && arr[k] === s.all[k]) k++;
    return k;
  };

  /* imperative paint: runs on every frame of the handle, without re-rendering React */
  const paint = (v: number) => {
    const st = S.current;
    const N = Math.max(2, st.all.length, ...st.ghosts.map((g) => g.msgs.length));
    const x = (i: number) => `calc(${PAD}px + ${(i - 1) / (N - 1)} * (100% - ${PAD * 2}px))`;
    if (handleRef.current) handleRef.current.style.left = x(v);
    if (fillRef.current) fillRef.current.style.width = `calc(${x(v)} - ${PAD}px)`;
    if (aheadRef.current) aheadRef.current.style.left = x(v);
    for (let i = 1; i <= st.all.length; i++) {
      const t = tickRefs.current[i];
      if (t) {
        const p = Math.max(0, 1 - Math.abs(i - v) / 5);
        const on = i <= st.pos;
        t.style.transform = `scaleY(${1 + p * p * 1.9})`;
        t.style.opacity = String((on ? 0.55 : 0.26) + p * 0.4);
        t.dataset.on = String(on);
      }
      const n = nodeRefs.current[i];
      if (n) {
        const p = Math.max(0, 1 - Math.abs(i - v) / 4);
        n.style.setProperty("--rw-s", String(1 + p * p * 0.35));
        n.dataset.on = String(i <= st.pos);
      }
    }
  };
  useMotionValueEvent(disp, "change", paint);
  useLayoutEffect(() => {
    paint(disp.get());
  });

  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBarW(el.clientWidth));
    ro.observe(el);
    setBarW(el.clientWidth);
    return () => ro.disconnect();
  }, [open]);

  useEffect(
    () => () => {
      timers.current.forEach((t) => clearTimeout(t));
      autoTimers.current.forEach((t) => clearTimeout(t));
      dispControls.current?.stop();
      scrollAnim.current?.stop();
    },
    [],
  );

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  /* handle motion */
  const glideTo = (t: number, instant = false) => {
    target.current = t;
    dispControls.current?.stop();
    if (reduced || instant || glide <= 0) {
      disp.set(t);
      return;
    }
    const stiffness = 700 - Math.min(100, glide) * 5;
    dispControls.current = animate(disp, t, { type: "spring", stiffness, damping: 2 * Math.sqrt(stiffness), restDelta: 0.002 });
  };
  const place = (p: number) => {
    s.pos = p;
    glideTo(p, true);
  };

  /* keep the current message in view */
  useLayoutEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    const th = threadRef.current;
    const el = th?.querySelector<HTMLElement>(`[data-i="${s.pos}"]`);
    if (!th || !el) return;
    const to = Math.max(0, el.offsetTop - th.clientHeight + el.offsetHeight + 24);
    scrollAnim.current?.stop();
    if (reduced) th.scrollTop = to;
    else scrollAnim.current = animate(th.scrollTop, to, { duration: 0.26, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => (th.scrollTop = v) });
  });
  useLayoutEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [signature, open]);

  /* tooltip placement (kept inside the bar) */
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el || !tip) return;
    const w = el.offsetWidth;
    const W = barRef.current?.clientWidth ?? 600;
    el.style.left = `${Math.min(W - w / 2 - 4, Math.max(w / 2 + 4, tip.x))}px`;
  }, [tip]);

  /* ── ghosts and paths ── */
  const save = () => {
    s.snap = { all: s.all.slice(), ghosts: s.ghosts.map((g) => ({ ...g, msgs: g.msgs.slice() })) };
  };

  const commit = () => {
    if (s.pos >= s.all.length) {
      s.draft = false;
      bump();
      return;
    }
    const k = s.pos;
    save();
    s.draft = false;
    s.collapse = k;
    bump();
    later(() => {
      const st = S.current;
      const full = st.all.slice();
      st.all = st.all.slice(0, k);
      addGhostTo(st, full);
      pruneStore(st);
      st.collapse = null;
      st.pos = k;
      st.justK = k;
      st.toast = `Rewound to message ${k} · old path kept as a ghost branch`;
      follow.current = true;
      glideTo(k, true);
      bump();
      onRewind?.(k, full.length - k);
      if (composer && !touched.current) inputRef.current?.focus({ preventScroll: true });
    }, reduced ? 0 : 560);
  };
  const undo = () => {
    if (!s.snap) return;
    s.all = s.snap.all;
    s.ghosts = s.snap.ghosts;
    s.toast = null;
    s.snap = null;
    s.justK = null;
    s.pos = s.all.length;
    follow.current = true;
    glideTo(s.pos, true);
    bump();
  };

  const jumpTo = (g: Ghost, j: number) => {
    setTip(null);
    setDot(null);
    save();
    const old = s.all;
    s.ghosts = s.ghosts.filter((x) => x !== g);
    s.all = g.msgs.slice(0, j);
    addGhostTo(s, g.msgs);
    addGhostTo(s, old);
    pruneStore(s);
    s.justK = null;
    s.pos = s.all.length;
    s.toast = `Jumped to message ${j} on another path · the previous path is now a ghost`;
    follow.current = true;
    glideTo(s.pos, true);
    bump();
    onJump?.(j);
  };

  const send = (raw: string) => {
    const t = raw.trim();
    if (!t) return;
    s.toast = null;
    s.snap = null;
    s.justK = null;
    s.all = [...s.all, { id: ++s.uid, role: "user", text: t }];
    place(s.all.length);
    follow.current = true;
    bump();
    later(() => {
      const st = S.current;
      const answer = reply ? reply(t, st.all.map((m) => ({ role: m.role, text: m.text, checkpoint: m.cp }))) : cannedReply(t, st.all.length - 1);
      st.all = [...st.all, { id: ++st.uid, role: "assistant", text: answer }];
      st.pos = st.all.length;
      glideTo(st.pos, true);
      follow.current = true;
      bump();
    }, reduced ? 0 : 650);
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const t = text;
    setText("");
    send(t);
  };

  /* ── dragging ── */
  const snapTarget = (v: number) => {
    if (!effNodes) return v;
    if (mode === "checkpoints") {
      const stops = [...cpIdx, s.all.length];
      return stops.reduce((best, i) => (Math.abs(i - v) < Math.abs(best - v) ? i : best), stops[0] ?? 1);
    }
    if (!magnet) return v;
    for (const i of cpIdx) if (Math.abs(v - i) <= 0.9) return i;
    return v;
  };
  const rangeStart = (i: number) => {
    for (let j = i - 1; j >= 1; j--) if (s.all[j - 1]?.cp) return j + 1;
    return 1;
  };
  const showCpTip = (i: number) => {
    const c = s.all[i - 1]?.cp;
    if (!c) return;
    setTip({
      x: xp(i),
      small: `${c.kind === "change" ? "Change of direction" : "Decision"} · messages ${rangeStart(i)}–${i}`,
      title: c.label,
      body: c.summary,
      hint: "Drag here to rewind to this point",
    });
  };
  const fromX = (clientX: number) => {
    const r = barRef.current!.getBoundingClientRect();
    const f = (clientX - r.left - PAD) / (r.width - PAD * 2);
    return Math.min(s.all.length, Math.max(1, 1 + f * (total - 1)));
  };
  const dragTo = (v: number) => {
    const t = snapTarget(v);
    glideTo(t);
    const p = Math.max(1, Math.min(s.all.length, Math.round(t)));
    if (p !== s.pos) {
      s.pos = p;
      follow.current = true;
      bump();
    }
    if (s.all[p - 1]?.cp && Math.abs(t - p) < 0.3 && effNodes) showCpTip(p);
    else setTip(null);
  };
  const startDrag = () => {
    dragging.current = true;
    s.grab = true;
    s.draft = true;
    s.toast = null;
    bump();
  };
  const endDrag = () => {
    dragging.current = false;
    s.grab = false;
    setTip(null);
  };

  const touch = () => {
    if (touched.current) return;
    touched.current = true;
    autoTimers.current.forEach((t) => clearTimeout(t));
    autoTimers.current = [];
    autoAnim.current?.stop();
    if (s.draft && !dragging.current) {
      s.draft = false;
      s.grab = false;
      s.pos = s.all.length;
      glideTo(s.pos);
      bump();
    }
  };

  const onBarDown = (e: ReactPointerEvent) => {
    touch();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    startDrag();
    dragTo(fromX(e.clientX));
  };
  const onBarMove = (e: ReactPointerEvent) => {
    if (dragging.current) {
      dragTo(fromX(e.clientX));
      return;
    }
    if (!effNodes) return;
    const r = barRef.current!.getBoundingClientRect();
    const x = e.clientX - r.left;
    let best = 0;
    let bd = 13;
    for (const i of cpIdx) {
      const d = Math.abs(xp(i) - x);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    if (best) showCpTip(best);
    else setTip(null);
  };
  const onBarUp = () => {
    if (!dragging.current) return;
    endDrag();
    commit();
  };
  const onBarCancel = () => {
    if (!dragging.current) return;
    endDrag();
    s.draft = false;
    s.pos = s.all.length;
    glideTo(s.pos);
    bump();
  };
  const onBarKey = (e: ReactKeyboardEvent) => {
    touch();
    const n = s.all.length;
    let p = s.pos;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") p = Math.max(1, s.pos - 1);
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") p = Math.min(n, s.pos + 1);
    else if (e.key === "Home") p = 1;
    else if (e.key === "End") p = n;
    else if (e.key === "Enter") {
      e.preventDefault();
      commit();
      return;
    } else if (e.key === "Escape") {
      s.draft = false;
      place(n);
      setTip(null);
      follow.current = true;
      bump();
      return;
    } else return;
    e.preventDefault();
    s.draft = true;
    s.toast = null;
    s.pos = p;
    glideTo(p);
    if (s.all[p - 1]?.cp && effNodes) showCpTip(p);
    else setTip(null);
    follow.current = true;
    bump();
  };

  /* ── ghost branches ── */
  const ghostJ = (e: ReactPointerEvent | { clientX: number }, g: Ghost) => {
    const r = barRef.current!.getBoundingClientRect();
    const f = (e.clientX - r.left - PAD) / (r.width - PAD * 2);
    const v = Math.round(1 + f * (total - 1));
    return Math.min(g.msgs.length, Math.max(prefixLen(g.msgs) + 1, v));
  };
  const drawn = useRef(new Set<number>());
  useEffect(() => {
    s.ghosts.forEach((g) => drawn.current.add(g.id));
  });
  const [dot, setDot] = useState<{ x: number; y: number } | null>(null);
  const ghostHover = (e: ReactPointerEvent, g: Ghost, gi: number) => {
    const j = ghostJ(e, g);
    const m = g.msgs[j - 1];
    if (!m) return;
    setDot({ x: xp(j), y: LANE0 + gi * LANE_GAP });
    setTip({
      x: xp(j),
      small: `Other path · message ${j} of ${g.msgs.length}`,
      title: m.cp ? m.cp.label : m.role === "user" ? "You" : "Assistant",
      body: m.cp ? m.cp.summary : clip(m.text, 90),
      hint: "Click to jump here",
    });
  };

  /* ── demo loop ── */
  const live = useRef({ startDrag, dragTo, endDrag, commit, jumpTo });
  live.current = { startDrag, dragTo, endDrag, commit, jumpTo };
  useEffect(() => {
    if (!autoplay || reduced) return;
    let dead = false;
    const after = (fn: () => void, ms: number) => {
      autoTimers.current.push(
        window.setTimeout(() => {
          if (!dead && !touched.current) fn();
        }, ms),
      );
    };
    const cycle = () => {
      const st = S.current;
      const stops = st.all.map((m, i) => (m.cp ? i + 1 : 0)).filter(Boolean);
      const to = stops.find((i) => st.all[i - 1]?.cp?.kind === "change") ?? stops[0] ?? Math.max(1, Math.floor(st.all.length / 3));
      if (to >= st.all.length) return;
      live.current.startDrag();
      autoAnim.current = animate(st.all.length, to, {
        duration: 1.5,
        ease: [0.4, 0, 0.2, 1],
        onUpdate: (v) => !touched.current && live.current.dragTo(v),
        onComplete: () => {
          if (touched.current) return;
          live.current.endDrag();
          after(() => {
            live.current.commit();
            after(() => {
              const g = S.current.ghosts[0];
              if (g) live.current.jumpTo(g, g.msgs.length);
              after(cycle, 2600);
            }, 3400);
          }, 280);
        },
      });
    };
    after(cycle, 1800);
    return () => {
      dead = true;
      autoAnim.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay, reduced, signature]);

  /* ── render pieces ── */
  const curCp = s.all[s.pos - 1]?.cp;
  const status = (() => {
    const cur = s.all[s.pos - 1];
    if (s.draft && s.pos < len)
      return (
        <>
          <span className="w-0 min-w-0 flex-1 truncate">
            Rewind to <b className="font-semibold text-(--s-ink)">{cur?.cp ? `“${cur.cp.label}”` : `message ${s.pos}`}</b> ·{" "}
            {cur?.cp ? `message ${s.pos}` : clip(`${cur?.role === "user" ? "You" : "AI"}: ${cur?.text ?? ""}`, 70)}
          </span>
          <span className="shrink-0">{len - s.pos} → ghost</span>
        </>
      );
    if (s.toast)
      return (
        <>
          <span className="w-0 min-w-0 flex-1 truncate">{s.toast}</span>
          {s.snap && (
            <button type="button" onClick={undo} className="h-7 shrink-0 cursor-pointer rounded-full bg-(--s-soft) px-3 text-xs font-semibold text-(--s-ink) outline-offset-2 outline-(--s-ink) focus-visible:outline-2">
              Undo
            </button>
          )}
        </>
      );
    return (
      <span className="w-0 min-w-0 flex-1 truncate">
        Message <b className="font-semibold text-(--s-ink)">{len}</b> of {len} · drag back to rewind
      </span>
    );
  })();
  const statusKey = s.draft ? `d${s.pos}` : s.toast ?? "idle";

  const laneH = s.ghosts.length ? 20 + s.ghosts.length * LANE_GAP : 0;
  const threadH = compact ? "h-[132px]" : "h-[300px]";
  const showSuggestion = !!suggestion && s.justK != null && !!s.toast && len === s.justK;

  return (
    <div
      data-theme={fill}
      style={{ ...tokens(fill), ...(fill ? { colorScheme: fill } : null) }}
      className={`w-full min-w-0 overflow-hidden rounded-[24px] border border-(--s-line) bg-(--s-card) text-(--s-ink) ${className}`}
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
    >
      {/* the chat */}
      <div ref={threadRef} role="log" aria-label="Conversation" className={`${threadH} overflow-y-auto px-4 py-3 text-[13px] leading-[1.55] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}>
        {s.all.map((m, i) => {
          const n = i + 1;
          const rewound = n > s.pos;
          const collapsed = s.collapse != null && n > s.collapse;
          const here = n === s.pos && s.pos < len;
          return (
            <Fragment key={m.id}>
              <div
                data-i={n}
                style={{ transitionDelay: reduced ? "0ms" : collapsed ? `${Math.min(240, (n - (s.collapse ?? 0)) * 6)}ms` : `${Math.min(140, Math.abs(n - s.pos) * 9)}ms` }}
                className={`grid transition-[grid-template-rows,opacity,filter,translate] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] ${
                  collapsed ? "grid-rows-[0fr] translate-x-2 opacity-0" : rewound ? "grid-rows-[1fr] translate-x-2 opacity-15 blur-[1.2px]" : "grid-rows-[1fr]"
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className={`flex py-[5px] ${m.role === "user" ? "justify-end" : ""}`}>
                    <div
                      className={`${m.role === "user" ? "max-w-[80%] rounded-2xl bg-(--s-soft) px-3 py-1.5" : "max-w-[92%]"} ${
                        here ? "rounded-xl px-2.5 ring-[1.5px] ring-(--s-ink)" : ""
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                </div>
              </div>
              {s.ghosts.map((g) =>
                prefixLen(g.msgs) === n ? (
                  <motion.div
                    key={`g${g.id}`}
                    initial={reduced ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="my-2 flex items-center justify-between gap-2.5 rounded-full border border-dashed border-(--s-muted) py-1.5 pr-1.5 pl-3.5 text-xs text-(--s-muted)"
                  >
                    <span>Ghost branch · {g.msgs.length - n} more messages</span>
                    <button
                      type="button"
                      onClick={() => jumpTo(g, g.msgs.length)}
                      className="h-7 cursor-pointer rounded-full bg-(--s-soft) px-3 text-xs font-semibold text-(--s-ink) outline-offset-2 outline-(--s-ink) focus-visible:outline-2"
                    >
                      Open
                    </button>
                  </motion.div>
                ) : null,
              )}
            </Fragment>
          );
        })}
      </div>

      {/* the timeline */}
      <div className="border-t border-(--s-line) px-4 pt-2.5 pb-3.5">
        <div className={`grid transition-[grid-template-rows] duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)] ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
          <div className={`min-h-0 ${open && settled ? "overflow-visible" : "overflow-hidden"}`}>
            <motion.div
              key={statusKey}
              aria-hidden
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.22 }}
              className="flex min-h-[30px] items-center justify-between gap-2.5 text-xs text-(--s-muted)"
            >
              {status}
            </motion.div>
            <div role="status" aria-live="polite" className="sr-only">
              {s.draft ? `Message ${s.pos} of ${len}${curCp ? `, ${curCp.label}` : ""}` : s.toast ?? ""}
            </div>

            <div className="relative" onPointerLeave={() => !dragging.current && setTip(null)}>
              <div
                ref={tipRef}
                role="tooltip"
                id={`${uid}-tip`}
                className={`pointer-events-none absolute bottom-full z-20 mb-2.5 w-max max-w-[250px] min-w-[170px] -translate-x-1/2 rounded-[14px] border border-(--s-line) bg-(--s-card) px-3 pt-2.5 pb-3 text-xs leading-[1.45] transition-[opacity,translate] duration-[180ms] ${SHADOW} ${
                  tip ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0"
                }`}
              >
                {tip && (
                  <>
                    <span className="mb-[3px] block text-[11px] text-(--s-muted)">{tip.small}</span>
                    <b className="mb-[3px] block text-[13px] font-semibold">{tip.title}</b>
                    {tip.body}
                    {tip.hint && <span className="mt-1.5 block text-[11px] text-(--s-muted)">{tip.hint}</span>}
                  </>
                )}
              </div>

              <div
                ref={barRef}
                role="slider"
                tabIndex={0}
                aria-label="Rewind conversation"
                aria-valuemin={1}
                aria-valuemax={len}
                aria-valuenow={s.pos}
                aria-valuetext={`Message ${s.pos} of ${len}${curCp ? `, ${curCp.label}` : ""}`}
                aria-describedby={`${uid}-hint`}
                onPointerDown={onBarDown}
                onPointerMove={onBarMove}
                onPointerUp={onBarUp}
                onPointerCancel={onBarCancel}
                onKeyDown={onBarKey}
                onBlur={() => !dragging.current && setTip(null)}
                className={`relative h-14 touch-none rounded-[28px] bg-(--s-soft)/55 outline-offset-2 outline-(--s-ink) select-none focus-visible:outline-2 ${s.grab ? "cursor-grabbing" : "cursor-grab"}`}
              >
                <span id={`${uid}-hint`} className="sr-only">
                  Arrow keys move one message, Home and End jump, Enter rewinds, Escape cancels.
                </span>
                <i className="absolute top-1/2 right-7 left-7 -mt-px h-0.5 rounded-full bg-(--s-muted) opacity-30" />
                <i
                  ref={aheadRef}
                  className={`absolute top-1/2 right-7 -mt-px h-0 border-t-2 border-dashed border-(--s-muted) transition-opacity duration-200 ${s.grab ? "opacity-60" : "opacity-0"}`}
                />
                <i ref={fillRef} className="absolute top-1/2 left-7 -mt-px h-0.5 rounded-full bg-(--s-ink) opacity-90" />
                {effTicks &&
                  s.all.map((_, i) => {
                    const n = i + 1;
                    const major = n % 10 === 0;
                    return (
                      <i
                        key={n}
                        ref={(el) => {
                          tickRefs.current[n] = el;
                        }}
                        style={{ left: X(n) }}
                        className={`absolute top-1/2 w-[1.5px] origin-center rounded-full bg-(--s-muted) will-change-transform data-[on=true]:bg-(--s-ink) ${major ? "-mt-[7px] h-3.5" : "-mt-1 h-2"} -ml-[0.75px]`}
                      />
                    );
                  })}
                {effNodes &&
                  s.all.map((m, i) => {
                    if (!m.cp) return null;
                    const n = i + 1;
                    const diamond = m.cp.kind === "change";
                    return (
                      <i
                        key={`c${n}`}
                        ref={(el) => {
                          nodeRefs.current[n] = el;
                        }}
                        style={{ left: X(n), ["--rw-s" as string]: 1 }}
                        className={`absolute top-1/2 -mt-[5px] -ml-[5px] size-2.5 border-2 border-(--s-muted) bg-(--s-card) transition-colors duration-200 data-[on=true]:border-(--s-ink) data-[on=true]:bg-(--s-ink) ${
                          diamond ? "rotate-45 rounded-[2px] scale-(--rw-s)" : "rounded-full scale-(--rw-s)"
                        }`}
                      />
                    );
                  })}
                <div
                  ref={handleRef}
                  data-grab={s.grab}
                  className={`pointer-events-none absolute top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center overflow-hidden bg-(--s-ink) text-xs font-semibold text-(--s-card) transition-[width,height,border-radius] duration-[240ms] ease-[cubic-bezier(.2,.8,.2,1)] ${SHADOW} ${
                    s.grab ? "h-8 w-[52px] rounded-2xl" : "size-3.5 rounded-[7px]"
                  }`}
                >
                  <span className={`transition-opacity duration-150 ${s.grab ? "opacity-100" : "opacity-0"}`}>{s.pos}</span>
                </div>
              </div>

              <div style={{ height: laneH }} className="transition-[height] duration-[450ms] ease-[cubic-bezier(.2,.8,.2,1)]" />
              <svg
                className="pointer-events-none absolute top-7 left-0 w-full overflow-visible"
                height={28 + laneH}
                viewBox={`0 0 ${barW || 600} ${28 + laneH}`}
                aria-label="Ghost branches"
              >
                {s.ghosts.map((g, gi) => {
                  const k = prefixLen(g.msgs);
                  const L = g.msgs.length;
                  const x0 = xp(k);
                  const x1 = Math.max(xp(L), x0 + 36);
                  const ly = LANE0 + gi * LANE_GAP;
                  const fresh = !drawn.current.has(g.id);
                  return (
                    <g key={g.id} className="group">
                      <motion.path
                        d={`M${x0} 0C${x0 + 10} 0 ${x0 + 14} ${ly} ${x0 + 32} ${ly}L${x1} ${ly}`}
                        fill="none"
                        className="stroke-(--s-muted) opacity-55 transition-opacity duration-200 group-hover:opacity-100"
                        strokeWidth={1.5}
                        initial={fresh && !reduced ? { pathLength: 0 } : false}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.9, delay: 0.1, ease: [0.2, 0.8, 0.2, 1] }}
                      />
                      {g.msgs.map((m, idx) => (m.cp && idx + 1 > k ? <circle key={idx} cx={xp(idx + 1)} cy={ly} r={2.5} className="fill-(--s-muted)" /> : null))}
                      <circle cx={x1} cy={ly} r={3.5} strokeWidth={1.5} className="fill-(--s-card) stroke-(--s-muted)" />
                      <text x={x1 - 9} y={ly - 6} textAnchor="end" className="fill-(--s-muted) text-[10px]">
                        {L - k} msgs
                      </text>
                      <path
                        d={`M${x0 + 32} ${ly}L${x1} ${ly}`}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={18}
                        className="cursor-pointer"
                        style={{ pointerEvents: "stroke" }}
                        role="button"
                        tabIndex={0}
                        aria-label={`Ghost branch with ${L - k} more messages. Press Enter to jump to its end.`}
                        onPointerMove={(e) => ghostHover(e, g, gi)}
                        onPointerLeave={() => {
                          setTip(null);
                          setDot(null);
                        }}
                        onClick={(e) => jumpTo(g, ghostJ(e, g))}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            jumpTo(g, g.msgs.length);
                          }
                        }}
                      />
                    </g>
                  );
                })}
                <circle cx={dot?.x ?? -10} cy={dot?.y ?? -10} r={4.5} strokeWidth={2} className={`fill-(--s-ink) stroke-(--s-card) transition-opacity duration-150 ${dot ? "opacity-100" : "opacity-0"}`} />
              </svg>
            </div>

            {showSuggestion && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => send(suggestion)}
                  className="h-[30px] cursor-pointer rounded-full border border-(--s-line) bg-transparent px-3 text-xs text-(--s-ink) outline-offset-2 outline-(--s-ink) hover:bg-(--s-soft) focus-visible:outline-2"
                >
                  {suggestion.replace(/\.$/, "")}
                </button>
              </div>
            )}
          </div>
        </div>

        {composer && (
          <form onSubmit={onSubmit} className={`${open ? "mt-1.5" : ""} rounded-3xl border border-(--s-line) bg-(--s-card) pt-2 pr-2.5 pb-1.5 pl-4 ${SHADOW}`}>
            <input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              autoComplete="off"
              aria-label="Message"
              placeholder={s.justK != null && s.pos === len && s.toast ? `Continue from message ${len}…` : "Message the agent…"}
              className="h-9 w-full border-0 bg-transparent text-sm text-(--s-ink) outline-none placeholder:text-(--s-muted)"
            />
            <div className="mt-0.5 flex items-center gap-1">
              <button
                type="button"
                aria-pressed={open}
                aria-label={open ? "Hide rewind timeline" : "Show rewind timeline"}
                onClick={() => {
                  setOpen((o) => !o);
                  if (open && s.draft) {
                    s.draft = false;
                    place(s.all.length);
                    bump();
                  }
                }}
                className={`relative grid size-9 cursor-pointer place-items-center rounded-full border-0 outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 ${
                  open ? "bg-(--s-ink) text-(--s-card)" : "bg-transparent text-(--s-muted) hover:bg-(--s-soft) hover:text-(--s-ink)"
                }`}
              >
                <History size={18} aria-hidden />
                {s.ghosts.length > 0 && <i className="absolute top-1.5 right-1.5 size-[7px] rounded-full border-[1.5px] border-(--s-card) bg-(--s-ink)" />}
              </button>
              <span className="flex-1" />
              <button
                type="submit"
                aria-label="Send"
                className="grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-(--s-ink) text-(--s-card) outline-offset-2 outline-(--s-ink) focus-visible:outline-2"
              >
                <ArrowUp size={16} aria-hidden />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
