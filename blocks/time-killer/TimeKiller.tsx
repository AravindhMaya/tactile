"use client";

import { AudioLines, ChevronDown, CornerDownLeft, Mic, Plus, Square, Volume2, VolumeX, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { SCENE_H, createGame, press, release, shouldExpand, step, type Game, type Kind } from "./game";
import { GlideScene, RunnerScene } from "./Scenes";
import { PixelDigits } from "./Sprites";
import { Status } from "./Status";

export interface TimeKillerProps {
  /** True while the agent is working. Leave unset to run the built-in demo. */
  thinking?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  onStop?: () => void;
  /** Seconds of thinking before the game opens, 0–10. */
  delay?: number;
  /** Game speed, 60–140 %. */
  pace?: number;
  defaultGame?: Kind;
  /** Start with sound on: a beep every 100 points and a drop on game over. Off by default. */
  sound?: boolean;
  fill?: "light" | "dark";
  stroke?: boolean;
  /** Where Space works: the whole page, only inside the box, or nowhere (preview). */
  keyboard?: "page" | "self" | "off";
  /** Small line under the box. */
  note?: string;
  /** Model name and effort shown at the right of the toolbar. */
  model?: string;
  effort?: string;
  compact?: boolean;
  className?: string;
}

const CLOSED = 56;
const GAMES: { id: Kind; label: string; hint: string; short: string }[] = [
  { id: "runner", label: "Runner", hint: "hold longer to jump higher", short: "hold to jump" },
  { id: "glide", label: "Glider", hint: "hold space to fly", short: "hold to fly" },
];
const BEST_KEY = "tactile:time-killer:best";
const pad = (n: number) => String(n).padStart(5, "0");
const HEADER = 32;
const TABS = 40;

/** Two-note square-wave blip. */
function tone(audio: AudioContext, from: number, to: number, at: number, length: number) {
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.setValueAtTime(to, t + at);
  gain.gain.setValueAtTime(0.045, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length + 0.01);
}

function loadBest(): Record<Kind, number> {
  try {
    const v = JSON.parse(window.localStorage.getItem(BEST_KEY) ?? "{}");
    return { runner: Number(v.runner) || 0, glide: Number(v.glide) || 0 };
  } catch {
    return { runner: 0, glide: 0 };
  }
}

export default function TimeKiller({
  thinking, value, onChange, onSubmit, onStop, delay = 3, pace = 100, defaultGame = "runner",
  fill = "light", stroke = true, note = "AI can make mistakes.", model = "Model", effort = "Medium", keyboard = "self", compact = false, className = "", sound = false,
}: TimeKillerProps) {
  const still = useReducedMotion() ?? false;
  const preview = keyboard === "off";

  const [demoThinking, setDemoThinking] = useState(true);
  const [ownValue, setOwnValue] = useState("");
  const busy = thinking ?? demoThinking;
  const text = value ?? ownValue;
  const setText = (v: string) => { setOwnValue(v); onChange?.(v); };

  // Sound is opt-in. Browsers only start audio after a key press or click.
  const [soundOn, setSoundOn] = useState(sound);
  useEffect(() => setSoundOn(sound), [sound]);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn && !preview;
  const audio = useRef<AudioContext | null>(null);
  const wake = useCallback(() => {
    if (!soundRef.current) return;
    try { audio.current ??= new AudioContext(); void audio.current.resume(); } catch { /* sound is optional */ }
  }, []);
  useEffect(() => () => { void audio.current?.close(); audio.current = null; }, []);
  const flashUntil = useRef(0);

  // The close button hides the game until the next reply.
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => { if (busy) setDismissed(false); }, [busy]);

  // Open after the delay; typing or a finished reply closes it at once.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    setWaited(false);
    if (!busy || text !== "") return;
    const id = window.setTimeout(() => setWaited(true), preview ? 0 : delay * 1000);
    return () => window.clearTimeout(id);
  }, [busy, text, delay, preview]);
  const open = !dismissed && shouldExpand(busy, text, waited ? delay * 1000 : -1, delay * 1000);

  const [kind, setKind] = useState<Kind>(defaultGame);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const game = useRef<Game>(createGame(defaultGame));
  const clock = useRef(0);
  const [, redraw] = useState(0);
  const [best, setBest] = useState<Record<Kind, number>>({ runner: 0, glide: 0 });
  useEffect(() => setBest(loadBest()), []);
  useEffect(() => setKind(defaultGame), [defaultGame]);

  const record = useCallback((g: Game) => {
    if (preview) return;
    setBest((b) => {
      if (g.score <= b[g.kind]) return b;
      const next = { ...b, [g.kind]: g.score };
      try { window.localStorage.setItem(BEST_KEY, JSON.stringify(next)); } catch { /* storage is optional */ }
      return next;
    });
  }, [preview]);

  // A fresh round each time the box opens or the game changes; the score so far is kept.
  useEffect(() => {
    if (!open) return;
    game.current = createGame(kind, box.current?.clientWidth ?? 400);
    flashUntil.current = 0;
    let raf = 0;
    let last: number | null = null;
    const loop = (now: number) => {
      const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      clock.current += dt;
      let g = { ...game.current, width: box.current?.clientWidth ?? game.current.width };
      if (preview) {
        // Self-playing preview: hop over whatever is close.
        const near = g.things.some((o) => o.y === 0 && o.x > 60 && o.x < 112);
        if (g.phase !== "play" || (near && g.y === 0)) g = press(g);
      }
      const next = step(g, (dt * pace) / 100);
      const audible = soundRef.current && audio.current?.state === "running" ? audio.current : null;
      if (Math.floor(next.score / 100) > Math.floor(g.score / 100)) {
        flashUntil.current = clock.current + 1;
        if (audible) tone(audible, 880, 1320, 0.07, 0.16);
      }
      if (next.phase === "over" && g.phase === "play") {
        record(next);
        if (audible) tone(audible, 220, 147, 0.1, 0.28);
      }
      game.current = next;
      redraw((n) => (n + 1) % 1e6);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); record(game.current); };
  }, [open, kind, pace, preview, record]);

  const down = useCallback(() => { wake(); game.current = press(game.current); }, [wake]);
  const up = useCallback(() => { game.current = release(game.current); }, []);

  // Space plays. Any other character goes to the text field, which closes the game.
  const onKey = useCallback((e: KeyboardEvent | ReactKeyboardEvent) => {
    if (!open || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target as HTMLElement;
    const otherControl = el !== input.current && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName));
    if (otherControl) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (!e.repeat) down();
    } else if (e.key.length === 1) {
      input.current?.focus();
    }
  }, [open, down]);

  useEffect(() => {
    if (!open || preview) return;
    const keyUp = (e: KeyboardEvent) => { if (e.code === "Space") up(); };
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", up);
    if (keyboard === "page") window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", up);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, preview, keyboard, onKey, up]);

  const send = () => {
    if (!text.trim()) return;
    onSubmit?.(text);
    setText("");
    setDemoThinking(true);
  };
  const stop = () => { setDemoThinking(false); onStop?.(); };

  const g = game.current;
  const meta = GAMES.find((x) => x.id === kind)!;
  const Scene = kind === "runner" ? RunnerScene : GlideScene;
  const flashing = clock.current < flashUntil.current;
  const blinkOff = flashing && !still && Math.floor(clock.current * 8) % 2 === 1;
  const icon = "grid size-7 place-items-center rounded-full hover:bg-tactile-soft";
  const border = stroke ? "border-tactile-line" : "border-transparent";

  return (
    <div data-theme={fill} onKeyDown={keyboard === "self" ? onKey : undefined}
      className={`mx-auto flex w-full max-w-[640px] flex-col gap-2 text-tactile-ink ${className}`}>
      <div className="mb-2"><Status busy={busy} still={still} /></div>

      <motion.div ref={box} initial={false} animate={{ height: open ? HEADER + SCENE_H + TABS + CLOSED + 4 : CLOSED }}
        transition={still ? { duration: 0 } : { type: "spring", bounce: 0.12, visualDuration: 0.55 }}
        className={`relative overflow-hidden rounded-[28px] border bg-tactile-card has-[textarea:focus-visible]:border-tactile-muted ${border}`}>
        <textarea ref={input} value={text} rows={1} aria-label={open ? `Reply. ${meta.hint}, or type to close the game` : "Reply"}
          placeholder="Reply" tabIndex={preview ? -1 : 0}
          onChange={(e) => setText(e.target.value)}
          style={{ outline: "none" }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
          className={`absolute inset-x-0 bottom-0 h-[54px] w-full resize-none overflow-hidden bg-transparent py-[17px] pr-16 pl-5 text-[15px] leading-5 outline-none placeholder:text-tactile-muted [scrollbar-width:none]`} />

        {open ? (
          <motion.div initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
            className="absolute inset-x-0 top-1 select-none">
            <div className="@container flex items-center justify-between gap-3 pr-2 pl-5 text-xs text-tactile-muted" style={{ height: HEADER }}>
              <span className="truncate @max-[370px]:hidden">{g.phase === "over" ? "space to restart" : meta.hint}</span>
              {/* Narrow boxes are mostly phones: shorter, and no mention of a space bar. */}
              <span className="hidden truncate @max-[370px]:block">{g.phase === "over" ? "tap to restart" : meta.short}</span>
              <span className="flex shrink-0 items-center gap-1">
                <span role="img" aria-label={`Score ${g.score}, best ${Math.max(best[kind], g.score)}`} className="mr-2 flex items-center gap-3">
                  {/* The best score gives up its room to the hint when space is tight. */}
                  <span className="flex items-center gap-3 @max-[370px]:hidden">
                    <PixelDigits text={`HI ${pad(Math.max(best[kind], g.score))}`} />
                    <span aria-hidden="true" className="h-3.5 w-px bg-tactile-line" />
                  </span>
                  <PixelDigits text={pad(g.score)} className={`${flashing ? "text-[#d46b51]" : "text-tactile-ink"} ${blinkOff ? "opacity-0" : ""}`} />
                </span>
                {!preview && (
                  <>
                    <button type="button" className={icon} aria-pressed={soundOn} aria-label="Sound" title={soundOn ? "Mute" : "Unmute"}
                      onClick={() => { soundRef.current = !soundOn; setSoundOn(!soundOn); wake(); input.current?.focus({ preventScroll: true }); }}>
                      {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
                    </button>
                    <button type="button" className={icon} aria-label="Close game" title="Close"
                      onClick={() => { setDismissed(true); input.current?.focus({ preventScroll: true }); }}>
                      <X size={15} />
                    </button>
                  </>
                )}
              </span>
            </div>
            <div className="cursor-pointer touch-none"
              onPointerDown={(e) => { e.preventDefault(); input.current?.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); down(); }}
              onPointerUp={up} onPointerCancel={up}>
              <Scene game={g} clock={clock.current} still={still} />
            </div>
            <div className="flex items-center justify-center" style={{ height: TABS }}>
              <div role="group" aria-label="Game" className="flex rounded-full bg-tactile-soft p-1">
                {GAMES.map((x) => (
                  <button key={x.id} type="button" aria-pressed={kind === x.id} tabIndex={preview ? -1 : 0}
                    onClick={() => { setKind(x.id); input.current?.focus({ preventScroll: true }); }}
                    className={`h-7 rounded-full px-3 text-xs font-medium ${kind === x.id ? "bg-tactile-card text-tactile-ink" : "text-tactile-muted"}`}>
                    {x.label}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        ) : null}

        <button type="button" tabIndex={preview ? -1 : 0} onClick={busy && !text ? stop : send} disabled={!busy && !text.trim()}
          aria-label={busy && !text ? "Stop" : "Send"}
          className="absolute bottom-[7px] right-2 grid size-10 place-items-center rounded-full bg-tactile-ink text-tactile-card disabled:opacity-25">
          {busy && !text ? <Square size={13} fill="currentColor" /> : <CornerDownLeft size={20} />}
        </button>
      </motion.div>

      {/* Toolbar: looks only. Wire these to your own attach, voice and model menus. */}
      <div className="@container px-4">
        <div className="flex h-6 items-center gap-3 text-sm whitespace-nowrap">
          <span aria-hidden="true" className="flex items-center gap-4">
            <Plus size={18} /><Mic size={17} />
            <span className="flex items-center gap-1"><AudioLines size={17} /><ChevronDown size={13} className="text-tactile-muted" /></span>
          </span>
          <span className="hidden min-w-0 flex-1 truncate text-center text-tactile-muted @md:block">{note}</span>
          <span className="ml-auto flex gap-2"><span>{model}</span><span className="text-tactile-muted">{effort}</span><span className="ml-1">Auto</span></span>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">{open && g.phase === "over" ? `Game over. Score ${g.score}.` : ""}</p>

      {/* Fixed height so the page does not jump when "Ask again" appears. */}
      <div className={`mt-3 flex items-center justify-center gap-2 ${compact ? "h-10" : "h-11"}`}>
        {!busy && thinking === undefined && !preview && (
          <button type="button" onClick={() => setDemoThinking(true)} className="h-8 rounded-full bg-tactile-soft px-3 text-sm font-medium">Ask again</button>
        )}
      </div>

    </div>
  );
}
