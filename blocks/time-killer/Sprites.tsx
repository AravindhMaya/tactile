// Pixel art for Time Killer. `frame` flips between 0 and 1; reduced motion keeps it at 0.
export type Pose = "idle" | "run" | "jump" | "fly" | "fall" | "crash";

const px = (x: number, y: number, w = 1, h = 1) => `M${x} ${y}h${w}v${h}h${-w}z`;
export const ORANGE = "#d46b51";

/** Pip: a round ember with a sprout, two little wings and two feet, on a 14×14 grid. */
export function Pip({ pose, frame, blink }: { pose: Pose; frame: number; blink: boolean }) {
  const bob = pose === "run" ? frame : 0;
  const body = px(5, 2, 4) + px(4, 3, 6) + px(3, 4, 8, 6) + px(4, 10, 6);
  const sprout = pose === "run" && frame ? px(6, 0) + px(7, 1) : px(7, 0) + px(7, 1) + px(8, 0);
  const wingY = pose === "fly" ? 4 + frame : pose === "fall" ? 5 : 7;
  const span = pose === "fall" ? 3 : 2;
  const wings = px(3 - span, wingY, span) + px(11, wingY, span);
  const feet =
    pose === "run" ? (frame ? px(4, 11, 2, 2) + px(8, 11, 2) : px(4, 11, 2) + px(8, 11, 2, 2))
    : pose === "jump" || pose === "fly" ? px(4, 11, 2) + px(8, 11, 2)
    : px(4, 11, 2, 2) + px(8, 11, 2, 2);
  const eyes =
    pose === "crash" ? [4, 8].map((x) => px(x, 5) + px(x + 2, 5) + px(x + 1, 6) + px(x, 7) + px(x + 2, 7)).join("")
    : blink ? px(5, 6) + px(9, 6) : px(5, 5, 1, 2) + px(9, 5, 1, 2);
  return (
    <g shapeRendering="crispEdges" transform={pose === "fly" ? "rotate(8 7 8)" : undefined}>
      <path fill={ORANGE} d={feet} />
      <g transform={`translate(0 ${bob * 0.5})`}>
        <path fill={ORANGE} d={body + sprout + wings} />
        <path fill="#2a1712" d={eyes} />
      </g>
    </g>
  );
}

/** 18×18 grey ghost with a rippling three-scallop hem. */
export function Ghost({ frame }: { frame: number }) {
  const hem = frame ? px(1, 15, 2, 2) + px(5, 15, 3, 2) + px(10, 15, 3, 2) + px(15, 15, 2, 2) : px(2, 15, 3, 2) + px(7.5, 15, 3, 2) + px(13, 15, 3, 2);
  return (
    <g shapeRendering="crispEdges">
      <path className="fill-tactile-muted" d={px(6, 1, 6) + px(4, 2, 10) + px(2, 4, 14, 2) + px(1, 6, 16, 9) + px(3, 3, 12) + hem} />
      <path className="fill-tactile-card" d={px(5, 7, 2, 3) + px(11, 7, 2, 3)} />
    </g>
  );
}

/** Dashed bar: whole 4px blocks with 2px gaps, filling its full length, with a "thinking" sweep. */
export function LoadingBar({ w, h, sweep }: { w: number; h: number; sweep: number }) {
  const n = Math.floor((w + 2) / 6);
  const lit = Math.floor(sweep * n);
  return (
    <g shapeRendering="crispEdges">
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={i * 6} y={0} width={4} height={h} fill={i === lit ? ORANGE : undefined} className={i === lit ? undefined : "fill-tactile-muted"} />
      ))}
    </g>
  );
}

