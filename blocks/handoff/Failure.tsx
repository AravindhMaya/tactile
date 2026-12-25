import { FAIL, ui } from "./styles";
import type { Helper } from "./types";

interface Props {
  helper: Helper;
  id: string;
  onRetry?: () => void;
  onSkip?: () => void;
}

/** Why a helper failed, and what to do about it. */
export function Failure({ helper, id, onRetry, onSkip }: Props) {
  return (
    <div id={id} role="region" aria-label={`${helper.name} failed`} className={`mt-2 rounded-[20px] px-4 py-3.5 ${ui.card}`}>
      <p className="m-0 flex items-center gap-2 text-xs font-semibold">
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: FAIL }} />
        <span className="min-w-0 truncate">{helper.name}</span>
      </p>
      <p className="m-0 mt-1.5 text-sm leading-relaxed [overflow-wrap:anywhere]">{helper.detail || "It stopped before finishing."}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {onRetry && (
          <button type="button" onClick={onRetry} className={ui.primary}>
            Retry
          </button>
        )}
        {onSkip && (
          <button type="button" onClick={onSkip} className={ui.soft}>
            Continue without it
          </button>
        )}
      </div>
    </div>
  );
}
