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

/** Segmented pixel loading bar with a "thinking" fill sweeping along it. */
export function LoadingBar({ w, h, sweep }: { w: number; h: number; sweep: number }) {
  const flat = w >= h;
  const n = Math.floor((flat ? w : h) / 6);
  const lit = Math.floor(sweep * n);
  return (
    <g shapeRendering="crispEdges">
      {Array.from({ length: n }, (_, i) => {
        const on = i === lit || i === lit - 1;
        return (
          <rect key={i} x={flat ? (i * w) / n : 0} y={flat ? 0 : h - ((i + 1) * h) / n} width={flat ? w / n - 2 : w} height={flat ? h : h / n - 2}
            fill={on ? ORANGE : undefined} className={on ? undefined : "fill-tactile-muted"} />
        );
      })}
    </g>
  );
}
