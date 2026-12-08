"use client";

import { useEffect, useRef } from "react";
import { Check, ChevronDown } from "lucide-react";
import { SCOPE_SHORT, scopeLong } from "./logic";
import { ui } from "./styles";
import type { Scope } from "./types";

interface Props {
  scopes: Scope[];
  value: Scope;
  covers?: string;
  onChange: (scope: Scope) => void;
}

export function ScopeSwitch({ scopes, value, covers, onChange }: Props) {
  return (
    <div role="group" aria-label="How long to allow" className="flex rounded-full bg-(--a-soft) p-0.5">
      {scopes.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={s === value}
          title={scopeLong(s, covers)}
          onClick={() => onChange(s)}
          className={`h-8 flex-1 cursor-pointer rounded-full text-[13px] font-medium ${ui.focus} ${s === value ? "bg-(--a-card)" : ui.muted}`}
        >
          {SCOPE_SHORT[s]}
        </button>
      ))}
    </div>
  );
}

export function ScopeMenuButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-label="More ways to allow"
      aria-haspopup="menu"
      aria-expanded={open}
      onClick={onToggle}
      className={`${ui.primary} !rounded-l-md !px-3`}
    >
      <ChevronDown size={16} aria-hidden />
    </button>
  );
}

/** Sits in the page flow, so it is never clipped by the card or a scrolling parent. */
export function ScopeMenu({ scopes, value, covers, onChange, onClose }: Props & { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, []);
  return (
    <div
      ref={ref}
      role="menu"
      aria-label="How long to allow"
      className="ml-auto w-full rounded-2xl bg-(--a-soft) p-1 @md:w-fit @md:min-w-[200px] @md:max-w-full"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const els = [...(ref.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? [])];
        const at = els.indexOf(document.activeElement as HTMLElement);
        els[(at + (e.key === "ArrowDown" ? 1 : -1) + els.length) % els.length]?.focus();
      }}
    >
      {scopes.map((s) => (
        <button
          key={s}
          type="button"
          role="menuitemradio"
          aria-checked={s === value}
          onClick={() => onChange(s)}
          className={`flex min-h-10 w-full cursor-pointer items-center justify-between gap-4 rounded-xl px-2.5 text-left text-[13px] @md:min-h-8 ${ui.focus} ${s === value ? "bg-(--a-card)" : "hover:bg-(--a-card)"}`}
        >
          <span className="min-w-0 break-words">{scopeLong(s, covers)}</span>
          {s === value && <Check size={14} aria-hidden className="shrink-0" />}
        </button>
      ))}
    </div>
  );
}
