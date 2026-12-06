"use client";

import { Mic } from "lucide-react";
import { useState } from "react";
import { States } from "./Controls";
import { tokens, DEMO, type Fill } from "./data";
import type { FieldMode, RoomMode, VoiceState } from "./levels";
import VoiceEdge from "./VoiceEdge";
import VoiceField from "./VoiceField";
import VoicePill from "./VoicePill";
import { useDemoSession } from "./useDemoSession";

export interface VoiceEdgeDemoProps {
  fill?: Fill;
  /** Start state, held until the reader picks another. Ignored while the demo plays. */
  state?: VoiceState;
  /** The pill's breathing and icon swaps. Off shows a plain mic button. */
  pill?: boolean;
  /** Voice bars, the words as they are heard, or none. */
  field?: FieldMode;
  /** Light behind the stage. */
  room?: RoomMode;
  /** A short pull-in between your turn and the reply. */
  turnCue?: boolean;
  /** Be the whole chat screen: fill the parent's height, with no card. */
  screen?: boolean;
  /** Shorter, for tiles and small panels. */
  compact?: boolean;
  /** Play a whole turn on a loop. On by default in compact tiles. */
  autoplay?: boolean;
  /** Play the loop for first-time readers until they pick a state. */
  showHint?: boolean;
  /** Show the state switch under the stage. */
  showStates?: boolean;
  className?: string;
}

function Bubble({ mine, children }: { mine?: boolean; children: string }) {
  return <p className={`max-w-[85%] rounded-[20px] px-3.5 py-2 text-[15px] leading-[1.5] ${mine ? "self-end bg-(--s-soft)" : "self-start"}`}>{children}</p>;
}

export default function VoiceEdgeDemo({ fill, state = "listening", pill = true, field = "bars", room = "horizon", turnCue = false, screen = false, compact = false, autoplay = compact, showHint = false, showStates, className = "" }: VoiceEdgeDemoProps) {
  const [picked, setPicked] = useState<VoiceState | null>(null);
  const play = (autoplay || showHint) && picked === null;
  const held = picked ?? state;
  const demo = useDemoSession(play, held, turnCue);
  const frame = screen ? "h-full min-h-0" : `rounded-[28px] border border-(--s-line) ${compact ? "h-[360px]" : "h-[470px]"}`;
  const turn = demo.state === "thinking" || demo.state === "speaking" || demo.state === "ending";
  return (
    <div data-theme={fill} style={tokens(fill)} className={`flex w-full min-w-0 flex-col self-stretch text-(--s-ink) ${screen ? "h-full" : ""} ${className}`}>
      <VoiceEdge state={demo.state} level={demo.level} field={field} room={room} turnCue={turnCue} fill={fill} className={`bg-(--s-card) ${frame} ${screen || compact ? "" : "my-auto"}`}>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden px-5 pt-6">
          <Bubble mine>What&apos;s on my calendar tomorrow?</Bubble>
          <Bubble>Two things: standup at 10 and a call with Maya at 3pm.</Bubble>
          {turn && <Bubble mine>{`${DEMO.user}. ${DEMO.typed}`}</Bubble>}
          {demo.state === "speaking" && <Bubble>{DEMO.reply}</Bubble>}
        </div>
        <div className="p-3">
          <div className="flex items-center gap-3 rounded-full bg-(--s-soft) p-1.5 pr-5">
            {pill ? (
              <VoicePill />
            ) : (
              <span role="img" aria-label="Voice mode" className="grid size-10 shrink-0 place-items-center text-(--s-muted)">
                <Mic size={18} aria-hidden />
              </span>
            )}
            <VoiceField transcript={demo.transcript} typed={demo.typed} reply={demo.reply} replyProgress={demo.replyProgress} />
          </div>
        </div>
      </VoiceEdge>
      {(showStates ?? !(compact || screen)) && <div className="mt-auto flex justify-center pt-14"><States state={demo.state} turnCue={turnCue} onState={setPicked} /></div>}
    </div>
  );
}
