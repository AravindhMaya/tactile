"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Field, Toolbar } from "./Composer";
import { DEMO_MESSAGES, HOLDS, SPOKEN, TYPED_LINE, type VoiceMessage } from "./data";
import { PALETTE, type VoiceState } from "./edge";
import { DEFAULT_TUNING, layersFor, type BarsMotion, type Effect, type RoomKind, type Tuning } from "./effects";
import { tokens } from "./theme";
import { useAudioLevel } from "./useAudioLevel";
import { useStream, useTour } from "./useTour";
import { useVoiceLevel } from "./useVoiceLevel";
import VoiceBars from "./VoiceBars";
import VoiceEdge from "./VoiceEdge";
import VoicePill from "./VoicePill";
import VoiceRoom from "./VoiceRoom";
import VoiceWords from "./VoiceWords";

export interface VoiceEdgeBlockProps extends Partial<Tuning> {
  /** Which effect plays, one at a time: the edge light (default), a breathing pill, voice bars, living words, or room light. */
  effect?: Effect;
  /** For the `room` effect: where the light comes from. */
  room?: Exclude<RoomKind, "none">;
  /** For the `bars` effect: `spread` starts in the middle and travels outward; `wave` moves the whole row. */
  barsMotion?: BarsMotion;
  fill?: "light" | "dark";
  /** Pull the light in before the reply, so the end of your turn is visible. */
  turnCue?: boolean;
  /** Strength of the soft glow, percent. */
  glow?: number;
  /** Ready-made colours. `custom` uses `color1` and `color2`. */
  palette?: "blue" | "dusk" | "mint" | "graphite" | "custom";
  /** `mono` uses one colour for everything; `gradient` uses two. */
  colorMode?: "gradient" | "mono";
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

/** Ready-made colour pairs; `blue` follows the scheme's own colours. */
const PICKS: Record<string, readonly [string | undefined, string | undefined]> = {
  blue: [undefined, undefined],
  dusk: ["#ff8a5b", "#e8548f"],
  mint: ["#1d9e75", "#2f9bd8"],
  graphite: ["#8a8f98", "#3c4048"],
};

type Hold = { state: VoiceState; typing: boolean };
const IDLE: Hold = { state: "idle", typing: false };

export default function VoiceEdgeBlock({
  effect = "edge", room = "horizon", barsMotion = "spread",
  fill = "light", turnCue = true, glow = 100, palette = "blue", colorMode = "gradient", color1: custom1, color2: custom2, messages = DEMO_MESSAGES, screen = false, compact = false, autoplay, showHint = false, className = "", ...tuning
}: VoiceEdgeBlockProps) {
  const t: Tuning = { ...DEFAULT_TUNING, ...tuning };
  const layers = layersFor(effect, room);
  const picked = palette === "custom" ? ([custom1, custom2] as const) : (PICKS[palette] ?? [undefined, undefined]);
  const color1 = picked[0];
  const color2 = colorMode === "mono" ? (picked[0] ?? PALETTE[fill].first) : picked[1];
  const colors = [color1 ?? PALETTE[fill].first, color2 ?? PALETTE[fill].second] as const;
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
  // With the turn cue off, the ending moment looks like thinking.
  const state: VoiceState = cur.state === "ending" && !turnCue ? "thinking" : cur.state;
  const since = useRef(0);
  useEffect(() => {
    since.current = performance.now();
  }, [state]);
  const level = useVoiceLevel({ state, given: mic.active && state === "listening" ? mic.level : undefined, typing: cur.typing, reactivity: t.reactivity, since });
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

  // Bars and words draw the speech themselves, so the field stays empty for them until someone types.
  const drawn = layers.field !== "none";
  const field = typed || (!voiceOn ? "" : cur.state === "listening" && cur.typing ? (mode === "auto" ? streamed : TYPED_LINE) : drawn ? "" : (SPOKEN[cur.state] ?? ""));
  const slot = !voiceOn ? undefined : layers.field === "bars" ? (
    <VoiceBars state={state} level={level.smooth} colors={colors} height={t.barsHeight} width={t.barsWidth} gap={t.barsGap} count={t.barsCount} motion={barsMotion} speed={t.barsSpeed} smooth={t.barsSmooth} />
  ) : layers.field === "words" ? (
    <VoiceWords state={state} text={SPOKEN[state] ?? ""} level={level.smooth} colors={colors} glow={t.wordsGlow} pace={t.wordsPace} since={since} />
  ) : undefined;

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
    if (typed === "") return;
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

  const pillButton = layers.pill ? (
    <VoicePill state={state} level={level.smooth} colors={colors} swell={t.pillSwell} breath={t.pillBreath} animated voiceOn={voiceOn} size={32} onClick={toggleVoice} />
  ) : undefined;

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
      <div className={`relative w-full overflow-hidden bg-(--s-card) ${screen ? "flex min-h-0 flex-1 flex-col" : "rounded-[28px] border border-(--s-line)"}`}>
        {layers.room !== "none" && <VoiceRoom kind={layers.room} state={state} level={level.smooth} colors={colors} reach={t.roomReach} strength={t.roomStrength} />}
        <div
          role="log"
          aria-label="Conversation"
          className={`relative flex flex-col justify-end gap-2 overflow-hidden px-4 py-3 text-[13px] leading-[1.55] ${screen ? `min-h-0 flex-1 ${mask}` : compact ? `h-[92px] ${mask}` : `h-[220px] ${mask}`}`}
        >
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : ""}`}>
              <div className={m.role === "user" ? "max-w-[80%] rounded-2xl bg-(--s-soft) px-3 py-1.5" : "max-w-[92%]"}>{m.text}</div>
            </div>
          ))}
        </div>
        <div className="relative px-3.5 pt-1 pb-3">
          <VoiceEdge
            state={cur.state} typing={cur.typing} turnCue={turnCue} glow={glow} fill={fill} color1={color1} color2={color2} level={level.raw}
            enabled={layers.edge} spread={t.edgeSpread} strength={t.edgeStrength} reach={t.edgeReach} weight={t.edgeWeight}
          >
            <Field value={field} onChange={onType} onSend={send} onStop={toggleVoice} canSend={typed !== ""} voiceOn={voiceOn} placeholder={voiceOn ? "Listening…" : "Reply"} slot={slot} />
          </VoiceEdge>
          <Toolbar voiceOn={voiceOn} onVoice={toggleVoice} hint={showHint && !found} pill={pillButton} />
        </div>
      </div>
      {!screen && !compact && (
        <div className="mt-8 flex flex-col items-center gap-3">
          <label className="flex items-center gap-2 text-[13px] text-(--s-muted)">
            State
            <select
              aria-label="State"
              value={mode === "auto" ? "auto" : HOLDS.find((h) => h.state === mode.state && h.typing === mode.typing)?.id ?? "auto"}
              onChange={(e) => {
                setTyped("");
                if (e.target.value === "auto") { mic.stop(); setMode("auto"); setFound(true); return; }
                const h = HOLDS.find((x) => x.id === e.target.value);
                if (h) hold({ state: h.state, typing: h.typing });
              }}
              className="h-8 cursor-pointer rounded-full border border-(--s-line) bg-transparent px-3 text-[13px] font-medium text-(--s-ink)"
            >
              {HOLDS.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
              <option value="auto">Auto (tour)</option>
            </select>
          </label>
          <button type="button" onClick={toggleMic} aria-pressed={mic.active} className={`${chip(mic.active)} border border-(--s-line)`}>
            {mic.active ? "Stop microphone" : "Use my microphone"}
          </button>
          <p role="alert" className="h-4 text-xs text-(--s-muted)">{mic.error}</p>
        </div>
      )}
    </div>
  );
}
