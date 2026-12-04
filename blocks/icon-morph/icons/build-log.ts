import { box, rounded, typing } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const buildLog: Icon = {
  name: "Build log",
  strokes: [
    box(2.5, 2.5, 21.5, 21.5, 4),
    rounded([[6, 7], [18, 7]]),
    rounded([[6, 11], [16, 11]]),
    rounded([[6, 14.5], [13, 14.5]]),
    rounded([[6, 18], [10, 18]]),
  ],
  loop: (s, i, t) => (i ? typing(s, t, i) : s),
};
