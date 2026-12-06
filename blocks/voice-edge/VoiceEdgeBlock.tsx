"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { Field, Toolbar } from "./Composer";
import { DEMO_MESSAGES, HOLDS, SPOKEN, TYPED_LINE, type VoiceMessage } from "./data";
import type { VoiceState } from "./edge";
import { tokens } from "./theme";
import { useAudioLevel } from "./useAudioLevel";
import { useStream, useTour } from "./useTour";
import VoiceEdge from "./VoiceEdge";

export interface VoiceEdgeBlockProps {
  fill?: "light" | "dark";
  /** Pull the light in before the reply, so the end of your turn is visible. */
  turnCue?: boolean;
  /** Strength of the soft glow, percent. */
  glow?: number;
  color1?: string;
  color2?: string;
  /** The chat before the reply box. Omit it for a short sample. */
  messages?: ReadonlyArray<VoiceMessage>;
  /** Be the whole chat screen: fill the parent's height, with no card around it and no switches. */
  screen?: boolean;
  /** Shorter chat, for tiles. No switches. */
  compact?: boolean;
  /** Play through the moments by itself. Stops on first touch. Defaults to on in compact mode. */
  autoplay?: boolean;
  /** Pulse the voice button until it is first used. */
  showHint?: boolean;
  className?: string;
}

type Hold = { state: VoiceState; typing: boolean };
const IDLE: Hold = { state: "idle", typing: false };

export default function VoiceEdgeBlock({
  fill = "light", turnCue = true, glow = 100, color1, color2, messages = DEMO_MESSAGES, screen = false, compact = false, autoplay, showHint = false, className = "",
}: VoiceEdgeBlockProps) {
  const auto = autoplay ?? compact;
  // "auto" plays the tour; anything else holds one moment.
  const [mode, setMode] = useState<"auto" | Hold>(auto ? "auto" : IDLE);
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState(false);
  const mic = useAudioLevel();
  useEffect(() => setMode(auto ? "auto" : IDLE), [auto]);

  const tour = useTour(mode === "auto");
  const cur: Hold = mode === "auto" ? tour : mode;
  const voiceOn = cur.state !== "idle";
  const streamed = useStream(TYPED_LINE, mode === "auto" && cur.state === "listening" && cur.typing);

  // The microphone only drives the light while listening.
  const { active, stop } = mic;
  useEffect(() => {
    if (active && cur.state !== "listening") stop();
  }, [active, cur.state, stop]);

  const hold = (h: Hold) => {
    setMode(h);
    setFound(true);
    if (h.state !== "listening") mic.stop();
  };

  const field = typed || (!voiceOn ? "" : cur.state === "listening" && cur.typing ? (mode === "auto" ? streamed : TYPED_LINE) : (SPOKEN[cur.state] ?? ""));

  const toggleVoice = () => {
    setTyped("");
    if (voiceOn) hold(IDLE);
    else hold({ state: "listening", typing: false });
  };
  const onType = (text: string) => {
    setTyped(text);
    // Typing never ends voice: it softens the light while you listen.
    if (voiceOn) setMode({ state: cur.state, typing: cur.state === "listening" && text !== "" });
    setFound(true);
  };
  const send = () => {
    setTyped("");
    if (voiceOn) setMode({ state: cur.state, typing: false });
  };
  const toggleMic = () => {
    if (mic.active) {
      mic.stop();
      return hold(IDLE);
    }
    setMode({ state: "listening", typing: false });
    setFound(true);
    void mic.start();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && voiceOn) toggleVoice();
  };

  const track = "flex w-fit max-w-full flex-wrap justify-center gap-0.5 rounded-[18px] bg-(--s-soft) p-0.5";
  const chip = (on: boolean) =>
    `h-8 cursor-pointer rounded-full px-3.5 text-[13px] font-medium outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 ${on ? "bg-(--s-card) text-(--s-ink)" : "text-(--s-muted) hover:text-(--s-ink)"}`;
  const mask = "[mask-image:linear-gradient(to_bottom,transparent,#000_32px)]";

  return (
    <div
      data-theme={fill}
      onKeyDown={onKeyDown}
      style={{ ...tokens(fill), colorScheme: fill }}
      className={`w-full min-w-0 text-(--s-ink) ${screen ? "flex h-full min-h-0 flex-col" : ""} ${className}`}
    >
      <div className={`w-full overflow-hidden bg-(--s-card) ${screen ? "flex min-h-0 flex-1 flex-col" : "rounded-[28px] border border-(--s-line)"}`}>
        <div
          role="log"
          aria-label="Conversation"
          className={`flex flex-col justify-end gap-2 overflow-hidden px-4 py-3 text-[13px] leading-[1.55] ${screen ? `min-h-0 flex-1 ${mask}` : compact ? `h-[92px] ${mask}` : `h-[220px] ${mask}`}`}
        >
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : ""}`}>
              <div className={m.role === "user" ? "max-w-[80%] rounded-2xl bg-(--s-soft) px-3 py-1.5" : "max-w-[92%]"}>{m.text}</div>
            </div>
          ))}
        </div>
        <div className="px-3.5 pt-1 pb-3">
          <VoiceEdge state={cur.state} typing={cur.typing} turnCue={turnCue} glow={glow} fill={fill} color1={color1} color2={color2} level={mic.active && cur.state === "listening" ? mic.level : undefined}>
            <Field value={field} onChange={onType} onSend={send} placeholder={voiceOn ? "Listening…" : "Reply"} />
          </VoiceEdge>
          <Toolbar voiceOn={voiceOn} onVoice={toggleVoice} hint={showHint && !found} />
        </div>
      </div>
      {!screen && !compact && (
        <div className="mt-8 flex flex-col items-center gap-3">
          <div role="group" aria-label="State" className={track}>
            <button type="button" aria-pressed={mode === "auto"} className={chip(mode === "auto")} onClick={() => { mic.stop(); setTyped(""); setMode("auto"); setFound(true); }}>Auto</button>
            {HOLDS.map((h) => {
              const on = mode !== "auto" && mode.state === h.state && mode.typing === h.typing;
              return (
                <button key={h.id} type="button" aria-pressed={on} className={chip(on)} onClick={() => { setTyped(""); hold({ state: h.state, typing: h.typing }); }}>
                  {h.label}
                </button>
              );
            })}
          </div>
          <button type="button" onClick={toggleMic} aria-pressed={mic.active} className={`${chip(mic.active)} border border-(--s-line)`}>
            {mic.active ? "Stop microphone" : "Use my microphone"}
          </button>
          <p role="alert" className="h-4 text-xs text-(--s-muted)">{mic.error}</p>
        </div>
      )}
    </div>
  );
}
