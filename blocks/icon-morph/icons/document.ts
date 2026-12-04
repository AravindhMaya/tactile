import { box, rounded, typing } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const document: Icon = {
  name: "Document",
  strokes: [
    box(4, 2, 20, 22, 3.5),
    rounded([[8, 7], [16, 7]]),
    rounded([[8, 12], [16, 12]]),
    rounded([[8, 17], [13, 17]]),
  ],
  loop: (s, i, t) => (i ? typing(s, t, i) : s),
};
