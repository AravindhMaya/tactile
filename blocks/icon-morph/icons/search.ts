import { arc, move, rounded } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const search: Icon = {
  name: "Search",
  strokes: [
    arc(10, 10, 7),
    rounded([[17.2, 17.2], [21.5, 21.5]]),
    arc(10, 10, 3.5, Math.PI, Math.PI / 2),
  ],
  loop: (s, _, t) => move(s, 0.9 * Math.sin(t * Math.PI), (0.9 * (Math.cos(t * Math.PI) - 1)) / 2),
};
