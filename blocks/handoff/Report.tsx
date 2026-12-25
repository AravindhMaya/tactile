import { ui } from "./styles";
import type { Helper } from "./types";

/** What a finished helper came back with. Neutral: the highlighted card already says whose it is. */
export function Report({ helper, hue, id }: { helper: Helper; hue: string; id: string }) {
  return (
    <div id={id} role="region" aria-label={`From ${helper.name}`} className={`mt-2 rounded-[20px] px-4 py-3.5 ${ui.card}`}>
      <p className="m-0 flex items-center gap-2 text-xs font-semibold">
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: hue }} />
        <span className="min-w-0 truncate">{helper.result ? `${helper.name}, ${helper.result}` : helper.name}</span>
      </p>
      <p className="m-0 mt-1.5 whitespace-pre-line text-sm leading-relaxed [overflow-wrap:anywhere]">{helper.report}</p>
    </div>
  );
}
