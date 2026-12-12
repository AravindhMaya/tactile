"use client";

import Trails from "./Trails";
import { toSize, toSpeed } from "./limits";
import type { TrailShape } from "./trails";
import "./loader.css";

export interface LoaderProps {
  /** The loop the dots follow: a ring with a ripple, three soft waves, or a saddle with two bends. */
  shape?: TrailShape;
  /** How many dots, 2 to 5. */
  dots?: number;
  /** Width of the loader in px, 16 to 160. The canvas is 1.5 times this, to leave room for the trails. */
  size?: number;
  /** Seconds for one loop, 0.4 to 6. */
  speed?: number;
  /** Trail length as a share of one lap, 10 to 60. */
  tail?: number;
  /** "accent" tints the lead dot; "ink" uses only the text colour. */
  tone?: "accent" | "ink";
  /** The accent colour. */
  lead?: string;
  /** A size multiplier per dot, 0.3 to 3. */
  sizes?: number[];
  /** Words shown under the dots. Also what a screen reader hears. */
  label?: string;
  className?: string;
}

const LEAD = "#7b86ff";

/** Dots chase round a 3D loop, each dragging a fading thread. Near is larger and brighter. */
export default function Loader({ shape, dots, size, speed, tail, tone = "accent", lead, sizes, label, className = "" }: LoaderProps) {
  const text = typeof label === "string" && label.trim() ? label : "";
  const accent = typeof lead === "string" && lead ? lead : LEAD;
  return (
    <div role="status" aria-label={text || "Loading"} className={`ld ${className}`}>
      <div aria-hidden="true">
        <Trails shape={shape} dots={dots} side={Math.round(toSize(size) * 1.5)} seconds={toSpeed(speed)} tail={tail} lead={tone === "ink" ? "currentColor" : accent} sizes={sizes} />
      </div>
      {text && <span className="ld-label">{text}</span>}
    </div>
  );
}
