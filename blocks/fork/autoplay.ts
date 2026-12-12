import type { SampleId } from "./samples.ts";

export interface Beat {
  sample: SampleId;
  /** Highlight these options. Left out, the recommendation stays. */
  selected?: string[];
  /** Press the main button. */
  press?: boolean;
  /** Show the receipt. */
  answered?: boolean;
  ms: number;
}

/** What plays on the wall until someone touches it: pick another time, send; untick a person, invite. */
export const SCRIPT: Beat[] = [
  { sample: "time", ms: 1800 },
  { sample: "time", selected: ["wed"], ms: 1400 },
  { sample: "time", selected: ["wed"], press: true, ms: 450 },
  { sample: "time", selected: ["wed"], answered: true, ms: 2600 },
  { sample: "people", ms: 1800 },
  { sample: "people", selected: ["priya"], ms: 1400 },
  { sample: "people", selected: ["priya"], press: true, ms: 450 },
  { sample: "people", selected: ["priya"], answered: true, ms: 2600 },
];

/** The beat after this one, looping back to the start. */
export const next = (beat: number) => (beat + 1) % SCRIPT.length;
