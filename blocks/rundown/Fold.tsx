import type { ReactNode } from "react";
import { EASE } from "./styles";

/** Opens and closes to the height of what is inside. It stays mounted so closing can be animated; `inert` puts it out of reach at once. */
export function Fold({ open, id, children }: { open: boolean; id?: string; children: ReactNode }) {
  return (
    <div id={id} inert={!open} className={`grid transition-[grid-template-rows,opacity,visibility] duration-[400ms] ${EASE} ${open ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr] opacity-0"}`}>
      <div className="min-h-0 min-w-0 overflow-hidden">{children}</div>
    </div>
  );
}
