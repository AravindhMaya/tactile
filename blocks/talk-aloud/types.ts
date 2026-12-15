import type { Fill, Highlight, Tone } from "./theme";

export type { Fill, Highlight, Tone };

/** What the reply's voice is doing. `cut` means the person talked over it and it stopped to listen. */
export type TalkState = "idle" | "thinking" | "speaking" | "paused" | "cut" | "done";

/** Control a reply from outside, for example to cut in when the person starts talking. */
export interface TalkAloudHandle {
  /** Start speaking, from a word if given. */
  play: (from?: number) => void;
  pause: () => void;
  /** Carry on from where the voice stopped. */
  resume: () => void;
  /** The person talked over the reply: stop and mark what was left unsaid. Live replies only. */
  interrupt: () => void;
  /** Stop and go back to the start. */
  stop: () => void;
}
