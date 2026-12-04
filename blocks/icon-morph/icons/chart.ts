import { bounds, rounded, scale, wave } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const chart: Icon = {
  name: "Chart",
  strokes: [
    rounded([[3, 3], [3, 21], [21, 21]], 3),
    rounded([[7.5, 17.5], [7.5, 12]]),
    rounded([[11.5, 17.5], [11.5, 7]]),
    rounded([[15.5, 17.5], [15.5, 10]]),
    rounded([[19.5, 17.5], [19.5, 4]]),
  ],
  loop: (s, i, t) => (i ? scale(s, bounds(s).x, 17.5, 1, 1 - 0.4 * wave(t, 1.8, i * 0.17)) : s),
};
