"use client";

import { Mic, Volume2 } from "lucide-react";
import { accentOf, iconOf, pillScale, clamp01 } from "./levels";
import { useVoice } from "./VoiceEdge";

const BAR_WEIGHTS = [0.8, 1, 0.7] as const;

/** The mic button's face. It breathes while idle and swaps its icon with the state. Pass onClick to make it a button. */
export default function VoicePill({ onClick, label = "Voice mode", className = "" }: { onClick?: () => void; label?: string; className?: string }) {
  const { state, level, still } = useVoice();
  const accent = accentOf(state);
  const color = accent === "muted" ? "var(--s-muted)" : `var(--ve-${accent})`;
  const icon = iconOf(state);
  const l = clamp01(level);
  const face = (
    <>
      {state === "idle" && !still && <span aria-hidden className="ve-breathe absolute inset-0 rounded-full" style={{ boxShadow: `0 0 0 1.5px ${color}` }} />}
      <span aria-hidden className="relative grid size-full place-items-center rounded-full" style={{ color, background: `color-mix(in oklab, ${color} 16%, transparent)`, boxShadow: `inset 0 0 0 1.5px color-mix(in oklab, ${color} 55%, transparent)` }}>
        {icon === "mic" && <Mic size={18} />}
        {icon === "speaker" && <Volume2 size={18} />}
        {icon === "bars" && (
          <span className="flex h-5 items-center gap-[3px]">
            {BAR_WEIGHTS.map((w, i) => (
              <span key={i} className="w-[3px] rounded-full bg-current" style={{ height: `${state === "ending" ? 4 : 4 + 14 * l * w}px`, transition: still ? "none" : "height 120ms linear" }} />
            ))}
          </span>
        )}
        {icon === "dots" && (
          <span className="flex items-center gap-[3px]">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`size-1 rounded-full bg-current ${still ? "" : "ve-dot"}`} style={{ animationDelay: `${i * 0.16}s` }} />
            ))}
          </span>
        )}
      </span>
    </>
  );
  const common = { className: `relative size-10 shrink-0 rounded-full ${className}`, style: { transform: `scale(${pillScale(state, level)})`, transition: still ? "none" : "transform 120ms linear" } };
  return onClick ? (
    <button type="button" aria-label={label} onClick={onClick} {...common} className={`${common.className} cursor-pointer outline-offset-2 outline-(--s-ink) focus-visible:outline-2`}>
      {face}
    </button>
  ) : (
    <span role="img" aria-label={label} {...common}>
      {face}
    </span>
  );
}
