"use client";

import { useEffect, useState } from "react";
import Orb, { COLORS, type OrbProps } from "./Orb";
import { STATES, type OrbState } from "./engine";
import { useMicLevel } from "./useMicLevel";

export interface OrbBlockProps extends Pick<OrbProps, "form" | "size" | "halo" | "className"> {
  /** Percent. */
  thickness?: number;
  /** Percent. */
  reactivity?: number;
  /** Percent. */
  speed?: number;
  /** Percent. */
  glow?: number;
  color1?: string;
  color2?: string;
  color3?: string;
  fill?: "light" | "dark";
  /** Hide the controls. The orb keeps cycling through its states. */
  compact?: boolean;
}

const SAY: Record<OrbState, string> = { idle: "Ready", listening: "Listening", thinking: "Thinking", speaking: "Speaking" };
const TOUR: OrbState[] = ["listening", "thinking", "speaking", "idle"];

export default function OrbBlock({
  size = 260, fill = "dark", compact = false, className = "", form = "dots", thickness = 9, reactivity = 100, speed = 100, glow = 50, halo = true,
  color1 = COLORS[0], color2 = COLORS[1], color3 = COLORS[2],
}: OrbBlockProps) {
  // "Auto" walks through the states; picking one holds it.
  const [held, setHeld] = useState<OrbState | null>(null);
  const [step, setStep] = useState(0);
  const mic = useMicLevel();

  useEffect(() => {
    if (held) return;
    const id = window.setInterval(() => setStep((n) => n + 1), 3200);
    return () => window.clearInterval(id);
  }, [held]);

  const state = held ?? TOUR[step % TOUR.length]!;
  const listening = state === "listening";

  const track = "flex w-fit max-w-full flex-wrap justify-center gap-0.5 rounded-[18px] bg-tactile-soft p-0.5";
  const chip = (on: boolean) =>
    `h-8 cursor-pointer rounded-full px-3.5 text-[13px] font-medium outline-offset-2 outline-tactile-ink transition-colors focus-visible:outline-2 ${on ? "bg-tactile-card text-tactile-ink" : "text-tactile-muted hover:text-tactile-ink"}`;

  const toggleMic = () => {
    if (mic.active) return mic.stop();
    setHeld("listening");
    void mic.start();
  };

  return (
    <div data-theme={fill} className={`flex w-full flex-col items-center text-tactile-ink ${compact ? "" : "self-stretch"} ${className}`}>
      <div className={compact ? "" : "flex flex-1 flex-col items-center justify-center gap-3"}>
        <Orb
          state={state}
          form={form}
          size={size}
          colors={[color1, color2, color3]}
          thickness={thickness / 100}
          reactivity={reactivity / 100}
          speed={speed / 100}
          glow={glow / 100}
          halo={halo}
          dark={fill === "dark"}
          level={mic.active && listening ? mic.level : undefined}
        />
        {!compact && (
          <>
            <p aria-hidden="true" className="h-5 text-sm font-medium text-tactile-muted">{SAY[state]}…</p>
            <span role="status" className="sr-only">{`Assistant ${SAY[state].toLowerCase()}`}</span>
            <button type="button" onClick={toggleMic} aria-pressed={mic.active} className={`${chip(mic.active)} border border-tactile-line`}>
              {mic.active ? "Stop microphone" : "Use my microphone"}
            </button>
            <p role="alert" className="h-4 text-xs text-tactile-muted">{mic.error}</p>
          </>
        )}
      </div>
      {!compact && (
        <div role="group" aria-label="State" className={`mt-auto pt-14 ${track}`}>
          <button type="button" aria-pressed={!held} className={chip(!held)} onClick={() => setHeld(null)}>Auto</button>
          {STATES.map((s) => (
            <button key={s} type="button" aria-pressed={held === s} className={chip(held === s)} onClick={() => { setHeld(s); if (s !== "listening") mic.stop(); }}>
              {s[0]!.toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
