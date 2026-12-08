"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ICONS, STATES, createGlyph, type GlyphState, type IconName } from "./glyph";

export interface AgentGlyphProps {
  /** What the agent is doing. Leave unset to run the built-in demo. */
  state?: GlyphState;
  /** Pick the icon per state, e.g. { searching: "magnifier" }. */
  icons?: Partial<Record<GlyphState, IconName>>;
  /** Status text. Defaults to a line for the state; pass "" for the icon alone. */
  text?: string;
  /** "gradient" washes colour over the strokes while they change, and keeps it on Done. */
  effect?: "mono" | "gradient";
  fill?: "light" | "dark";
  stroke?: boolean;
  /** No pill: icon and text sit left-aligned, in line with a chat answer. */
  bare?: boolean;
  /** Icon size in px. */
  size?: number;
  /** Hide the state and icon pickers. */
  compact?: boolean;
  /** Where arrow keys switch state: only inside the block, or nowhere. */
  keyboard?: "page" | "self" | "off";
  className?: string;
}

const DEMO: GlyphState[] = ["thinking", "searching", "reading", "writing", "running", "done"];
const ALL = Object.keys(STATES) as GlyphState[];

export default function AgentGlyph({
  state, icons, text, effect = "mono", fill = "light", stroke = true, bare = false, size = 28, compact = false, keyboard = "self", className = "",
}: AgentGlyphProps) {
  const [demo, setDemo] = useState(0);
  const [held, setHeld] = useState<GlyphState | null>(null);
  const [picked, setPicked] = useState<Partial<Record<GlyphState, IconName>>>({});
  // States often come straight from an API. One we don't know reads as "thinking" instead of crashing.
  const current: GlyphState = state === undefined ? (held ?? DEMO[demo]!) : state in STATES ? state : "thinking";
  const icon = picked[current] ?? icons?.[current] ?? STATES[current].icons[0]!;
  const line = text ?? STATES[current].text;

  useEffect(() => {
    if (state || held) return;
    const id = window.setInterval(() => setDemo((d) => (d + 1) % DEMO.length), 2600);
    return () => window.clearInterval(id);
  }, [state, held]);

  const gradient = useId();
  const svg = useRef<SVGSVGElement>(null);
  const target = useRef({ current, icon, effect });
  target.current = { current, icon, effect };
  const [engine] = useState(() => createGlyph(current, icon));
  // Server render and first paint show the finished first icon.
  const [first] = useState(() => engine.frame());

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0, last = 0, seen = true;
    const watcher = new IntersectionObserver(([entry]) => (seen = entry?.isIntersecting ?? true));
    watcher.observe(el);
    const paths = Array.from(el.querySelectorAll("path"));
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = last ? (now - last) / 1000 : 0;
      last = now;
      if (!seen) return;
      const { current, icon, effect } = target.current;
      if (still.matches) engine.snap(current, icon);
      else {
        engine.request(current, icon);
        engine.tick(dt);
      }
      const tint = effect === "gradient" ? Math.max(0, Math.min(1, Math.max((engine.energy() - 3) / 25, current === "done" ? 0.9 : 0))) : 0;
      engine.frame().forEach((s, i) => {
        for (const [path, alpha] of [[paths[i]!, s.o], [paths[i + 3]!, s.o * tint]] as const) {
          path.setAttribute("d", s.d);
          path.setAttribute("opacity", alpha < 0.03 ? "0" : alpha.toFixed(2));
        }
      });
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
    };
  }, [engine]);

  const step = (by: number) => setHeld(ALL[(ALL.indexOf(current) + by + ALL.length) % ALL.length]!);
  // Same switcher as the other blocks: soft track, raised active pill.
  const track = "flex w-fit max-w-full flex-wrap justify-center gap-0.5 rounded-[18px] bg-tactile-soft p-0.5";
  const chip = (on: boolean) =>
    `h-8 cursor-pointer rounded-full px-3.5 text-[13px] font-medium outline-offset-2 outline-tactile-ink transition-colors focus-visible:outline-2 ${on ? "bg-tactile-card text-tactile-ink" : "text-tactile-muted hover:text-tactile-ink"}`;

  return (
    <div
      data-theme={fill}
      className={`flex w-full min-w-0 flex-col items-center [overflow-wrap:anywhere] text-tactile-ink ${compact ? "" : "self-stretch"} ${bare ? "!items-start" : ""} ${className}`}
      onKeyDown={(e) => {
        if (keyboard === "off" || state || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        e.preventDefault();
        step(e.key === "ArrowRight" ? 1 : -1);
      }}
    >
      <style>{`@keyframes agent-glyph-shimmer{from{background-position:100% 0}to{background-position:-50% 0}}`}</style>
      <div className={compact ? "" : "flex flex-1 items-center"}>
        <div className={`inline-flex max-w-full items-center gap-3 ${bare ? "py-1" : `rounded-full bg-tactile-card py-3 ${line ? "pr-6 pl-4" : "px-3"} ${stroke ? "border border-tactile-line" : ""}`}`}>
          <svg ref={svg} viewBox="-28 -28 56 56" width={size} height={size} fill="none" strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <defs>
              <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="-22" y1="-22" x2="22" y2="22">
                <stop offset="0" stopColor="#8b7ff0" />
                <stop offset=".5" stopColor="#3aa0f0" />
                <stop offset="1" stopColor="#2fc7a1" />
              </linearGradient>
            </defs>
            {first.map((s, i) => <path key={i} d={s.d} opacity={s.o} stroke="currentColor" />)}
            {first.map((s, i) => <path key={i + 3} d={s.d} opacity={0} stroke={`url(#${gradient})`} />)}
          </svg>
          <span role="status" className="min-w-0 text-[15px]">
            {line && (
              <span
                key={line}
                className={current === "done" || current === "error" ? "" : "bg-[linear-gradient(100deg,var(--tactile-muted)_40%,var(--tactile-ink)_50%,var(--tactile-muted)_60%)] bg-[length:250%_100%] bg-clip-text text-transparent motion-safe:animate-[agent-glyph-shimmer_1.8s_linear_infinite] motion-reduce:text-tactile-muted"}
              >
                {line}
              </span>
            )}
          </span>
        </div>
      </div>

      {!compact && (
        <div className="mt-auto flex flex-col items-center gap-2 pt-14">
          {!state && (
            <div role="group" aria-label="Agent state" className="grid grid-cols-3 gap-0.5 rounded-[18px] bg-tactile-soft p-0.5 sm:grid-cols-5">
              <button type="button" aria-pressed={!held} onClick={() => setHeld(null)} className={chip(!held)}>
                Auto
              </button>
              {ALL.map((s) => (
                <button key={s} type="button" aria-pressed={s === held} onClick={() => setHeld(s)} className={chip(s === held)}>
                  {STATES[s].label}
                </button>
              ))}
            </div>
          )}
          {/* Fixed height so the page does not jump between states with one or two icons. */}
          <div className="flex h-9 justify-center">
            {STATES[current].icons.length > 1 && (
              <div role="group" aria-label="Icon" className={track}>
              {STATES[current].icons.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={name === icon}
                  aria-label={name}
                  title={name}
                  onClick={() => {
                    setPicked((p) => ({ ...p, [current]: name }));
                    if (!state) setHeld(current);
                  }}
                  className={`grid h-8 w-10 cursor-pointer place-items-center rounded-full outline-offset-2 outline-tactile-ink focus-visible:outline-2 ${name === icon ? "bg-tactile-card text-tactile-ink" : "text-tactile-muted"}`}
                >
                  <svg viewBox="-28 -28 56 56" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {ICONS[name].pose(0).map((s, i) => <path key={i} d={"M" + s.p.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")} opacity={s.o} />)}
                  </svg>
                </button>
              ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
