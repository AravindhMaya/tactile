"use client";

import { useEffect, useState } from "react";
import IconMorph, { COLORS, type IconMorphProps } from "./IconMorph";
import { staticSvg } from "./svg";
import * as I from "./icons";
import type { Icon } from "./types";

export interface IconMorphBlockProps extends Omit<IconMorphProps, "icon" | "colors" | "faded" | "speed" | "glow" | "strokeWidth" | "label" | "replay"> {
  strokeWidth?: number;
  /** Percent. */
  faded?: number;
  /** Percent. */
  speed?: number;
  /** Percent. */
  glow?: number;
  color1?: string;
  color2?: string;
  color3?: string;
  fill?: "light" | "dark";
  /** Hide the pickers. */
  compact?: boolean;
}

const SETS: Record<number, Icon[]> = {
  3: [I.search, I.terminal, I.done, I.message],
  4: [I.document, I.image, I.calendar],
  5: [I.buildLog, I.reading, I.chart],
  6: [I.apps, I.levels, I.report],
};

export default function IconMorphBlock({
  size = 96, fill = "light", compact = false, className = "", strokeWidth = 1.5, faded = 50, speed = 100, glow = 0,
  color1 = COLORS[0], color2 = COLORS[1], color3 = COLORS[2], effect = "mono", cap = "round", line = "solid", angle = 45, ...motion
}: IconMorphBlockProps) {
  const [count, setCount] = useState(3);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [replay, setReplay] = useState(0);
  const [copied, setCopied] = useState("");
  const set = SETS[count]!;
  const icon = set[index % set.length]!;

  useEffect(() => {
    if (held) return;
    const id = window.setInterval(() => setIndex((i) => i + 1), 260000 / speed);
    return () => window.clearInterval(id);
  }, [held, speed]);

  const look = { strokeWidth, cap, line, angle, effect, colors: [color1, color2, color3] as [string, string, string], faded: faded / 100 };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(staticSvg(icon, look));
      setCopied(`${icon.name} copied`);
    } catch {
      setCopied("Copy was blocked");
    }
    window.setTimeout(() => setCopied(""), 1800);
  };

  const track = "flex w-fit max-w-full flex-wrap justify-center gap-0.5 rounded-[18px] bg-tactile-soft p-0.5";
  const chip = (on: boolean) =>
    `h-8 cursor-pointer rounded-full px-3.5 text-[13px] font-medium outline-offset-2 outline-tactile-ink transition-colors focus-visible:outline-2 ${on ? "bg-tactile-card text-tactile-ink" : "text-tactile-muted hover:text-tactile-ink"}`;

  return (
    <div data-theme={fill} className={`flex w-full flex-col items-center text-tactile-ink ${compact ? "" : "self-stretch"} ${className}`}>
      <div className={compact ? "" : "flex flex-1 items-center"}>
        <div className="grid place-items-center rounded-[32px] border border-tactile-line bg-tactile-card p-8">
          <IconMorph {...motion} {...look} icon={icon} size={size} speed={speed / 100} glow={glow / 100} replay={replay} label={icon.name} />
        </div>
      </div>
      {!compact && (
        <div className="mt-4 flex items-center gap-2">
          <button type="button" onClick={copy} className={`${chip(false)} border border-tactile-line`}>Copy SVG</button>
          <button type="button" onClick={() => setReplay((n) => n + 1)} className={`${chip(false)} border border-tactile-line`}>Replay draw</button>
          <span role="status" className="sr-only">{copied}</span>
          {copied && <span aria-hidden="true" className="text-xs text-tactile-muted">{copied}</span>}
        </div>
      )}
      {!compact && (
        <div className="mt-auto flex flex-col items-center gap-2 pt-14">
          <div role="group" aria-label="Stroke count" className={track}>
            {Object.keys(SETS).map(Number).map((n) => (
              <button key={n} type="button" aria-pressed={n === count} className={chip(n === count)} onClick={() => { setCount(n); setIndex(0); }}>
                {n} strokes
              </button>
            ))}
          </div>
          <div role="group" aria-label="Icon" className={track}>
            <button type="button" aria-pressed={!held} className={chip(!held)} onClick={() => setHeld(false)}>Auto</button>
            {set.map((item, i) => (
              <button key={item.name} type="button" aria-pressed={held && item === icon} className={chip(held && item === icon)} onClick={() => { setIndex(i); setHeld(true); }}>
                {item.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
