import { box, rounded, typing } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const calendar: Icon = {
  name: "Calendar",
  strokes: [
    box(2.5, 3.5, 21.5, 21.5, 4),
    rounded([[6.5, 8.5], [17.5, 8.5]]),
    rounded([[6.5, 13], [10, 13]]),
    rounded([[14, 16.5], [17.5, 16.5]]),
  ],
  loop: (s, i, t) => (i ? typing(s, t, i) : s),
};
