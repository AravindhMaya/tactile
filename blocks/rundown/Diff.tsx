import { cut } from "./logic";
import { NEW, OLD, ui } from "./styles";

interface Props {
  before: string[];
  after: string[];
  /** "lean" previews an undo: the new lines start to leave. "back" is after it. */
  state: "now" | "lean" | "back";
}

const LINE = "block transition-[translate,color] duration-[350ms] ease-[cubic-bezier(.2,.9,.25,1)] motion-reduce:transition-none";

/** What was there before, and what is there now. */
export function Diff({ before, after, state }: Props) {
  if (!before.length && !after.length) return null;
  const old = cut(before);
  const now = cut(after);
  const more = old.more + now.more;
  const moved = state === "now" ? "" : state === "lean" ? "translate-x-[5px]" : "translate-x-2.5 line-through";
  return (
    <div data-diff={state} className="mb-2.5 rounded-[12px] bg-(--r-soft) px-3 py-2.5 font-mono text-xs leading-relaxed [overflow-wrap:anywhere]">
      {old.shown.map((l, i) => (
        <span key={`b${i}`} className={LINE} style={{ color: state === "now" ? OLD : "var(--r-ink)" }}>
          <span className="sr-only">Before: </span>
          <span aria-hidden="true">{state === "back" ? "  " : "- "}</span>
          {l}
        </span>
      ))}
      {now.shown.map((l, i) => (
        <span key={`a${i}`} className={`${LINE} ${moved}`} style={{ color: state === "now" ? NEW : "color-mix(in srgb, var(--r-ink) 70%, transparent)" }}>
          <span className="sr-only">{state === "back" ? "Undone: " : "After: "}</span>
          <span aria-hidden="true">+ </span>
          {l}
        </span>
      ))}
      {more > 0 && <span className={`block ${ui.muted}`}>{`${more} more ${more === 1 ? "line" : "lines"}`}</span>}
    </div>
  );
}
