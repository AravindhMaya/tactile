"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { SCOPE_SHORT, scopeLong } from "./logic";
import { ui } from "./styles";
import type { CheckPosition, Scope } from "./types";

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
          className={`h-10 flex-1 @md:h-8 cursor-pointer rounded-full text-[13px] font-medium ${ui.focus} ${s === value ? "bg-(--a-card)" : ui.muted}`}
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

/** Is there too little room under the menu, in the window or a parent that clips? */
function overflowsBelow(el: HTMLElement): boolean {
  let limit = window.innerHeight;
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (getComputedStyle(p).overflowY !== "visible") limit = Math.min(limit, p.getBoundingClientRect().bottom);
  }
  return el.getBoundingClientRect().bottom > limit;
}

/** Floats over what follows. Opens upwards when there is no room below. */
export function ScopeMenu({ scopes, value, covers, checkPosition, onChange, onClose }: Props & { checkPosition: CheckPosition; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false);
  useLayoutEffect(() => {
    if (ref.current && overflowsBelow(ref.current)) setUp(true);
  }, []);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, []);
  return (
    <div
      ref={ref}
      role="menu"
      aria-label="How long to allow"
      data-placement={up ? "above" : "below"}
      className={`absolute right-0 z-20 w-full rounded-2xl border border-(--a-line) bg-(--a-soft) p-1 shadow-[0_10px_24px_-10px_light-dark(rgba(0,0,0,0.16),rgba(0,0,0,0.65))] @md:w-max @md:min-w-[200px] @md:max-w-[320px] ${up ? "bottom-full mb-1.5" : "top-full mt-1.5"}`}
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
          className={`flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 text-left text-[13px] @md:min-h-8 ${ui.focus} ${s === value ? "bg-(--a-card)" : "hover:bg-(--a-card)"}`}
        >
          <Check size={14} aria-hidden className={`shrink-0 ${checkPosition === "end" ? "order-last ml-auto" : ""} ${s === value ? "" : "invisible"}`} />
          <span className="min-w-0 break-words">{scopeLong(s, covers)}</span>
        </button>
      ))}
    </div>
  );
}
