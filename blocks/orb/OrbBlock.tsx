"use client";

import { Mic, X } from "lucide-react";
import { useEffect, useState } from "react";
import Orb, { type OrbProps, type OrbState } from "./Orb";
import { THEMES, pickColors, toTheme, type OrbLook } from "./settings";
import { useAudioLevel } from "./useAudioLevel";

interface Props extends Omit<OrbProps, "state" | "level" | "colors" | "dark"> {
  /** auto walks through a whole turn. */
  state?: OrbState | "auto";
  color1?: string;
  color2?: string;
  color3?: string;
  color4?: string;
  fill?: "light" | "dark";
  /** The homepage tile: plays the looks of Glow in turn, without the microphone. */
  compact?: boolean;
  /** A small orb and its state in one row, for a chat. */
  inline?: boolean;
  /** A voice call around the orb: what is being said, and the call buttons. */
  call?: boolean;
}

/** One turn of a conversation, with how long each part lasts in ms. */
const TURN: { state: OrbState; ms: number; word: string; line: string }[] = [
  { state: "listening", ms: 4200, word: "Listening", line: "Can you move my flight to Friday morning?" },
  { state: "thinking", ms: 3200, word: "Thinking", line: "Checking Friday flights" },
  { state: "speaking", ms: 4600, word: "Speaking", line: "Done. You're on the 9:40, same seat, no extra charge." },
  { state: "idle", ms: 2200, word: "Ready", line: "Anything else?" },
];

/** Walks through the turn, counting the steps. Under reduced motion it stays on the first. */
function useTurn(playing: boolean, turn: typeof TURN) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setStep((n) => n + 1), turn[step % turn.length]!.ms);
    return () => window.clearTimeout(id);
  }, [playing, step, turn]);
  return step;
}

/** The tile leaves out idle, the shortest part. Three states and five looks then meet in every pairing. */
const TILE_TURN = TURN.slice(0, 3);
const TILE_LOOKS = THEMES.glow.kinds as OrbLook[];

/** The demo: a pretend conversation, or your own microphone. */
export default function OrbBlock({ state = "auto", fill = "dark", compact = false, inline = false, call = false, color1 = "", color2 = "", color3 = "", color4 = "", size, className = "", ...look }: Props) {
  const mic = useAudioLevel();
  const { stop } = mic;
  const turn = compact ? TILE_TURN : TURN;
  const step = useTurn(state === "auto" && !mic.active, turn);
  const now = mic.active ? TURN[0]! : (TURN.find((t) => t.state === state) ?? turn[step % turn.length]!);
  const colors = pickColors(toTheme(look.theme), [color1, color2, color3, color4]);

  // Picking another state hands the orb back to the demo.
  useEffect(() => stop(), [state, stop]);

  // The look changes together with the state, so the tile has one calm beat and not two.
  const orb = { ...look, ...(compact && toTheme(look.theme) === "glow" ? { look: TILE_LOOKS[step % TILE_LOOKS.length] } : {}), state: now.state, colors, dark: fill === "dark", level: mic.active ? mic.level : undefined };
  if (inline)
    return (
      <div data-theme={fill} className={`flex items-center gap-3 text-tactile-ink ${className}`}>
        <Orb {...orb} size={size ?? 40} className="shrink-0" />
        <span className="min-w-0">
          <span className="block text-[13px] font-medium text-tactile-muted">{now.word}</span>
          <span className="block min-h-12 text-base leading-6 text-pretty">{now.line}</span>
        </span>
      </div>
    );

  return (
    <div data-theme={fill} className={`flex w-full flex-col items-center justify-center text-tactile-ink ${call ? "h-full gap-2 px-6 pb-6" : "gap-1"} ${className}`}>
      <Orb {...orb} size={size ?? (compact ? 240 : 300)} className={call ? "-my-5 shrink-0" : ""} />
      {call ? (
        <>
          <p className="text-[13px] font-medium text-tactile-muted">{now.word}</p>
          <p className="min-h-14 max-w-[24ch] text-center text-lg leading-7 font-medium text-balance">{now.line}</p>
          <div aria-hidden="true" className="mt-auto flex gap-3">
            <span className="grid size-14 place-items-center rounded-full bg-tactile-soft"><Mic size={20} /></span>
            <span className="grid size-14 place-items-center rounded-full bg-tactile-ink text-tactile-card"><X size={20} /></span>
          </div>
        </>
      ) : (
        <p aria-hidden="true" className="h-5 text-sm font-medium text-tactile-muted">{now.word}</p>
      )}
      {!compact && !call && (
        <>
          <button
            type="button"
            aria-pressed={mic.active}
            onClick={() => (mic.active ? mic.stop() : void mic.start())}
            className="mt-3 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-tactile-card px-4 text-sm font-medium outline-offset-2 outline-tactile-ink hover:bg-tactile-soft focus-visible:outline-2"
          >
            {mic.active ? <X size={16} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}
            {mic.active ? "Stop microphone" : "Use my microphone"}
          </button>
          <p role="status" className="min-h-5 text-center text-xs text-tactile-muted">{mic.error || (mic.active ? "Say something. Nothing is recorded." : "")}</p>
        </>
      )}
    </div>
  );
}
