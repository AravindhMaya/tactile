import { arc, box, pulse, rounded, typing } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const image: Icon = {
  name: "Image",
  strokes: [
    box(2.5, 2.5, 21.5, 21.5, 4),
    rounded([[6, 17.5], [10.5, 12.5], [13.5, 15.5], [15.5, 13.5], [18, 16.5]]),
    arc(8, 8, 2),
    rounded([[13.5, 7.5], [17.5, 7.5]]),
  ],
  loop: (s, i, t) => (i === 1 ? pulse(s, t, 0, 0.08, 2.4) : i === 2 ? pulse(s, t, 0, 0.3) : i === 3 ? typing(s, t, 0) : s),
};
