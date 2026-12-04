import { box, rounded, typing } from "../geometry.ts";
import type { Icon } from "../types.ts";

export const report: Icon = {
  name: "Report",
  strokes: [
    box(3, 1.5, 21, 22.5, 4),
    ...([[6, 17], [9.25, 15], [12.5, 17], [15.75, 13], [19, 11]] as const).map(([y, x]) => rounded([[7, y], [x, y]])),
  ],
  loop: (s, i, t) => (i ? typing(s, t, i) : s),
};
