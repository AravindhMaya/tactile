import { Check, Cross } from "./Marks";
import { amount, line } from "./logic";
import { FAIL, FAIL_TEXT, MARK, mark, ui } from "./styles";
import type { Helper } from "./types";

interface Props {
  helper: Helper;
  hue: string;
  /** Stacked as a row (narrow) or standing as a column (wide). */
  column: boolean;
  /** Set while the helpers are still one plain block: the corners it shows. */
  joined?: string;
  /** Set when the helper has a question, a failure or a report to open. */
  onOpen?: () => void;
  expanded?: boolean;
  /** Work passed from another helper. */
  tag?: string;
}

/** One helper: who it is, what it is doing, and how far along. */
export function HelperCard({ helper, hue, column, joined, onOpen, expanded, tag }: Props) {
  const { status } = helper;
  const broken = status === "failed";
  const flag = broken ? FAIL_TEXT : undefined;
  const asking = status === "needs-you";
  const colour = broken ? FAIL : status === "stopped" ? "var(--h-line)" : hue;
  // One card stands out in its colour: the one that needs you, or the one you opened.
  const lit = status === "needs-you" || Boolean(expanded);
  const fill = status === "done" ? 1 : amount(helper.progress);

  const Tag = onOpen ? "button" : "div";

  return (
    <Tag
      {...(onOpen && { type: "button" as const, onClick: onOpen, "aria-expanded": expanded })}
      data-status={status}
      style={joined === undefined ? { background: lit ? `color-mix(in srgb, ${colour} 25%, var(--h-card))` : "var(--h-card)", borderColor: lit ? colour : "var(--h-line)" } : { background: "var(--h-soft)", borderColor: "transparent", borderRadius: joined }}
      className={`${onOpen ? `cursor-pointer text-left ${ui.focus}` : ""} relative flex w-full min-w-0 overflow-hidden rounded-[18px] border transition-[background-color,border-color,border-radius] duration-[400ms] motion-reduce:transition-none [&>*]:transition-opacity [&>*]:duration-200 ${joined === undefined ? "[&>*]:delay-200" : "[&>*]:opacity-0"} ${column ? "h-full min-h-[118px] flex-col gap-1.5 p-3" : `min-h-14 items-center gap-x-3 gap-y-1.5 px-4 py-2.5 ${tag && status !== "waiting" ? "flex-wrap pb-3" : ""}`}`}
    >
      <span className="flex min-w-0 items-center gap-2">
        {broken ? <Cross /> : status === "done" ? <Check /> : <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: colour }} />}
        <span className="truncate text-[13px] font-semibold">{helper.name}</span>
      </span>
      {!(tag && status === "waiting") && (
      <span className={`min-w-0 text-xs ${column ? "line-clamp-2 [overflow-wrap:anywhere]" : "flex-1 truncate text-right"} ${flag || asking || status === "done" ? "font-medium" : "text-current/75"}`} style={flag ? { color: flag } : undefined}>
        {asking ? (
          // A column is too narrow for "· tap" inside the mark, so it goes underneath, as on a done card.
          <>
            <span className={MARK} style={mark(hue)}>
              {onOpen && !column ? `${line(helper)} · tap` : line(helper)}
            </span>
            {column && onOpen && <span className="mt-1.5 block text-[11px] font-normal text-current/60">{expanded ? "tap to close" : "tap to answer"}</span>}
          </>
        ) : onOpen && status !== "done" ? (
          `${line(helper)} · tap`
        ) : (
          line(helper)
        )}
        {status === "done" && onOpen && <span className={`font-normal text-current/60 ${column ? "mt-0.5 block text-[11px]" : ""}`}>{column ? "" : ", "}{expanded ? "tap to close" : "tap to read"}</span>}
      </span>
      )}
      {tag && (
        // In a row, the tag takes its own line under a helper that also has something to say.
        <span className={column ? "flex" : status === "waiting" ? "ml-auto flex min-w-0" : "flex basis-full justify-end"}>
          <span className="max-w-full rounded-[10px] px-2 py-0.5 text-[11px] font-medium leading-snug" style={{ background: "var(--h-soft)" }}>
            {tag}
          </span>
        </span>
      )}
      <span aria-hidden="true" className={`h-1 overflow-hidden rounded-full ${column ? "mt-auto block w-full" : "absolute inset-x-4 bottom-1"}`} style={{ background: "var(--h-line)" }}>
        <span className="block h-full origin-left rounded-full transition-transform duration-300 ease-linear motion-reduce:transition-none" style={{ background: colour, transform: `scaleX(${fill})` }} />
      </span>
    </Tag>
  );
}
