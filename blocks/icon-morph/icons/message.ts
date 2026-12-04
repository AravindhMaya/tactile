import { rounded, typing } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const message: Icon = {
  name: "Message",
  strokes: [
    rounded([[12, 3], [21.5, 3], [21.5, 17], [10, 17], [5, 21.5], [5, 17], [2.5, 17], [2.5, 3], [12, 3]], 2, true),
    rounded([[7, 8], [17, 8]]),
    rounded([[7, 12], [13, 12]]),
  ],
  loop: (s, i, t) => (i ? typing(s, t, i) : s),
};
