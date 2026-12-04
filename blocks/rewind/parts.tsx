"use client";

import { type CSSProperties, type ReactNode } from "react";
import { type RewindMode, type RewindMessage, type RewindRuler } from "./data";

/* ───────────────────────── theme ───────────────────────── */

const PALETTE = {
  light: { page: "#ffffff", ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1", muted: "#8a8b8f" },
  dark: { page: "#0f1011", ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f", muted: "#808287" },
} as const;

export function tokens(fill?: "light" | "dark"): CSSProperties {
  const out: Record<string, string> = {};
  (Object.keys(PALETTE.light) as Array<keyof typeof PALETTE.light>).forEach((k) => {
    out[`--s-${k}`] = fill ? PALETTE[fill][k] : `var(--tactile-${k}, ${PALETTE.light[k]})`;
  });
  return out as CSSProperties;
}

/** Soft lift for floating cards. light-dark() follows the colour-scheme of the nearest data-theme. */
export const SHADOW = "shadow-[0_10px_24px_-10px_light-dark(rgba(0,0,0,0.16),rgba(0,0,0,0.65)),0_1px_2px_light-dark(rgba(0,0,0,0.06),rgba(0,0,0,0.3))]";

/* ───────────────────────── helpers ───────────────────────── */

export interface Msg extends RewindMessage {
  id: number;
}
/** The conversation, and the message you are on. Later ones are set aside until you send something new. */
export interface Path {
  all: Msg[];
  pos: number;
}

export const PAD = 26;
export const EASE = [0.2, 0.8, 0.2, 1] as const;
export const VIEWS: { id: RewindMode; label: string }[] = [
  { id: "messages", label: "All prompts" },
  { id: "checkpoints", label: "Key moments" },
  { id: "both", label: "Both" },
];

export const RULERS: { id: RewindRuler; label: string }[] = [
  { id: "scrub", label: "Scrub" },
  { id: "trim", label: "Trim" },
];

export const start = (list: ReadonlyArray<RewindMessage>): Path => ({ all: list.map((m, i) => ({ ...m, id: i + 1 })), pos: list.length });

/** Three to seven words of a message, without code, markdown or polite openers. */
export function snippet(m: RewindMessage) {
  const who = m.role === "user" ? "You" : "AI";
  if (m.preview) return `${who}: ${m.preview}`;
  const plain = m.text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[*_`#>]/g, "")
    .replace(/^\s*(can you|could you|would you|please)\s+/i, "")
    .trim();
  const words = plain.split(/\s+/);
  const cut = words.slice(0, 7).join(" ");
  const out = cut.charAt(0).toUpperCase() + cut.slice(1);
  return `${who}: ${words.length > 7 ? `${out.replace(/[,.;:?!]$/, "")}…` : out}`;
}

export function cannedReply(text: string, n: number) {
  return /japan|kyoto|osaka/i.test(text)
    ? "Japan works too. For food first, I would split it: 3 nights in Osaka, then 2 in Kyoto."
    : `Got it. Continuing from message ${n}.`;
}

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex w-fit gap-0.5 rounded-full bg-(--s-soft) p-0.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`h-8 cursor-pointer rounded-full px-3.5 text-[13px] font-medium outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 ${value === o.id ? "bg-(--s-card) text-(--s-ink)" : "text-current/55 hover:text-(--s-ink)"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function IconButton({ label, tip, disabled, onClick, children }: { label: string; tip: boolean; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled}
      onClick={() => !disabled && onClick()}
      className={`group/tip relative grid size-8 place-items-center rounded-full bg-(--s-soft) outline-offset-2 outline-(--s-ink) transition-[color,scale] focus-visible:outline-2 ${
        disabled ? "cursor-default text-(--s-muted) opacity-55" : "cursor-pointer text-(--s-ink) active:scale-90"
      }`}
    >
      {children}
      {tip && (
      <span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 rounded-full bg-(--s-ink) px-2.5 py-1 text-xs whitespace-nowrap text-(--s-card) opacity-0 transition-[opacity,translate] group-hover/tip:translate-y-0 group-hover/tip:opacity-100 group-focus-visible/tip:translate-y-0 group-focus-visible/tip:opacity-100">
        {label}
      </span>
      )}
    </button>
  );
}
