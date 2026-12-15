"use client";

import { Check, Copy, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Field, Toolbar } from "@/blocks/voice-edge/Composer";
import { PALETTE, type VoiceState } from "@/blocks/voice-edge/edge";
import { tokens as composerTokens } from "@/blocks/voice-edge/theme";
import VoiceEdge from "@/blocks/voice-edge/VoiceEdge";
import { ANSWER, LOOP_REST_MS, QUESTION, THINK_MS } from "./samples";
import TalkAloud from "./TalkAloud";
import { voiceColor, type Fill, type Highlight, type Tone } from "./theme";
import type { TalkAloudHandle, TalkState } from "./types";
import { useTalkLevel } from "./useTalkLevel";

interface Props {
  /** `read`: a written reply with a speaker button. `live`: a voice turn, the reply spoken as it appears. */
  mode?: "read" | "live";
  sound?: boolean;
  highlight?: Highlight;
  tone?: Tone;
  player?: "pill" | "ring";
  fill?: Fill;
  /** For tiles: plays the voice turn silently, on a loop, with no controls. */
  compact?: boolean;
  /** Fill the parent's height, for the in-context screens. */
  full?: boolean;
}

const EDGE: Record<TalkState, VoiceState> = { idle: "listening", thinking: "thinking", speaking: "speaking", paused: "speaking", cut: "listening", done: "listening" };
const icon = "grid size-9 cursor-pointer place-items-center rounded-[10px] text-(--ta-muted,#686a6e) outline-offset-2 outline-(--s-ink) hover:bg-(--s-soft) hover:text-(--s-ink) focus-visible:outline-2";

/** The demo: one question and its reply, read aloud or spoken in a voice turn, with Voice Edge's composer below. */
export default function TalkAloudBlock({ mode: given = "read", sound = true, highlight = "glide", tone = "amber", player = "pill", fill = "light", compact = false, full = false }: Props) {
  const [mode, setMode] = useState(compact ? "live" : given);
  const [turn, setTurn] = useState(0);
  const [text, setText] = useState(mode === "read" ? ANSWER : "");
  const [state, setState] = useState<TalkState>("idle");
  const [voiceOn, setVoiceOn] = useState(mode === "live");
  const [typed, setTyped] = useState("");
  const [copied, setCopied] = useState(false);
  const talk = useRef<TalkAloudHandle>(null);
  const { level, pulse, listen, quiet } = useTalkLevel();

  useEffect(() => setMode(compact ? "live" : given), [given, compact]);

  // A voice turn: think for a moment, then the reply arrives and is spoken. Read mode shows the reply straight away.
  useEffect(() => {
    setVoiceOn(mode === "live");
    setTyped("");
    quiet();
    if (mode === "read") return setText(ANSWER);
    setText("");
    const t = setTimeout(() => setText(ANSWER), THINK_MS);
    return () => clearTimeout(t);
  }, [mode, turn, quiet]);

  // On the wall, play the turn again after a rest.
  useEffect(() => {
    if (!compact || state !== "done") return;
    const t = setTimeout(() => setTurn((n) => n + 1), LOOP_REST_MS);
    return () => clearTimeout(t);
  }, [compact, state]);

  const replay = useCallback(() => setTurn((n) => n + 1), []);
  const cutIn = () => {
    if (state !== "speaking" && state !== "paused") return;
    talk.current?.interrupt();
    listen();
  };
  const endVoice = () => {
    talk.current?.pause();
    setVoiceOn(false);
    quiet();
  };
  const startVoice = () => {
    if (mode === "live") {
      setVoiceOn(true);
      return replay();
    }
    setMode("live");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ANSWER);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard refused (no permission or an insecure page): nothing to undo.
    }
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const typing = (e.target as HTMLElement).closest("input, textarea");
    if (e.key === "Escape" && mode === "live") cutIn();
    else if ((e.key === "r" || e.key === "R") && !typing && !e.metaKey && !e.ctrlKey) replay();
  };

  const live = mode === "live";
  const edge: VoiceState = live && voiceOn ? EDGE[state] : "idle";

  return (
    <div
      onKeyDown={compact ? undefined : onKeyDown}
      style={composerTokens(fill)}
      className={`relative flex w-full min-w-0 flex-col ${full ? "h-full min-h-0 px-4 py-3" : compact ? "px-1" : "mx-auto max-w-[440px] pt-14"}`}
    >
      {!compact && (
        <button type="button" onClick={replay} aria-label="Replay the whole turn" title="Replay (R)" className="absolute top-0 right-0 grid size-11 cursor-pointer place-items-center rounded-full border border-(--s-line) bg-(--s-card) text-(--s-ink) outline-offset-2 outline-(--s-ink) hover:bg-(--s-soft) focus-visible:outline-2">
          <RotateCcw size={18} aria-hidden />
        </button>
      )}
      <div className={`flex flex-col justify-end gap-4 ${full ? "min-h-0 flex-1 pb-5" : compact ? "min-h-[200px]" : "min-h-[300px] pb-5"}`}>
        <p className="m-0 max-w-[80%] self-end rounded-[20px] border border-(--s-line) bg-(--s-card) px-3.5 py-2 text-[15px] text-(--s-ink)">{QUESTION}</p>
        <TalkAloud
          key={`${mode}-${turn}`}
          ref={talk}
          text={text}
          mode={mode}
          thinking={live}
          highlight={highlight}
          tone={tone}
          player={player}
          sound={compact ? false : sound}
          fill={fill}
          hint={!compact && !live}
          className="text-[17px]"
          onStateChange={setState}
          onWord={pulse}
          actions={live ? undefined : (
            <button type="button" onClick={copy} aria-label={copied ? "Copied" : "Copy"} className={icon}>{copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}</button>
          )}
        />
      </div>
      {/* The wall tile is only the reply: a reply box there can't be used, so it is left out. */}
      {!compact && (
        <div onFocusCapture={live ? cutIn : undefined}>
          <VoiceEdge state={edge} level={level} fill={fill} color1={PALETTE[fill].first} color2={voiceColor(tone, fill)} silent>
            <Field value={typed} onChange={setTyped} onSend={() => setTyped("")} onStop={endVoice} voiceOn={live && voiceOn} canSend={typed !== ""} />
          </VoiceEdge>
        </div>
      )}
      {!compact && <Toolbar voiceOn={live && voiceOn} onVoice={live && voiceOn ? endVoice : startVoice} />}
      {!compact && live && (state === "speaking" || state === "paused") && (
        <p className="mt-2.5 mb-0 text-center text-xs text-(--s-muted)">Tap the reply box or press Esc to talk over it</p>
      )}
    </div>
  );
}
