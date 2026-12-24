import { amount, line } from "./logic";
import { ASK, FAIL, ui } from "./styles";
import type { Helper } from "./types";

interface Props {
  helper: Helper;
  hue: string;
  open: boolean;
  /** Stacked as a row (narrow) or standing as a column (wide). */
  column: boolean;
  panelId: string;
  onToggle: () => void;
}

/** One helper: who it is, what it is doing, and how far along. Press it for the rest. */
export function HelperCard({ helper, hue, open, column, panelId, onToggle }: Props) {
  const { status } = helper;
  const flag = status === "needs-you" ? ASK : status === "failed" ? FAIL : undefined;
  const fill = status === "done" ? 1 : amount(helper.progress);
  const off = status === "waiting" || status === "queued" || status === "stopped";

  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      onClick={onToggle}
      data-status={status}
      style={flag ? { borderColor: flag } : undefined}
      className={`relative flex w-full min-w-0 cursor-pointer overflow-hidden rounded-[18px] text-left transition-colors ${ui.card} ${ui.focus} ${open ? "bg-(--h-soft)!" : ""} ${column ? "h-full min-h-[92px] flex-col gap-1.5 p-3" : "min-h-14 items-center gap-3 px-4 py-2.5"}`}
    >
      <span className="flex min-w-0 items-center gap-2">
        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: flag ?? (off ? "var(--h-line)" : hue) }} />
        <span className="truncate text-[13px] font-medium">{helper.name}</span>
      </span>
      <span className={`min-w-0 text-xs ${column ? "line-clamp-2 [overflow-wrap:anywhere]" : "flex-1 truncate text-right"} ${flag || status === "done" ? "" : ui.muted}`} style={flag ? { color: flag } : undefined}>
        {line(helper)}
      </span>
      <span aria-hidden="true" className={`h-[3px] overflow-hidden rounded-full bg-(--h-line) ${column ? "mt-auto block w-full" : "absolute inset-x-4 bottom-1"}`}>
        <span className="block h-full origin-left rounded-full transition-transform duration-300 ease-linear motion-reduce:transition-none" style={{ background: flag ?? hue, transform: `scaleX(${fill})`, opacity: status === "stopped" ? 0.4 : 1 }} />
      </span>
    </button>
  );
}
