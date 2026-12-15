"use client";

import Tether from "./Tether";
import Trails from "./Trails";
import { toForm, toSize, toSpeed, type LoaderForm } from "./limits";
import type { TetherSwing } from "./tether";
import type { TrailShape } from "./trails";
import "./loader.css";

export interface LoaderProps {
  /** chase: dots circle a loop. tether: dots swing on threads from a still centre. */
  form?: LoaderForm;
  /** Tether only: how the dots swing. sweep and tripod keep a pattern, free wanders. */
  swing?: TetherSwing;
  /** A bright swell runs along each thread. Chase only. Default: on. */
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
  /** The accent colour. */
  lead?: string;
  /** A size multiplier per dot, 0.3 to 3. */
  sizes?: number[];
  /** Words shown under the dots. Also what a screen reader hears. */
  label?: string;
  /** Sit in a line of text: dots on the left, the words beside them with a light shimmer, and a chevron, like a status line in a chat. */
  inline?: boolean;
  className?: string;
}

const LEAD = "#7b86ff";

/** Dots in 3D with fading threads: chasing round a loop or swinging from a still centre. */
export default function Loader({ form, swing, pulse, shape, dots, size, speed, tail, lead, sizes, label, inline = false, className = "" }: LoaderProps) {
  const text = typeof label === "string" && label.trim() ? label : "";
  const accent = typeof lead === "string" && lead ? lead : LEAD;
  const kind = toForm(form);
  const side = Math.round(toSize(size) * 1.5);
  return (
    <div role="status" aria-label={text || "Loading"} className={`ld ${inline ? "ld-inline" : ""} ${className}`}>
      <div aria-hidden="true">
        {kind === "tether" ? (
          <Tether swing={swing} dots={dots} side={side} seconds={toSpeed(speed)} lead={accent} sizes={sizes} />
        ) : (
          <Trails shape={shape} pulse={pulse} dots={dots} side={side} seconds={toSpeed(speed)} tail={tail} lead={accent} sizes={sizes} />
        )}
      </div>
      {text && <span className={`ld-label ${inline ? "ld-shimmer" : ""}`}>{text}</span>}
      {inline && text && (
        <svg aria-hidden="true" className="ld-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 2.5 8 6l-3.5 3.5" />
        </svg>
      )}
    </div>
  );
}
