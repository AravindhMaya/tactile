import { box, pulse } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const apps: Icon = {
  name: "Apps",
  strokes: [5, 14].flatMap((y) => [1.5, 10, 18.5].map((x) => box(x, y, x + 4, y + 5, 1.5))),
  loop: (s, i, t) => pulse(s, t, i, 0.25),
};
