import { Check, Cross } from "./Marks";
import { amount, line } from "./logic";
import { ASK, ASK_TEXT, FAIL, FAIL_TEXT, edge, ui, wash } from "./styles";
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
  /** Work passed from another helper: what to say, and that helper's colour. */
  tag?: { text: string; hue: string };
}

/** The colour a helper is showing right now: its own, unless it needs attention. */
export const shade = (helper: Helper, hue: string) => (helper.status === "needs-you" ? ASK : helper.status === "failed" ? FAIL : helper.status === "stopped" ? "var(--h-line)" : hue);

/** One helper: who it is, what it is doing, and how far along. */
export function HelperCard({ helper, hue, column, joined, onOpen, expanded, tag }: Props) {
  const { status } = helper;
  const flag = status === "needs-you" ? ASK_TEXT : status === "failed" ? FAIL_TEXT : undefined;
  const colour = shade(helper, hue);
  // A failed card goes neutral; only its dot and its words stay red.
  const broken = status === "failed";
  const face = broken ? "var(--h-line)" : colour;
  const fill = status === "done" ? 1 : amount(helper.progress);
  const off = status === "waiting" || status === "queued" || status === "stopped";

  const Tag = onOpen ? "button" : "div";

  return (
    <Tag
      {...(onOpen && { type: "button" as const, onClick: onOpen, "aria-expanded": expanded })}
      data-status={status}
      style={joined === undefined ? { background: broken ? "var(--h-card)" : wash(colour, off ? 8 : flag ? 26 : 18), borderColor: broken ? "var(--h-line)" : flag ? colour : edge(colour, off ? 25 : 45) } : { background: "var(--h-soft)", borderColor: "transparent", borderRadius: joined }}
      className={`${onOpen ? `cursor-pointer text-left ${ui.focus}` : ""} relative flex w-full min-w-0 overflow-hidden rounded-[18px] border transition-[background-color,border-color,border-radius] duration-[400ms] motion-reduce:transition-none [&>*]:transition-opacity [&>*]:duration-200 ${joined === undefined ? "[&>*]:delay-200" : "[&>*]:opacity-0"} ${column ? "h-full min-h-[118px] flex-col gap-1.5 p-3" : `min-h-14 items-center gap-x-3 gap-y-1.5 px-4 py-2.5 ${tag && status !== "waiting" ? "flex-wrap pb-3" : ""}`}`}
    >
      <span className="flex min-w-0 items-center gap-2">
        {broken ? <Cross /> : status === "done" ? <Check /> : <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: colour }} />}
        <span className="truncate text-[13px] font-semibold">{helper.name}</span>
      </span>
      {!(tag && status === "waiting") && (
      <span className={`min-w-0 text-xs ${column ? "line-clamp-2 [overflow-wrap:anywhere]" : "flex-1 truncate text-right"} ${flag || status === "done" ? "font-medium" : "text-current/75"}`} style={flag ? { color: flag } : undefined}>
        {onOpen && status !== "done" ? `${line(helper)} · tap` : line(helper)}
        {status === "done" && onOpen && <span className={`font-normal text-current/60 ${column ? "mt-0.5 block text-[11px]" : ""}`}>{column ? "" : ", "}{expanded ? "tap to close" : "tap to read"}</span>}
      </span>
      )}
      {tag && (
        // In a row, the tag takes its own line under a helper that also has something to say.
        <span className={column ? "flex" : status === "waiting" ? "ml-auto flex min-w-0" : "flex basis-full justify-end"}>
          <span className="max-w-full rounded-[10px] px-2 py-0.5 text-[11px] font-medium leading-snug" style={{ background: edge(tag.hue, 35) }}>
            {tag.text}
          </span>
        </span>
      )}
      <span aria-hidden="true" className={`h-1 overflow-hidden rounded-full ${column ? "mt-auto block w-full" : "absolute inset-x-4 bottom-1"}`} style={{ background: edge(face, 30) }}>
        <span className="block h-full origin-left rounded-full transition-transform duration-300 ease-linear motion-reduce:transition-none" style={{ background: broken ? "color-mix(in srgb, var(--h-ink) 35%, var(--h-card))" : colour, transform: `scaleX(${fill})` }} />
      </span>
    </Tag>
  );
}
