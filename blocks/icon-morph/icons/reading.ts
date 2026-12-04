import { pulse, rounded } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const reading: Icon = {
  name: "Reading",
  strokes: [
    rounded([[6, 4], [10.5, 6], [10.5, 18], [6, 16], [1.5, 17], [1.5, 5], [6, 4]], 2, true),
    rounded([[18, 4], [22.5, 5], [22.5, 17], [18, 16], [13.5, 18], [13.5, 6], [18, 4]], 2, true),
    rounded([[4.8, 10.5], [7.2, 10.5]]),
    rounded([[16.8, 10.5], [19.2, 10.5]]),
    rounded([[6, 21.5], [18, 21.5]]),
  ],
  loop: (s, i, t) => (i === 2 || i === 3 ? pulse(s, t, i, 0.6) : i === 4 ? pulse(s, t, 0, 0.35, 2.4) : s),
};
