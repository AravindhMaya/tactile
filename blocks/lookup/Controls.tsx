import { MessageSquareText } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SHADOW } from "./data";
import type { Picked } from "./useSelection";

/** The floating "Ask about this" button beside a selection. */
export function AskPill({ picked, onAsk }: { picked: Picked | null; onAsk: (picked: Picked) => void }) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence>
      {picked && (
        <motion.div
          data-lookup-pill
          style={{ left: picked.x, top: picked.y, x: "-50%" }}
          initial={{ opacity: 0, y: reduced ? 0 : 6, scale: reduced ? 1 : 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={reduced ? { duration: 0.1 } : { type: "spring", stiffness: 500, damping: 32 }}
          className="absolute z-10"
        >
          <button
            type="button"
            // Keep the text selected while the button is pressed.
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => onAsk(picked)}
            className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-(--s-ink) px-3.5 text-[13px] font-medium whitespace-nowrap text-(--s-card) ${SHADOW} outline-offset-2 outline-(--s-ink) focus-visible:outline-2`}
          >
            <MessageSquareText size={14} aria-hidden />
            Ask about this
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export type LookupView = "select" | "open" | "minimized";

const VIEWS: { id: LookupView; label: string }[] = [
  { id: "select", label: "Select" },
  { id: "open", label: "Open" },
  { id: "minimized", label: "Minimized" },
];
function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex w-fit gap-0.5 rounded-full bg-(--s-soft) p-0.5">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={`h-8 cursor-pointer rounded-full px-3.5 text-[13px] font-medium outline-offset-2 outline-(--s-ink) transition-colors focus-visible:outline-2 ${value === o.id ? "bg-(--s-card) text-(--s-ink)" : "text-(--s-muted) hover:text-(--s-ink)"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** The preview's state switch. */
export function Views({ view, onView }: { view: LookupView; onView: (view: LookupView) => void }) {
  return (
    // Not an "outside click": choosing a view must not minimize the card first.
    <div data-lookup-pill className="mt-auto flex justify-center pt-14">
      <Segmented label="State" options={VIEWS} value={view} onChange={onView} />
    </div>
  );
}
