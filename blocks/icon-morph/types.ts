import type { Shape } from "./geometry.ts";

export interface Icon {
  name: string;
  /** Strokes ordered by importance: body, actor, detail, then extras. */
  strokes: Shape[];
  /** Idle motion for one stroke at time t, in seconds. */
  loop?: (stroke: Shape, index: number, t: number) => Shape;
}
