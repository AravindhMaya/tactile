"use client";

import type { ReactNode } from "react";

/** Generic segmented control: a row of mutually exclusive buttons. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  size = "sm",
  touch = false,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  size?: "sm" | "lg";
  /** Taller on phones, for main navigation such as page tabs. */
  touch?: boolean;
}) {
  const height = size === "lg" ? "h-14" : touch ? "h-9 max-sm:h-[52px]" : "h-9";
  const pad = size === "lg" ? "px-4 sm:px-5" : "px-3 max-[380px]:px-2.5";
  return (
    <div
      role="group"
      aria-label={label}
      className={`inline-flex ${height} items-center gap-1 rounded-full bg-tick-soft p-1`}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-full items-center gap-2 whitespace-nowrap rounded-full ${pad} text-sm font-medium transition-colors ${
              active ? "bg-tick-card text-tick-ink shadow-sm" : "text-tick-muted hover:text-tick-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
