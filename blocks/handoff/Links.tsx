import { motion } from "motion/react";
import type { Link } from "./logic";

/** A line under the cards from the helper doing the work to the one that needs it. */
export function Links({ links, columns, names, colours, reduced }: { links: Link[]; columns: number; names: string[]; colours: string[]; reduced: boolean }) {
  const x = (i: number) => (((i % columns) + 0.5) / columns) * 100;
  return (
    <div className="relative h-7">
      {links.map(({ from, to, passed }) => {
        const d = `M ${x(from)} 0 C ${x(from)} 30, ${x(to)} 30, ${x(to)} 0`;
        return (
          <div key={`${from}-${to}`}>
            <svg aria-hidden="true" data-link={passed ? "passed" : "waiting"} viewBox="0 0 100 28" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" fill="none">
              <path d={d} stroke={passed ? colours[from] : "var(--h-line)"} strokeWidth={2} strokeDasharray={passed ? undefined : "4 4"} vectorEffect="non-scaling-stroke" />
              {passed && !reduced && (
                <motion.path d={d} stroke={colours[to]} strokeWidth={5} strokeLinecap="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0.12, pathOffset: 0, opacity: 1 }} animate={{ pathOffset: 0.88, opacity: 0 }} transition={{ duration: 0.9, ease: "easeInOut", opacity: { delay: 0.8, duration: 0.2 } }} />
              )}
            </svg>
            <span className="sr-only">{passed ? `${names[from]} passed work to ${names[to]}` : `${names[to]} is waiting on ${names[from]}`}</span>
          </div>
        );
      })}
    </div>
  );
}
