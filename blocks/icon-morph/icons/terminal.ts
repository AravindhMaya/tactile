import { box, move, rounded, typing, wave } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const terminal: Icon = {
  name: "Terminal",
  strokes: [
    box(2.5, 3.5, 21.5, 20.5, 4),
    rounded([[7, 8.5], [10.5, 12], [7, 15.5]]),
    rounded([[13.5, 15.5], [17, 15.5]]),
  ],
  loop: (s, i, t) => (i === 1 ? move(s, 0.9 * wave(t, 1.4), 0) : i === 2 ? typing(s, t, 0, 0.7) : s),
};
