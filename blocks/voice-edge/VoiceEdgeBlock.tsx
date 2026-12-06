"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Chips from "./Chips";
import Field from "./Composer";
import { DEMO_MESSAGES, HOLDS, SPOKEN, TYPED_LINE, type VoiceMessage } from "./data";
import { PALETTE, announce, type VoiceState } from "./edge";
import { DEFAULT_LAYERS, DEFAULT_TUNING, SHOWCASE, type FieldKind, type RoomKind, type Tuning } from "./effects";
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
  /** The breathing mic pill. Off: a plain mic button. */
  pill?: boolean;
  /** What fills the reply box while voice is on: voice bars, living words, or the text. */
  field?: FieldKind;
  /** Light across the whole stage. */
  room?: RoomKind;
  /** A light on the edge of the reply box. */
  edgeLight?: boolean;
  /** Pull in before the reply, so the end of your turn is visible. */
  turnCue?: boolean;
  fill?: "light" | "dark";
  /** Strength of the edge light's soft glow, percent. */
  glow?: number;
  color1?: string;
  color2?: string;
  /** The chat above the reply box. Omit it for a short sample. */
  messages?: ReadonlyArray<VoiceMessage>;
  /** Be the whole chat screen: fill the parent's height, with no card around it and no switches. */
  screen?: boolean;
  /** Shorter chat, for tiles. No switches. */
  compact?: boolean;
  /** Play through the moments by itself. Stops on first touch. Defaults to on in compact mode. */
  autoplay?: boolean;
  /** Pulse the mic pill until it is first used. */
  showHint?: boolean;
  className?: string;
}

type Hold = { state: VoiceState; typing: boolean };
const IDLE: Hold = { state: "idle", typing: false };

/** A value that starts from a prop and follows it when the prop changes, but can also be switched locally. */
function useSynced<T>(prop: T) {
  const [v, setV] = useState(prop);
  useEffect(() => setV(prop), [prop]);
  return [v, setV] as const;
}

