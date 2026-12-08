import type { KeyboardEvent, PointerEvent } from "react";

const HEIGHT = 260;
const RADIUS = 230;
/** Radians between neighbouring ticks, and ticks per label. */
const SPREAD = 0.045;
const TICKS = 4;

interface Props {
  position: number;
  last: number;
  valueText: string;
  onPointerDown: (e: PointerEvent<SVGSVGElement>) => void;
  onPointerMove: (e: PointerEvent<SVGSVGElement>) => void;
  onPointerEnd: () => void;
  onKeyDown: (e: KeyboardEvent<SVGSVGElement>) => void;
}

/** The side of a large hidden dial, standing upright. */
export default function Turner({ position, last, valueText, onPointerDown, onPointerMove, onPointerEnd, onKeyDown }: Props) {
  const at = position * TICKS;
  const first = Math.round(at) - 14;
  const point = (angle: number, r: number) => [12 + RADIUS - r * Math.cos(angle), HEIGHT / 2 + r * Math.sin(angle)] as const;

  return (
    <svg
      width={72}
      height={HEIGHT}
      viewBox={`0 0 72 ${HEIGHT}`}
      className="sr-turner"
      role="slider"
      tabIndex={0}
      aria-label="Agent state"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={Math.round(position)}
      aria-valuetext={valueText}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onKeyDown={onKeyDown}
    >
      {Array.from({ length: 29 }, (_, i) => {
        const tick = first + i;
        if (tick < 0 || tick > last * TICKS) return null;
        const angle = (tick - at) * SPREAD;
        const [x1, y1] = point(angle, RADIUS);
        const [x2, y2] = point(angle, RADIUS - (tick % TICKS ? 6 : 12));
        return <line key={tick} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" opacity={Math.max(0, 1 - Math.abs(angle) / 0.6)} />;
      })}
      <line x1={2} x2={24} y1={HEIGHT / 2} y2={HEIGHT / 2} stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}
