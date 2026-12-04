"use client";

import { useEffect, useState } from "react";
import IconMorph from "./IconMorph";
import type { Lead, Preset } from "./engine";
import * as I from "./icons";
import type { Icon } from "./types";

export interface IconMorphBlockProps {
  effect?: "mono" | "gradient";
  preset?: Preset;
  lead?: Lead;
  loop?: boolean;
  size?: number;
  fill?: "light" | "dark";
  /** Hide the pickers. */
  compact?: boolean;
  className?: string;
}

const SETS: Record<number, Icon[]> = {
  3: [I.search, I.terminal, I.done, I.message],
  4: [I.document, I.image, I.calendar],
  5: [I.buildLog, I.reading, I.chart],
  6: [I.apps, I.levels, I.report],
};

export default function IconMorphBlock({
  effect = "mono", preset = "fluid", lead = "actor", loop = true, size = 96, fill = "light", compact = false, className = "",
}: IconMorphBlockProps) {
  const [count, setCount] = useState(3);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const set = SETS[count]!;
  const icon = set[index % set.length]!;

  useEffect(() => {
    if (held) return;
    const id = window.setInterval(() => setIndex((i) => i + 1), 2600);
    return () => window.clearInterval(id);
  }, [held]);

  const track = "flex w-fit max-w-full flex-wrap justify-center gap-0.5 rounded-[18px] bg-tactile-soft p-0.5";
  const chip = (on: boolean) =>
    `h-8 cursor-pointer rounded-full px-3.5 text-[13px] font-medium outline-offset-2 outline-tactile-ink transition-colors focus-visible:outline-2 ${on ? "bg-tactile-card text-tactile-ink" : "text-tactile-muted hover:text-tactile-ink"}`;

  return (
    <div data-theme={fill} className={`flex w-full flex-col items-center text-tactile-ink ${compact ? "" : "self-stretch"} ${className}`}>
      <div className={compact ? "" : "flex flex-1 items-center"}>
        <div className="grid place-items-center rounded-[32px] border border-tactile-line bg-tactile-card p-8">
          <IconMorph icon={icon} size={size} effect={effect} preset={preset} lead={lead} loop={loop} label={icon.name} />
        </div>
      </div>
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
