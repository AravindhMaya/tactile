// Slug -> live component. Adding a block: create blocks/<slug>/, then add one line here.
import type { ComponentType } from "react";
import Tick from "./tick/Tick";
import TimeKiller from "./time-killer/TimeKiller";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blockComponents: Record<string, ComponentType<any>> = {
  tick: Tick,
  "time-killer": TimeKiller,
};
