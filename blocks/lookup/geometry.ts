export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Placement {
  side: "above" | "below";
  left: number;
  width: number;
  /** Distance from the block's top edge (below) or bottom edge (above). */
  offset: number;
  maxHeight: number;
  /** Arrow centre, from the card's left edge. */
  arrow: number;
}

const WIDTH = 360;
const EDGE = 8;
const GAP = 12;
const COMFORT = 300;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Fit the card below the excerpt, or flip above when that side has more room. All values in block px. */
export function place(excerpt: Box, block: { width: number; height: number }): Placement {
  const width = Math.min(WIDTH, block.width - EDGE * 2);
  const centre = excerpt.left + excerpt.width / 2;
  const left = clamp(centre - width / 2, EDGE, block.width - width - EDGE);
  const under = block.height - (excerpt.top + excerpt.height) - GAP - EDGE;
  const over = excerpt.top - GAP - EDGE;
  const side = under >= COMFORT || under >= over ? "below" : "above";
  const edge = side === "below" ? excerpt.top + excerpt.height + GAP : block.height - excerpt.top + GAP;
  // Keep the card on screen when the excerpt scrolls out of the block.
  const offset = clamp(edge, EDGE, block.height - COMFORT / 2);
  return { side, left, width, offset, maxHeight: block.height - offset - EDGE, arrow: clamp(centre - left, 24, width - 24) };
}

/** Below this block width there is no margin for markers, so they shrink to dots on the text. */
export const GUTTER_FROM = 520;

/** Push margin markers down so notes on the same line never overlap. */
export function stack<T extends { y: number }>(spots: T[], gap = 22): T[] {
  let floor = -Infinity;
  return [...spots].sort((a, b) => a.y - b.y).map((s) => {
    const y = Math.max(s.y, floor);
    floor = y + gap;
    return { ...s, y };
  });
}

const MIN_ROOM = 240;

/** How far to lift the sheet so the on-screen keyboard does not cover it. All values in px. */
export function keyboardInset(block: { bottom: number; height: number }, visibleBottom: number) {
  return Math.max(0, Math.min(block.bottom - visibleBottom, block.height - MIN_ROOM));
}