// Pixel art on a 2px grid. "X" is the main colour, "o" the accent.
const POST = ["XXXXXX", "XXXXXX", ".XXXX.", ".XXXX.", ".XooX.", ".XXXX.", ".XXXX.", ".XXXX.", ".XooX.", ".XXXX.", ".XXXX.", ".XXXX.", "XXXXXX", "XXXXXX"];
const COIN = [
  [".XXX.", "XXoXX", "XXoXX", "XXoXX", ".XXX."],
  ["..X..", ".XXX.", ".XXX.", ".XXX.", "..X.."],
  ["..X..", "..X..", "..X..", "..X..", "..X.."],
  ["..X..", ".XXX.", ".XXX.", ".XXX.", "..X.."],
];
/** One path for every cell of `map` that matches `mark`. */
const cells = (map: string[], mark: string) =>
  map.flatMap((row, j) => [...row].map((c, i) => (c === mark ? px(i * 2, j * 2, 2, 2) : ""))).join("");

export function Post() {
  return (
    <g shapeRendering="crispEdges">
      <path className="fill-tactile-muted" d={cells(POST, "X")} />
      <path fill={ORANGE} d={cells(POST, "o")} />
    </g>
  );
}

export function Coin({ frame }: { frame: number }) {
  const map = COIN[frame % COIN.length]!;
  return (
    <g shapeRendering="crispEdges">
      <path fill={ORANGE} d={cells(map, "X")} />
      <path fill="#f3b9a5" d={cells(map, "o")} />
    </g>
  );
}

/** Two end nodes with a flickering beam between them. */
export function Zap({ w, h, frame }: { w: number; h: number; frame: number }) {
  const upright = h > w;
  const beam = Array.from({ length: Math.max(0, Math.ceil(((upright ? h : w) - 20) / 2)) }, (_, i) => {
    const off = [-2, 0, 2, 0][(i + frame) % 4]!;
    return upright ? px(4 + off, 10 + i * 2, 2, 2) : px(10 + i * 2, 4 + off, 2, 2);
  }).join("");
  const nodes: [number, number][] = [[0, 0], upright ? [0, h - 10] : [w - 10, 0]];
  return (
    <g shapeRendering="crispEdges">
      <path fill={ORANGE} d={beam} />
      {nodes.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path className="fill-tactile-muted" d={px(2, 0, 6, 2) + px(0, 2, 10, 6) + px(2, 8, 6, 2)} />
          <path fill={ORANGE} d={px(4, 4, 2, 2)} />
        </g>
      ))}
    </g>
  );
}

// 3x5 digits for the score, 5x5 letters for "GAME OVER".
const GLYPHS: Record<string, string> = {
  0: "111 101 101 101 111", 1: "010 110 010 010 111", 2: "111 001 111 100 111", 3: "111 001 111 001 111", 4: "101 101 111 001 001",
  5: "111 100 111 001 111", 6: "111 100 111 101 111", 7: "111 001 001 001 001", 8: "111 101 111 101 111", 9: "111 101 111 001 111",
  H: "101 101 111 101 101", I: "111 010 010 010 111",
};
const WIDE: Record<string, string> = {
  G: "01110 10000 10111 10001 01110", A: "01110 10001 11111 10001 10001", M: "10001 11011 10101 10001 10001",
  E: "11111 10000 11110 10000 11111", O: "01110 10001 10001 10001 01110", V: "10001 10001 10001 01010 00100",
  R: "11110 10001 11110 10010 10001",
};
const glyph = (rows: string, x: number) =>
  rows.split(" ").map((row, j) => [...row].map((b, i) => (b === "1" ? px(x + i * 2, j * 2, 2, 2) : "")).join("")).join("");

export function PixelDigits({ text, className }: { text: string; className?: string }) {
  return (
    <svg width={text.length * 8 - 2} height={10} shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <path fill="currentColor" d={[...text].map((c, n) => (GLYPHS[c] ? glyph(GLYPHS[c], n * 8) : "")).join("")} />
    </svg>
  );
}

/** Small, quiet pixel lettering, 106px wide. */
export function GameOver() {
  let x = 0;
  const d = [..."GAME OVER"].map((c) => {
    if (c === " ") { x += 8; return ""; }
    const path = glyph(WIDE[c]!, x);
    x += 12;
    return path;
  }).join("");
  return <path className="fill-tactile-muted" shapeRendering="crispEdges" d={d} />;
}
