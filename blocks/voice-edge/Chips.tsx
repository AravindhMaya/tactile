"use client";

import type { ReactNode } from "react";

const chip = (on: boolean) =>
  `h-8 cursor-pointer rounded-full px-3 text-[13px] font-medium outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 ${on ? "bg-(--s-card) text-(--s-ink) shadow-sm" : "text-(--s-muted) hover:text-(--s-ink)"}`;

/** A small segmented switch, like the board's. */
export default function Chips<T extends string | boolean>({ label, value, options, onPick, bare = false, extra }: {
  label: string;
  value: T;
  options: ReadonlyArray<readonly [T, string]>;
  onPick: (v: T) => void;
  /** No visible label. */
  bare?: boolean;
  extra?: ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full flex-wrap items-center justify-center gap-0.5 rounded-[18px] bg-(--s-soft) p-1">
      {!bare && <span className="pr-1 pl-2 text-xs text-(--s-muted)">{label}</span>}
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" aria-pressed={value === v} className={chip(value === v)} onClick={() => onPick(v)}>{l}</button>
      ))}
      {extra}
    </div>
  );
}
