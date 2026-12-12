"use client";

import { useRef, type KeyboardEvent } from "react";
import { Check } from "lucide-react";
import { ui } from "./styles";
import type { ForkOption } from "./types";

const ROW = "flex min-h-12 w-full min-w-0 items-center gap-3 border-t border-(--f-line) px-1 py-2 text-left transition-colors motion-reduce:transition-none";

/** The round or square mark at the left of a row. */
function Mark({ on, square }: { on: boolean; square?: boolean }) {
  return (
    <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center border-[1.5px] transition-colors motion-reduce:transition-none ${square ? "rounded-md" : "rounded-full"} ${on ? "border-(--f-ink) bg-(--f-ink) text-(--f-card)" : "border-current/40"}`}>
      {on && <Check size={13} strokeWidth={3} />}
    </span>
  );
}

interface ListProps {
  options: ForkOption[];
  selected: string[];
  recommended: string[];
  multiple: boolean;
  /** Names the group for screen readers. */
  label: string;
  onToggle: (id: string) => void;
}

/** One list for both formats: a radio group for one, a checkbox group for many. */
export function OptionList({ options, selected, recommended, multiple, label, onToggle }: ListProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusable = selected.length > 0 ? options.findIndex((o) => selected.includes(o.id)) : 0;

  /** Arrow keys move the choice, as in any radio group. */
  const onKey = (e: KeyboardEvent, at: number) => {
    if (multiple) return;
    const to = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: options.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + options.length) % options.length;
    const id = options[next]?.id;
    if (id !== undefined) onToggle(id);
    refs.current[next]?.focus();
  };

  return (
    <div role={multiple ? "group" : "radiogroup"} aria-label={label} className="flex flex-col gap-1.5">
      {options.map((o, i) => {
        const on = selected.includes(o.id);
        return (
          <button
            key={o.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role={multiple ? "checkbox" : "radio"}
            aria-checked={on}
            tabIndex={multiple || i === focusable ? 0 : -1}
            onClick={() => onToggle(o.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={`${ROW} cursor-pointer rounded-lg hover:bg-(--f-soft) ${ui.focus}`}
          >
            <Mark on={on} square={multiple} />
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <span className={`text-sm ${on ? "font-medium" : ""}`}>{o.label}</span>
              {recommended.includes(o.id) && <span className="ml-1.5 text-[11px] text-current/60">Recommended</span>}
              {o.effect && <span className="mt-0.5 block text-xs text-current/60">{o.effect}</span>}
            </span>
            {o.detail && <span className="max-w-[40%] shrink-0 text-[13px] tabular-nums text-current/60 [overflow-wrap:anywhere]">{o.detail}</span>}
          </button>
        );
      })}
    </div>
  );
}

interface FieldProps {
  value: string;
  onChange: (v: string) => void;
  onEnter: () => void;
  placeholder: string;
  label: string;
  /** Lit when the typed text is the answer. */
  on: boolean;
  square?: boolean;
  /** The whole answer is this field (a text question), so no mark is drawn. */
  bare?: boolean;
}

/** The type-your-own row, or the only field of a text question. */
export function Field({ value, onChange, onEnter, placeholder, label, on, square, bare }: FieldProps) {
  return (
    <label className={`${ROW} cursor-text rounded-lg focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--f-ink) ${bare ? "rounded-xl border border-(--f-line) bg-(--f-card) px-3" : ""}`}>
      {!bare && <Mark on={on} square={square} />}
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onEnter();
          }
        }}
        className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-current/50"
      />
    </label>
  );
}

interface ChipsProps {
  options: ForkOption[];
  selected: string[];
  recommended: string[];
  label: string;
  pressing?: boolean;
  onPick: (id: string) => void;
  onOwn: () => void;
  ownLabel: string;
}

/** Short options as pills. Choosing one sends it, so the highlighted one is the fast path. */
export function Chips({ options, selected, recommended, label, pressing, onPick, onOwn, ownLabel }: ChipsProps) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = selected.includes(o.id);
        return (
          <button key={o.id} type="button" aria-pressed={on} data-pressed={on && pressing ? "true" : undefined} onClick={() => onPick(o.id)} className={`${ui.chip} ${on ? ui.chipOn : ""} data-[pressed=true]:scale-[0.96]`}>
            <span className="[overflow-wrap:anywhere]">{o.label}</span>
            {recommended.includes(o.id) && <span className="text-[11px] opacity-70">Recommended</span>}
          </button>
        );
      })}
      <button type="button" onClick={onOwn} className={ui.chip}>
        {ownLabel}
      </button>
    </div>
  );
}
