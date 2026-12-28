import { Check } from "./Marks";
import { ui } from "./styles";

interface Props {
  count: number;
  open: boolean;
  onToggle: () => void;
  className?: string;
}

/** The finished helpers of a crowd, folded into one row. */
export function DoneRow({ count, open, onToggle, className = "" }: Props) {
  return (
    <li className={`col-span-full min-w-0 ${className}`}>
      <button type="button" aria-expanded={open} onClick={onToggle} className={`flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-[18px] px-4 text-left ${ui.card} ${ui.focus}`}>
        <Check />
        <span className="text-[13px] font-semibold">{count} done</span>
        <span className="ml-auto text-xs text-current/60">{open ? "tap to hide" : "tap to show"}</span>
      </button>
    </li>
  );
}
