"use client";

import { type ChangeEvent, type FormEvent, type ReactNode } from "react";

interface Props {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  placeholder?: string;
  /** Drawn in place of the text while the field is empty (voice bars, living words). Typing brings the text back. */
  slot?: ReactNode;
  /** Sits at the right end of the bar: the mic pill. */
  end?: ReactNode;
}

/** The composer bar: a text field with the mic pill inside it at the right. Wrap this in VoiceEdge for the edge light. */
export default function Field({ value, onChange, onSend, placeholder = "Ask anything", slot, end }: Props) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSend();
  };
  return (
    <form onSubmit={submit} className="flex h-14 items-center gap-3 rounded-[28px] border border-(--s-line) bg-(--s-card) pr-1.5 pl-[22px]">
      <div className="relative flex h-full min-w-0 flex-1 items-center">
        <input
          value={value}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
          aria-label="Message"
          placeholder={slot && !value ? "" : placeholder}
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-base text-(--s-ink) outline-none! placeholder:text-(--s-muted)"
        />
        {slot && !value && <div className="pointer-events-none absolute inset-0 flex items-center">{slot}</div>}
      </div>
      {end}
    </form>
  );
}
