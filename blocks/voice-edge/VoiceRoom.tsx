"use client";

import { useRef, type RefObject } from "react";
import { type VoiceState } from "./edge";
import { roomAmount, roomBackground, type RoomKind } from "./effects";
import { useFrame } from "./useVoiceLevel";

interface Props {
  kind: RoomKind;
  state: VoiceState;
  level: RefObject<number>;
  colors: readonly [string, string];
  /** How far the light reaches, percent. */
  reach: number;
  /** How strong the light is, percent. */
  strength: number;
}

/** Light behind the whole chat. Put it first inside a positioned parent, with your content after it. */
export default function VoiceRoom({ kind, state, level, colors, reach, strength }: Props) {
  const root = useRef<HTMLDivElement>(null);
  useFrame((now) => {
    if (!root.current) return;
    const tone = state === "speaking" || state === "thinking" ? colors[1] : colors[0];
    root.current.style.background = roomBackground(kind, tone, roomAmount(state, level.current, now, strength), reach);
  });
  return <div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-0" />;
}
