"use client";

import { ArrowUp, AudioLines, ChevronDown, Mic, Plus, Square, X } from "lucide-react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";

interface Props {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  /** Ends the voice session. The stop button shows while voice is on. */
  onStop?: () => void;
  /** Whether there is something of your own to send. Demo text does not count. */
  canSend?: boolean;
  voiceOn: boolean;
  onVoice: () => void;
  /** Pulse the voice button until it is first used. */
  hint?: boolean;
  /** Where the field's text comes from while voice is on. */
  placeholder?: string;
  /** Drawn in place of the text while the field is empty (voice bars, living words). Typing brings the text back. */
  slot?: ReactNode;
  /** Replaces the voice button while voice is on (the breathing pill). It must end voice when pressed. */
  pill?: ReactNode;
}

const icon = "grid size-8 cursor-pointer place-items-center rounded-lg text-(--s-muted) outline-offset-2 outline-(--s-ink) transition-colors hover:bg-(--s-soft) hover:text-(--s-ink) focus-visible:outline-2";

/** The reply field. Wrap this, and only this, in VoiceEdge. */
export function Field({ value, onChange, onSend, onStop, canSend = value !== "", voiceOn = false, placeholder = "Reply", slot }: Pick<Props, "value" | "onChange" | "onSend" | "onStop" | "canSend" | "voiceOn" | "placeholder" | "slot">) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSend();
  };
  return (
      <form onSubmit={submit} className="flex h-14 items-center gap-3 rounded-[28px] border border-(--s-line) bg-(--s-card) pr-2 pl-6">
        <div className="relative flex h-full min-w-0 flex-1 items-center">
          <input
            value={value}
            onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
            aria-label="Message"
            placeholder={slot && !value ? "" : placeholder}
            autoComplete="off"
            className="h-full min-w-0 flex-1 bg-transparent text-base text-(--s-ink) outline-none! placeholder:text-(--s-muted)"
          />
          {slot && !value && <div className="pointer-events-none absolute inset-0 flex items-center">{slot}</div>}
        </div>
        {voiceOn && onStop && (
          <button type="button" onClick={onStop} aria-label="Stop" className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-(--s-soft) text-(--s-ink) outline-offset-2 outline-(--s-ink) transition-colors hover:bg-(--s-line) focus-visible:outline-2">
            <Square size={13} fill="currentColor" aria-hidden />
          </button>
        )}
        {/* While voice runs with nothing typed, Stop stands alone so a reply has room. */}
        {(!voiceOn || canSend) && (
        <button
          type="submit"
          aria-label="Send"
          aria-disabled={!canSend}
          className={`grid size-10 shrink-0 cursor-pointer place-items-center rounded-full outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 ${
            canSend ? "bg-(--s-ink) text-(--s-card)" : "bg-(--s-soft) text-(--s-muted)"
          }`}
        >
          <ArrowUp size={19} aria-hidden />
        </button>
        )}
      </form>
  );
}

/** Add, dictate, and the voice button that starts a live voice session. */
export function Toolbar({ voiceOn, onVoice, hint = false, pill }: Pick<Props, "voiceOn" | "onVoice" | "hint" | "pill">) {
  return (
      <div className="mt-2 flex items-center gap-0.5 px-1.5 text-[13px] text-(--s-muted)">
        <button type="button" aria-label="Add" className={icon}>
          <Plus size={19} aria-hidden />
        </button>
        <button type="button" aria-label="Dictate" className={icon}>
          <Mic size={18} aria-hidden />
        </button>
        {voiceOn && pill ? pill : (
        <button
          type="button"
          onClick={onVoice}
          aria-pressed={voiceOn}
          aria-label={voiceOn ? "End voice" : "Start voice"}
          className={`${icon} relative ${voiceOn ? "bg-(--s-soft) text-(--s-ink)" : ""}`}
        >
          {voiceOn ? <X size={18} aria-hidden /> : <AudioLines size={18} aria-hidden />}
          {hint && !voiceOn && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-lg border-2 border-(--s-ink) motion-safe:animate-ping" />}
        </button>
        )}
        <ChevronDown size={13} aria-hidden className="-ml-0.5" />
        <span className="ml-auto pr-1">Auto</span>
      </div>
  );
}
