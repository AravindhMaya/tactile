import { arc, pulse, rotate, rounded } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const done: Icon = {
  name: "Done",
  strokes: [
    arc(12, 12, 9.5),
    rounded([[8, 12.5], [11, 15.5], [16.5, 9.5]]),
    arc(12, 12, 6, Math.PI * 1.13, Math.PI * 0.28),
  ],
  loop: (s, i, t) => (i === 1 ? pulse(s, t, 0, 0.1) : i === 2 ? rotate(s, 0.18 * Math.sin(t * Math.PI)) : s),
};
