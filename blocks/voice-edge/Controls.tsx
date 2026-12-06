import type { VoiceState } from "./levels";

const STATES: { id: VoiceState; label: string }[] = [
  { id: "idle", label: "Idle" },
  { id: "listening", label: "Listening" },
  { id: "typing", label: "Typing" },
  { id: "ending", label: "Ending" },
  { id: "thinking", label: "Thinking" },
  { id: "speaking", label: "Speaking" },
];

/** The preview's state switch. Wraps on narrow screens. */
export function States({ state, onState, turnCue }: { state: VoiceState; onState: (s: VoiceState) => void; turnCue: boolean }) {
  return (
    <div role="group" aria-label="Voice state" className="flex flex-wrap justify-center gap-0.5 self-center rounded-[20px] bg-(--s-soft) p-0.5">
      {STATES.filter((s) => turnCue || s.id !== "ending").map((s) => (
        <button key={s.id} type="button" aria-pressed={state === s.id} onClick={() => onState(s.id)} className={`h-8 cursor-pointer rounded-full px-3 text-[13px] font-medium outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 ${state === s.id ? "bg-(--s-card) text-(--s-ink)" : "text-(--s-muted) hover:text-(--s-ink)"}`}>
          {s.label}
        </button>
      ))}
    </div>
  );
}
