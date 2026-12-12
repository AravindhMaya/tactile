"use client";

import type { CSSProperties } from "react";
import { ARC, ARC_HEIGHT, BOX, ORBIT, ORBIT_RADIUS, toForm, toSize, toSpeed, type LoaderForm } from "./forms";
import "./loader.css";

export interface LoaderProps {
  /** "arc" is three dots on a shallow arch; "orbit" is a tapering trail. */
  form?: LoaderForm;
  /** Width of the loader box in px, 16 to 160. */
  size?: number;
  /** Seconds for one loop, 0.4 to 6. */
  speed?: number;
  /** "accent" is Claude-style clay; "ink" follows the text colour. */
  tone?: "accent" | "ink";
  /** Words shown under the dots. Also what a screen reader hears. */
  label?: string;
  className?: string;
}

type Vars = CSSProperties & Record<`--ld-${string}`, string | number>;

export default function Loader({ form, size, speed, tone = "accent", label, className = "" }: LoaderProps) {
  const kind = toForm(form);
  const u = toSize(size) / BOX;
  const text = typeof label === "string" && label.trim() ? label : "";
  const box: Vars = kind === "arc" ? { width: BOX * u, height: ARC_HEIGHT * u } : { width: BOX * u, height: BOX * u };
  const root: Vars = { "--ld-u": `${u}px`, "--ld-t": `${toSpeed(speed)}s` };

  return (
    <div role="status" aria-label={text || "Loading"} data-tone={tone === "ink" ? "ink" : "accent"} className={`ld ld-${kind} ${className}`} style={root}>
      <div className="ld-box" style={box} aria-hidden="true">
        {kind === "arc"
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