export default function VoiceEdgeBlock({
  pill, field: fieldProp, room: roomProp, edgeLight, turnCue = true, fill = "light", glow = 100, color1, color2,
  messages = DEMO_MESSAGES, screen = false, compact = false, autoplay, showHint = false, className = "", ...tuning
}: VoiceEdgeBlockProps) {
  const t: Tuning = { ...DEFAULT_TUNING, ...tuning };
  const colors = [color1 ?? PALETTE[fill].first, color2 ?? PALETTE[fill].second] as const;
  const auto = autoplay ?? compact;
  const [pillOn, setPillOn] = useSynced(pill ?? DEFAULT_LAYERS.pill);
  const [edgeOn, setEdgeOn] = useSynced(edgeLight ?? DEFAULT_LAYERS.edge);
  const [fieldKind, setFieldKind] = useSynced(fieldProp ?? DEFAULT_LAYERS.field);
  const [roomKind, setRoomKind] = useSynced(roomProp ?? DEFAULT_LAYERS.room);
  const [cue, setCue] = useSynced(turnCue);

  // "auto" plays the tour; anything else holds one moment.
  const [mode, setMode] = useState<"auto" | Hold>(auto ? "auto" : IDLE);
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState(false);
  const mic = useAudioLevel();
  useEffect(() => setMode(auto ? "auto" : IDLE), [auto]);

  const tour = useTour(mode === "auto");
  const cur: Hold = mode === "auto" ? tour : mode;
  // With the turn cue off, the ending moment looks like thinking.
  const state: VoiceState = cur.state === "ending" && !cue ? "thinking" : cur.state;
  const voiceOn = cur.state !== "idle";

  // A playing preview with no layer chosen shows each combination in turn.
  const cycling = (screen || compact) && mode === "auto" && pill === undefined && fieldProp === undefined && roomProp === undefined && edgeLight === undefined;
  const show = cycling ? SHOWCASE[tour.loop % SHOWCASE.length]! : undefined;
  const layers = show?.layers ?? { pill: pillOn, edge: edgeOn, field: fieldKind, room: roomKind };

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
  const toggleVoice = () => {
    setTyped("");
    if (voiceOn) hold(IDLE);
    else hold({ state: "listening", typing: false });
  };
  const onType = (text: string) => {
    setTyped(text);
    // Typing never ends voice: the effects keep following the voice, a little softer.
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

  // Bars and words draw the speech themselves, so the field stays empty for them until someone types.
  const drawn = layers.field !== "none";
  const text = typed || (cur.typing ? (mode === "auto" ? streamed : TYPED_LINE) : voiceOn && !drawn ? (SPOKEN[state] ?? "") : "");
  const slot = layers.field === "bars" ? (
    <VoiceBars state={state} level={level.smooth} colors={colors} height={t.barsHeight} width={t.barsWidth} />
  ) : layers.field === "words" ? (
    <VoiceWords state={state} text={state === "idle" ? "Ask anything" : (SPOKEN[state] ?? "")} level={level.smooth} colors={colors} glow={t.wordsGlow} pace={t.wordsPace} since={since} />
  ) : undefined;

  const mask = "[mask-image:linear-gradient(to_bottom,transparent,#000_36px)]";
  const free = !screen && !compact;
  const stateHolds = HOLDS.filter((h) => cue || h.id !== "ending");
  const mixed = (fn: () => void) => () => {
    setFound(true);
    fn();
  };

  return (
    <div
      data-theme={fill}
      onKeyDown={onKeyDown}
      style={{ ...tokens(fill), colorScheme: fill }}
      className={`w-full min-w-0 text-(--s-ink) ${screen ? "flex h-full min-h-0 flex-col" : ""} ${className}`}
    >
      <div className={`relative w-full overflow-hidden bg-(--s-tile) ${screen ? "flex min-h-0 flex-1 flex-col" : "rounded-[28px] border border-(--s-line)"}`}>
        {layers.room !== "none" && <VoiceRoom kind={layers.room} state={state} level={level.smooth} colors={colors} reach={t.roomReach} strength={t.roomStrength} />}
        <span role="status" aria-live="polite" className="pointer-events-none absolute top-3 left-4 z-10 text-[13px] text-(--s-muted)">{announce(state, cur.typing)}</span>
        {show && <span aria-hidden="true" className="pointer-events-none absolute top-3 right-4 z-10 rounded-full bg-(--s-soft) px-2.5 py-0.5 text-[11px] font-medium text-(--s-muted)">{show.label}</span>}
        <div
          role="log"
          aria-label="Conversation"
          className={`relative flex flex-col justify-end gap-2 overflow-hidden px-4 pt-9 pb-3 text-[13px] leading-[1.55] ${screen ? `min-h-0 flex-1 ${mask}` : compact ? `h-[132px] ${mask}` : `h-[236px] ${mask}`}`}
        >
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : ""}`}>
              <div className={m.role === "user" ? "max-w-[80%] rounded-2xl bg-(--s-soft) px-3 py-1.5" : "max-w-[92%]"}>{m.text}</div>
            </div>
          ))}
        </div>
        <div className="relative px-3.5 pb-3.5">
          <VoiceEdge
            silent state={cur.state} typing={cur.typing} turnCue={cue} glow={glow} fill={fill} color1={color1} color2={color2} level={level.raw}
            enabled={layers.edge} spread={t.edgeSpread} strength={t.edgeStrength} reach={t.edgeReach} weight={t.edgeWeight}
          >
            <Field
              value={text} onChange={onType} onSend={send} slot={slot}
              end={<VoicePill state={state} level={level.smooth} colors={colors} swell={t.pillSwell} breath={t.pillBreath} animated={layers.pill} voiceOn={voiceOn} onClick={toggleVoice} hint={showHint && !found} />}
            />
          </VoiceEdge>
        </div>
      </div>
      {free && (
        <div className="mt-8 flex flex-col items-center gap-2.5">
          <div role="group" aria-label="State" className="flex w-fit max-w-full flex-wrap justify-center gap-0.5 rounded-[18px] bg-(--s-soft) p-1">
            <StateChip on={mode === "auto"} onClick={() => { mic.stop(); setTyped(""); setMode("auto"); setFound(true); }}>Auto</StateChip>
            {stateHolds.map((h) => {
              const on = mode !== "auto" && mode.state === h.state && mode.typing === h.typing;
              return <StateChip key={h.id} on={on} onClick={() => { setTyped(""); hold({ state: h.state, typing: h.typing }); }}>{h.label}</StateChip>;
            })}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Chips label="Pill" value={pillOn} options={[[true, "On"], [false, "Off"]]} onPick={mixed(() => setPillOn(!pillOn))} />
            <Chips label="Field" value={fieldKind} options={[["none", "None"], ["bars", "Bars"], ["words", "Words"]]} onPick={(v) => mixed(() => setFieldKind(v))()} />
            <Chips label="Room" value={roomKind} options={[["none", "None"], ["horizon", "Horizon"], ["light", "Light"], ["edge", "Edge"]]} onPick={(v) => mixed(() => setRoomKind(v))()} />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Chips label="Edge light" value={edgeOn} options={[[true, "On"], [false, "Off"]]} onPick={(v) => mixed(() => setEdgeOn(v))()} />
            <Chips label="Turn cue" value={cue} options={[[true, "On"], [false, "Off"]]} onPick={(v) => mixed(() => setCue(v))()} />
            <button type="button" onClick={toggleMic} aria-pressed={mic.active} className="h-10 cursor-pointer rounded-full border border-(--s-line) px-4 text-[13px] font-medium text-(--s-muted) outline-offset-2 outline-(--s-ink) hover:text-(--s-ink) focus-visible:outline-2">
              {mic.active ? "Stop microphone" : "Use my microphone"}
            </button>
          </div>
          <p role="alert" className="h-4 text-xs text-(--s-muted)">{mic.error}</p>
        </div>
      )}
    </div>
  );
}

function StateChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`h-8 cursor-pointer rounded-full px-3 text-[13px] font-medium outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 ${on ? "bg-(--s-card) text-(--s-ink) shadow-sm" : "text-(--s-muted) hover:text-(--s-ink)"}`}
    >
      {children}
    </button>
  );
}
