import { useId, type ReactNode, type Ref } from "react";
import { Mark } from "./Marks";
import { ui } from "./styles";
import type { ChangeStatus } from "./types";

interface Props {
  title: string;
  line: string;
  status?: ChangeStatus;
  open: boolean;
  /** Softly marked, because an undo would reach into it. */
  lit?: boolean;
  onToggle: () => void;
  headRef?: Ref<HTMLButtonElement>;
  children: ReactNode;
}

/** A row that opens to show more. */
export function Row({ title, line, status = "review", open, lit, onToggle, headRef, children }: Props) {
  const panel = useId();
  return (
    <li data-status={status} className="min-w-0">
      <button ref={headRef} type="button" aria-expanded={open} aria-controls={panel} onClick={onToggle} className={`flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[14px] px-3 py-2 text-left transition-colors duration-300 hover:bg-(--r-soft) motion-reduce:transition-none ${lit ? "bg-(--r-soft)" : ""} ${ui.row}`}>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm font-medium [overflow-wrap:anywhere]">{title}</span>
          {line && <span className={`block truncate text-xs ${ui.muted}`}>{line}</span>}
        </span>
        <Mark status={status} open={open} />
      </button>
      {/* Stays mounted, so closing can be animated. `inert` puts it out of reach at once. */}
      <div id={panel} inert={!open} className={`grid transition-[grid-template-rows,opacity,visibility] duration-[400ms] ease-[cubic-bezier(.2,.9,.25,1)] motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr] opacity-0"}`}>
        <div className="min-h-0 overflow-hidden">
          <div className="px-3 pt-1 pb-3">{children}</div>
        </div>
      </div>
    </li>
  );
}
