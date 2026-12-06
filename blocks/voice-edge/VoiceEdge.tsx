"use client";

import { useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { accentOf, clamp01, roomLevel, STATUS, type FieldMode, type RoomMode, type VoiceState } from "./levels";
import { CSS } from "./styles";
import { tokens, type Fill } from "./data";

export type { FieldMode, RoomMode, VoiceState } from "./levels";
export type { Fill } from "./data";

export interface VoiceEdgeProps {
  /** Where the conversation is. You decide this from your own mic and model events. */
  state: VoiceState;
  /** How loud the voice is right now, 0 to 1: the reader's while listening, the assistant's while speaking. */
  level?: number;
  /** What replaces the text box in voice mode: voice bars, the words as they are heard, or your own box. */
  field?: FieldMode;
  /** Light painted behind the whole area. */
  room?: RoomMode;
  /** Let the room and pill pull in for a moment between your turn and the reply. Needs the "ending" state. */
  turnCue?: boolean;
  fill?: Fill;
  className?: string;
  /** Your chat and composer. Put VoicePill and VoiceField inside the composer. */
  children: ReactNode;
}

interface VoiceValue {
  state: VoiceState;
  level: number;
  field: FieldMode;
  tick: number;
  still: boolean;
}
const VoiceContext = createContext<VoiceValue | null>(null);

/** What VoicePill and VoiceField read. Throws a clear error when used outside VoiceEdge. */
export function useVoice(): VoiceValue {
  const v = useContext(VoiceContext);
  if (!v) throw new Error("VoicePill and VoiceField go inside <VoiceEdge>.");
  return v;
}

/**
 * Wraps the area that holds your chat and composer. It paints the room behind it, tells the pill and
 * field what is happening, and announces state changes. It never touches the mic, audio or transcript.
 */
export default function VoiceEdge({ state, level = 0, field = "bars", room = "horizon", turnCue = false, fill, className = "", children }: VoiceEdgeProps) {
  const reduced = useReducedMotion() ?? false;
  const lv = clamp01(level);
  // Bars need a slow clock for their wobble. Nothing else does, and nothing runs while idle or still.
  const [tick, setTick] = useState(0);
  const running = field === "bars" && !reduced && state !== "idle";
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((t) => t + 1), 100);
    return () => clearInterval(id);
  }, [running]);

  const value = useMemo<VoiceValue>(() => ({ state, level: lv, field, tick: reduced ? 0 : tick, still: reduced }), [state, lv, field, tick, reduced]);
  const accent = accentOf(state);
  const style = { ...tokens(fill), "--ve-c": accent === "muted" ? "var(--s-muted)" : `var(--ve-${accent})`, "--ve-lv": roomLevel(state, lv, turnCue) } as CSSProperties;
  return (
    <VoiceContext.Provider value={value}>
      <style>{CSS}</style>
      <div data-theme={fill} data-voice-state={state} style={style} className={`ve-root relative isolate flex flex-col overflow-hidden text-(--s-ink) ${className}`}>
        {room !== "none" && (
          <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 ${state === "thinking" && !reduced ? "ve-think" : ""}`}>
            <div data-still={reduced || undefined} className={`ve-room ve-${room} absolute inset-0`} />
          </div>
        )}
        {children}
        <div role="status" aria-live="polite" className="sr-only">
          {STATUS[state]}
        </div>
      </div>
    </VoiceContext.Provider>
  );
}
