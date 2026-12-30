"use client";

import { useId, useState } from "react";
import { TURN, ui } from "./styles";
import type { CheckItem } from "./types";

interface Props {
  items: CheckItem[];
  /** "unusual" folds away what looks normal. "all" shows everything. */
  list: "unusual" | "all";
  go: string;
  blocked: boolean;
  onGo?: () => void;
  onLeaveOut?: (id: string, out: boolean) => void;
}

/** What opens at the line: the few worth a look, the rest folded, and one button. */
export function Check({ items, list, go, blocked, onGo, onLeaveOut }: Props) {
  const [open, setOpen] = useState(false);
  const rest = useId();
  const odd = list === "all" ? items : items.filter((i) => i.why);
  const usual = list === "all" ? [] : items.filter((i) => !i.why);

  return (
    <div className="pr-2 pb-2 pl-4">
      {odd.length > 0 && (
        <ul className={`m-0 list-none p-0 ${list === "all" ? "max-h-[216px] overflow-y-auto overscroll-contain" : ""}`}>
          {odd.map((item) => (
            <Row key={item.id} item={item} onLeaveOut={onLeaveOut} />
          ))}
        </ul>
      )}
      {open && (
        <ul id={rest} className="m-0 max-h-[176px] list-none overflow-y-auto overscroll-contain p-0">
          {usual.map((item) => (
            <Row key={item.id} item={item} onLeaveOut={onLeaveOut} />
          ))}
        </ul>
      )}
      <div className="flex items-center gap-1 pt-1.5">
        {usual.length > 0 ? (
          <button type="button" aria-expanded={open} aria-controls={open ? rest : undefined} onClick={() => setOpen(!open)} className={`${ui.quiet} -ml-3 min-w-0 truncate`}>
            {open ? "Hide" : "Show"} {usual.length} {odd.length ? "that look normal" : usual.length === 1 ? "item" : "items"}
          </button>
        ) : (
          <span />
        )}
        {onGo && (
          <button type="button" disabled={blocked} onClick={onGo} className={`${ui.primary} ml-auto`}>
            {go}
          </button>
        )}
      </div>
    </div>
  );
}

function Row({ item, onLeaveOut }: { item: CheckItem; onLeaveOut?: Props["onLeaveOut"] }) {
  return (
    <li data-item className="flex min-h-[48px] items-center py-1 gap-2">
      <p className="m-0 min-w-0 flex-1 text-[13px] leading-[1.35]">
        <span className="block truncate">
          <span className={item.out ? "line-through opacity-70" : "font-medium"}>{item.label}</span>
          {item.meta && <span className={ui.muted}> {item.meta}</span>}
        </span>
        {item.why && (
          <span className="line-clamp-2 break-words" style={item.out ? { opacity: 0.7 } : { color: TURN }}>
            {item.why}
          </span>
        )}
      </p>
      {onLeaveOut && (
        <button type="button" aria-label={`${item.out ? "Put back" : "Leave out"} ${item.label}`} onClick={() => onLeaveOut(item.id, !item.out)} className={`${ui.quiet} shrink-0`}>
          {item.out ? "Put back" : "Leave out"}
        </button>
      )}
    </li>
  );
}
