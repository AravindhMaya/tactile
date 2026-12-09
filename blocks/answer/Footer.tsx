"use client";

import { ChevronDown, User } from "lucide-react";
import type { ReactNode } from "react";
import Favicon from "./Favicon";
import { isFromYou, safeHref, summary } from "./logic";
import type { AnswerAction, Source } from "./types";

interface Props {
  sources: Source[];
  guesses: number;
  checked?: string;
  actions: AnswerAction[];
  open: boolean;
  controls: string;
  onToggle: (el: HTMLElement) => void;
}

/** Under a finished answer: how many sources, how many guesses, and what to do next. */
export default function Footer({ sources, guesses, checked, actions, open, controls, onToggle }: Props) {
  const text = summary(sources.length, guesses, checked);
  return (
    <div className="an-foot-row">
      {text && (
        <button type="button" className="an-sum" aria-expanded={open} aria-controls={controls} aria-haspopup="dialog" onClick={(e) => onToggle(e.currentTarget)}>
          <span className="an-favs" aria-hidden="true">
            {sources.slice(0, 4).map((s) => (isFromYou(s) ? <User key={`${s.url}|${s.title}`} className="an-fav an-you" /> : <Favicon key={`${s.url}|${s.title}`} source={s} />))}
          </span>
          <span>{text}</span>
          <ChevronDown size={14} aria-hidden="true" data-open={open || undefined} className="an-chev" />
        </button>
      )}
      {actions.length > 0 && (
        <span className="an-acts">
          {actions.map((a, i) => (
            <Act key={i} action={a} />
          ))}
        </span>
      )}
    </div>
  );
}

function Act({ action }: { action: AnswerAction }): ReactNode {
  const href = action.href ? safeHref(action.href) : null;
  const inner = (
    <>
      {action.icon}
      {action.label}
    </>
  );
  return href ? (
    <a className="an-act" href={href} target="_blank" rel="noopener noreferrer">
      {inner}
    </a>
  ) : (
    <button type="button" className="an-act" onClick={action.onClick}>
      {inner}
    </button>
  );
}
