"use client";

import type { CSSProperties, ReactNode } from "react";
import { ringGlow, ringSpread } from "./levels";
import { RING_CSS } from "./styles";
import { useVoice } from "./VoiceEdge";

/**
 * A light that runs along the composer's own edge. It spreads out from the centre with the voice,
 * pulls in once when your turn ends, flows slowly while thinking, and takes the second colour
 * while speaking. Give it the composer's corner radius (for example `rounded-full`).
 */
export default function VoiceRing({ children, className = "" }: { children: ReactNode; className?: string }) {
  const { state, level, still } = useVoice();
  // With reduced motion the spread is held, so it shows that the assistant is active without moving.
  const spread = still && (state === "listening" || state === "speaking" || state === "typing") ? 26 : ringSpread(state, level);
  const style = { "--ve-l": spread, "--ve-g": ringGlow(state, level) } as CSSProperties;
  return (
    <div data-voice={state} data-still={still || undefined} style={style} className={`ve-wrap relative ${className}`}>
      <style>{RING_CSS}</style>
      <div aria-hidden className="ve-edge">
        <i className="ve-ring ve-blur" />
        <i className="ve-ring" />
      </div>
      {children}
    </div>
  );
}
