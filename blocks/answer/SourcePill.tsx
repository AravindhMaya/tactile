"use client";

import { CircleHelp, Calculator, User } from "lucide-react";
import Favicon from "./Favicon";
import { isFromYou, siteLabel } from "./logic";
import type { Source } from "./types";

interface Props {
  sources: Source[];
  showName: boolean;
  /** Overlap up to 3 icons with a count, no name. */
  stack?: boolean;
  /** A sentence with no source: a dashed pill that says so. */
  guess?: boolean;
  open: boolean;
  fresh: boolean;
  onToggle: (el: HTMLElement) => void;
  onHoverStart: (el: HTMLElement) => void;
  onHoverEnd: () => void;
}

/** The mark at the end of a sentence: where it came from. */
export default function SourcePill({ sources, showName, stack = false, guess = false, open, fresh, onToggle, onHoverStart, onHoverEnd }: Props) {
  const first = sources[0];
  const label = guess ? "Guess" : first ? siteLabel(first) : "Calculated";
  const more = sources.length > 1 ? ` +${sources.length - 1}` : "";
  const name = guess ? "No source" : first ? `Source: ${label}${more}` : "Calculated";
  const named = showName && !stack && Boolean(first || guess);
  return (
    <button
      type="button"
      className="an-pill"
      data-open={open || undefined}
      data-fresh={fresh || undefined}
      data-stack={stack || undefined}
      data-guess={guess || undefined}
      data-names={showName && !stack}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={name}
      onClick={(e) => onToggle(e.currentTarget)}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHoverStart(e.currentTarget)}
      onPointerLeave={(e) => e.pointerType === "mouse" && onHoverEnd()}
    >
      {guess ? (
        <CircleHelp className="an-calc" aria-hidden="true" />
      ) : first ? (
        <span className="an-favs" aria-hidden="true">
          {sources.slice(0, stack ? 3 : 2).map((s) => (isFromYou(s) ? <User key={`${s.url}|${s.title}`} className="an-fav an-you" /> : <Favicon key={`${s.url}|${s.title}`} source={s} />))}
        </span>
      ) : (
        <Calculator className="an-calc" aria-hidden="true" />
      )}
      {stack && sources.length > 3 && (
        <span className="an-pill-name" aria-hidden="true">
          +{sources.length - 3}
        </span>
      )}
      {named && (
        <span className="an-pill-name" aria-hidden="true">
          {label}
          {more}
        </span>
      )}
    </button>
  );
}
