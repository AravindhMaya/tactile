"use client";

import Tether from "./Tether";
import Trails from "./Trails";
import { toForm, toSize, toSpeed, type LoaderForm } from "./limits";
import type { TetherSwing } from "./tether";
import type { TrailShape } from "./trails";
import "./loader.css";

export interface LoaderProps {
  /** chase: dots circle a loop. tumble: the loop also turns a quarter at a time. tether: dots swing on threads from a still centre. */
  form?: LoaderForm;
  /** Tether only: how the dots swing. sweep and tripod keep a pattern, free wanders. */
  swing?: TetherSwing;
  /** A bright swell runs along each thread. Chase and tumble only. Default: on. */
  pulse?: boolean;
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

/** Dots in 3D with fading threads: chasing round a loop, tumbling in quarter turns, or swinging from a still centre. */
export default function Loader({ form, swing, pulse, shape, dots, size, speed, tail, tone = "accent", lead, sizes, label, className = "" }: LoaderProps) {
  const text = typeof label === "string" && label.trim() ? label : "";
  const accent = typeof lead === "string" && lead ? lead : LEAD;
  const kind = toForm(form);
  const side = Math.round(toSize(size) * 1.5);
  const colour = tone === "ink" ? "currentColor" : accent;
  return (
    <div role="status" aria-label={text || "Loading"} className={`ld ${className}`}>
      <div aria-hidden="true">
        {kind === "tether" ? (
          <Tether swing={swing} dots={dots} side={side} seconds={toSpeed(speed)} lead={colour} sizes={sizes} />
        ) : (
          <Trails shape={shape} motion={kind === "tumble" ? "tumble" : "chase"} pulse={pulse} dots={dots} side={side} seconds={toSpeed(speed)} tail={tail} lead={colour} sizes={sizes} />
        )}
      </div>
      {text && <span className="ld-label">{text}</span>}
    </div>
  );
}
