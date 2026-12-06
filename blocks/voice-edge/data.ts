import type { VoiceState } from "./edge";

export interface VoiceMessage {
  role: "user" | "assistant";
  text: string;
}

export const DEMO_MESSAGES: ReadonlyArray<VoiceMessage> = [
  { role: "user", text: "What's on my calendar this week?" },
  { role: "assistant", text: "A dentist visit on Wednesday at 10 AM, and a team lunch on Thursday at noon." },
];

/** What the field shows while voice is on, per state. */
export const SPOKEN: Partial<Record<VoiceState, string>> = {
  listening: "Move my appointment to Thursday",
  ending: "Move my appointment to Friday",
  thinking: "Checking your calendar…",
  speaking: "Moved to Friday at 3 PM.",
};

export const TYPED_LINE = "Actually, make it Friday";

/** One loop of the demo. `typing` means the person types while voice stays on. */
export const TOUR: ReadonlyArray<{ state: VoiceState; typing: boolean; ms: number }> = [
  { state: "idle", typing: false, ms: 1500 },
  { state: "listening", typing: false, ms: 2800 },
  { state: "listening", typing: true, ms: 2600 },
  { state: "ending", typing: false, ms: 1300 },
  { state: "thinking", typing: false, ms: 2200 },
  { state: "speaking", typing: false, ms: 3000 },
];

/** Chips on the block page. Auto runs the tour; the rest hold one moment. */
export const HOLDS: ReadonlyArray<{ id: string; label: string; state: VoiceState; typing: boolean }> = [
  { id: "idle", label: "Idle", state: "idle", typing: false },
  { id: "listening", label: "Listening", state: "listening", typing: false },
  { id: "typing", label: "Listen + type", state: "listening", typing: true },
  { id: "ending", label: "Ending", state: "ending", typing: false },
  { id: "thinking", label: "Thinking", state: "thinking", typing: false },
  { id: "speaking", label: "Speaking", state: "speaking", typing: false },
];
