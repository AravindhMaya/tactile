"use client";

import { ArrowRight } from "lucide-react";
import { ui } from "./styles";
import type { Content } from "./types";

interface Props {
  content: Content;
  ticked: string[];
  onTick: (ids: string[]) => void;
  message: string;
  onMessage: (text: string) => void;
  locked: boolean;
}

function Side({ pair: [label, value] }: { pair: [string, string] }) {
  return (
    <div className="w-full min-w-0 rounded-2xl @md:w-0 @md:flex-1 bg-(--a-card) px-3.5 py-2.5">
      <div className={`text-[13px] ${ui.muted}`}>{label}</div>
      <div className="break-words text-[15px] font-medium tabular-nums">{value}</div>
    </div>
  );
}

export function ContentView({ content, ticked, onTick, message, onMessage, locked }: Props) {
  switch (content.kind) {
    case "code":
      return (
        <pre className="m-0 whitespace-pre-wrap break-words font-mono text-xs leading-6">
          {content.lines.map((line, i) => (
            <div key={i} className={line.startsWith("-") ? ui.muted : undefined}>
              {line}
            </div>
          ))}
        </pre>
      );
    case "rows":
      return (
        <dl className="m-0 text-sm tabular-nums">
          {content.rows.map(([k, v], i) => (
            <div key={i} className="flex justify-between gap-3 py-0.5">
              <dt className={ui.muted}>{k}</dt>
              <dd className="m-0 text-right">{v}</dd>
            </div>
          ))}
        </dl>
      );
    case "move":
      return (
        <div className="flex flex-col items-center gap-2 @md:flex-row">
          <Side pair={content.from} />
          <ArrowRight size={16} aria-label="to" className="shrink-0 rotate-90 @md:rotate-0" />
          <Side pair={content.to} />
        </div>
      );
    case "message":
      return (
        <textarea
          aria-label="Message, edit before sending"
          value={message}
          readOnly={locked}
          onChange={(e) => onMessage(e.target.value)}
          rows={3}
          className={`block w-full resize-none rounded-2xl border-0 bg-(--a-card) px-3.5 py-2.5 text-base leading-6 text-inherit @md:text-sm ${ui.focus}`}
        />
      );
    case "route":
      return (
        <div className="text-[13px]">
          <div className="flex items-center gap-1.5" aria-hidden>
            <span className="size-3 rounded-full bg-(--a-ink)" />
            <span className="flex-1 border-t-2 border-dashed border-current/30" />
            {content.stop && <span className="size-3 rounded-full bg-[light-dark(#8a5a00,#f0b44c)]" />}
            {content.stop && <span className="flex-1 border-t-2 border-dashed border-current/30" />}
            <span className="size-3 rounded-[3px] bg-(--a-ink)" />
          </div>
          <div className="mt-1.5 flex justify-between gap-2">
            <span>{content.start}</span>
            {content.stop && <span className={`text-center ${ui.warn}`}>{content.stop}</span>}
            <span className="text-right">{content.end}</span>
          </div>
        </div>
      );
    case "list":
      return (
        <ul className="m-0 list-none p-0">
          {content.items.map((item) => (
            <li key={item.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  disabled={locked}
                  checked={ticked.includes(item.id)}
                  onChange={(e) => onTick(e.target.checked ? [...ticked, item.id] : ticked.filter((id) => id !== item.id))}
                  className="size-4 shrink-0 accent-(--a-ink)"
                />
                <span className="min-w-0 text-sm">
                  <span className="block">{item.label}</span>
                  <span className={`block text-[13px] ${item.flag ? ui.warn : ui.muted}`}>{item.flag ?? item.detail}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      );
  }
}
