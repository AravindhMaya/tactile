"use client";

import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { useMotionKit, StatusIcon, Label, Time, SHADOW, type BaseProps, MoreBody, RowShell } from "./shared";

/* ───────────────────────── Timeline ───────────────────────── */

const ROW = 34;

export interface ListProps {
  expanded: string | null;
  onExpand: (key: string | null) => void;
  onClose: () => void;
}

export function Timeline({ items, open, visible, border, listId, bounce, expanded, onExpand, onClose }: BaseProps & ListProps) {
  const { reduced, move, size } = useMotionKit(bounce);
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const report = useCallback(
    (key: string, h: number) => setMeasured((m) => (m[key] === h ? m : { ...m, [key]: h })),
    [],
  );
  const n = items.length;
  const firstShown = open ? 0 : Math.max(0, n - (visible + 2));

  return (
    <div className={`rounded-[24px] border bg-(--s-card) px-4 py-3 text-(--s-ink) ${SHADOW} ${border}`}>
      <ol id={listId} aria-label="Steps" className="relative m-0 list-none p-0">
        <AnimatePresence initial={false}>
          {items.map((item, i) => {
            const d = n - 1 - i;
            const full = open || d < visible;
            const peek = !full && d < visible + 2;
            const interactive = open && full && !!item.more;
            const isExp = open && full && expanded === item.key;
            const extra = isExp ? measured[item.key] ?? 0 : 0;
            const h = (full ? ROW : peek ? 10 : 0) + extra;
            const dot = open ? 20 : d < visible ? 8 : 5;
            const running = item.phase === "running";
            const final = item.phase === "final";
            return (
              <motion.li
                key={item.key}
                className="relative flex flex-col justify-center overflow-hidden"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: h, opacity: h === 0 ? 0 : 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ default: size, opacity: { duration: 0.2 } }}
                onPointerEnter={(e) => {
                  if (interactive && e.pointerType === "mouse") onExpand(item.key);
                }}
              >
                {/* line segment through this row's dot */}
                <span
                  aria-hidden
                  className="absolute left-[9.5px] w-px bg-(--s-line)"
                  style={{
                    top: i === firstShown ? (full ? ROW / 2 : "50%") : 0,
                    bottom: i === n - 1 ? (full && extra === 0 ? ROW / 2 : "50%") : 0,
                  }}
                />
                <RowShell interactive={interactive} isExp={isExp} open={open} itemKey={item.key} onExpand={onExpand} onClose={onClose} className="flex shrink-0 items-center gap-3" style={{ height: ROW }}>
                <span className="relative z-[1] grid size-5 shrink-0 place-items-center" aria-hidden>
                  {running || final ? (
                    <StatusIcon phase={item.phase} reduced={reduced} />
                  ) : (
                    <motion.span
                      className="grid place-items-center overflow-hidden rounded-full bg-current/10"
                      initial={false}
                      animate={{
                        width: dot,
                        height: dot,
                        backgroundColor: open ? "rgba(128,128,128,0.16)" : "rgba(128,128,128,0.55)",
                      }}
                      transition={move}
                    >
                      <motion.span
                        className="text-(--s-ok)"
                        animate={{ opacity: open ? 1 : 0, scale: open ? 1 : 0.4 }}
                        transition={{ duration: reduced ? 0.15 : 0.25 }}
                      >
                        <Check size={12} strokeWidth={3} />
                      </motion.span>
                    </motion.span>
                  )}
                </span>
                <motion.span
                  className="flex min-w-0 flex-1 items-center gap-3"
                  animate={{ opacity: full ? (running || final || open ? 1 : 0.6) : 0 }}
                  transition={{ duration: 0.22 }}
                >
                  <Label className="text-sm">{item.label}</Label>
                  <Time ms={item.ms} phase={item.phase} />
                </motion.span>
                </RowShell>
                {item.more && (
                  <motion.span
                    className="block shrink-0 overflow-hidden"
                    inert={!isExp}
                    initial={false}
                    animate={{ height: extra, opacity: isExp ? 1 : 0 }}
                    transition={{ default: size, opacity: { duration: reduced ? 0.15 : 0.2 } }}
                  >
                    <MoreBody more={item.more} detail={item.detail} indent="pl-8" onHeight={(hh) => report(item.key, hh)} />
                  </motion.span>
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
    </div>
  );
}
