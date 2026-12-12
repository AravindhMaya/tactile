"use client";

import type { CSSProperties } from "react";
import { ARC, ARC_HEIGHT, BOX, ORBIT, ORBIT_RADIUS, toForm, toSize, toSpeed, type LoaderForm } from "./forms";
import Trails from "./Trails";
import type { TrailShape } from "./trails";
import "./loader.css";

export interface LoaderProps {
  /** "arc" is three dots on a shallow arch, "orbit" a tapering trail, "trails" dots chasing round a 3D loop. */
  form?: LoaderForm;
  /** Width of the loader box in px, 16 to 160. Trails need room, so their canvas is 1.5 times this. */
  size?: number;
  /** Seconds for one loop, 0.4 to 6. */
  speed?: number;
  /** "accent" tints the lead; "ink" follows the text colour only. */
  tone?: "accent" | "ink";
  /** The accent colour. Clay for arc and orbit, a cool violet for trails. */
  lead?: string;
  /** Trails only: the loop the dots follow. */
  shape?: TrailShape;
  /** Trails only: how many dots, 2 to 5. */
  dots?: number;
  /** Trails only: trail length as a share of one lap, 10 to 60. */
  tail?: number;
  /** Trails only: a size multiplier per dot, 0.3 to 3. */
  sizes?: number[];
  /** Words shown under the dots. Also what a screen reader hears. */
  label?: string;
  className?: string;
}

const TRAILS_LEAD = "#7b86ff";

type Vars = CSSProperties & Record<`--ld-${string}`, string | number>;

export default function Loader({ form, size, speed, tone = "accent", lead, shape, dots, tail, sizes, label, className = "" }: LoaderProps) {
  const kind = toForm(form);
  const u = toSize(size) / BOX;
  const text = typeof label === "string" && label.trim() ? label : "";
  const box: Vars = kind === "arc" ? { width: BOX * u, height: ARC_HEIGHT * u } : { width: BOX * u, height: BOX * u };
  const accent = typeof lead === "string" && lead ? lead : undefined;
  const root: Vars = { "--ld-u": `${u}px`, "--ld-t": `${toSpeed(speed)}s`, ...(accent ? { "--ld-lead": accent } : {}) };

  return (
    <div role="status" aria-label={text || "Loading"} data-tone={tone === "ink" ? "ink" : "accent"} className={`ld ld-${kind} ${className}`} style={root}>
      <div className="ld-box" style={kind === "trails" ? undefined : box} aria-hidden="true">
        {kind === "trails" ? (
          <Trails shape={shape} dots={dots} side={Math.round(toSize(size) * 1.5)} seconds={toSpeed(speed)} tail={tail} lead={tone === "ink" ? "currentColor" : (accent ?? TRAILS_LEAD)} sizes={sizes} />
        ) : kind === "arc"
          ? ARC.map((d, i) => (
              <i key={i} className="ld-dot" style={{ left: d.x * u, top: d.y * u, width: d.size * u, height: d.size * u, opacity: d.opacity, "--ld-d": d.delay } as Vars} />
            ))
          : ORBIT.map((d, i) => (
              <span key={i} className="ld-arm" style={{ "--ld-d": d.delay } as Vars}>
                <i className="ld-dot" style={{ width: d.size * u, height: d.size * u, margin: (-d.size * u) / 2, transform: `translateY(${-ORBIT_RADIUS * u}px)`, opacity: d.opacity }} />
              </span>
            ))}
      </div>
      {text && <span className="ld-label">{text}</span>}
    </div>
  );
}
