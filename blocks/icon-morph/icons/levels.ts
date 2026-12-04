import { pulse, rounded } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const levels: Icon = {
  name: "Levels",
  strokes: ([[9, 15], [5, 19], [8, 16], [3, 21], [7, 17], [10, 14]] as const).map(([a, b], i) => rounded([[3 + i * 3.6, a], [3 + i * 3.6, b]])),
  loop: (s, i, t) => pulse(s, t, i, 0.45, 1.2),
};
