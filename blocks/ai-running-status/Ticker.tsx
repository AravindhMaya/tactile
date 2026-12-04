"use client";

import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { type Phase } from "./types";
import { type Run } from "./useRun";
import { useMotionKit, StatusIcon, Label, Time, SHADOW, type BaseProps, MoreBody, RowShell } from "./shared";
import { type ListProps } from "./Timeline";

/* ───────────────────────── Ticker ───────────────────────── */

interface TickerProps extends Omit<BaseProps, "visible"> {
  run: Run;
  total: number;
}

export function Ticker({ items, run, total, open, border, listId, bounce, expanded, onExpand, onClose }: TickerProps & ListProps) {
  const { reduced, move, size } = useMotionKit(bounce);
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const report = useCallback(
    (key: string, h: number) => setMeasured((m) => (m[key] === h ? m : { ...m, [key]: h })),
    [],
  );
  const cur = items[items.length - 1] ?? { key: "idle", label: "", phase: "running" as Phase, ms: 0 };

  return (
    <div>
      <div
        aria-hidden
        className={`flex items-center gap-3 rounded-[28px] border bg-(--s-card) px-4 py-3 text-(--s-ink) ${SHADOW} ${border}`}
      >
        <StatusIcon phase={cur.phase} reduced={reduced} />
        <div className="min-w-0 flex-1">
          <div className="relative h-5 overflow-hidden">
            <AnimatePresence initial={false}>
              <motion.div
                key={cur.key}
                className="absolute inset-0 truncate text-[15px] font-medium leading-5"
                initial={reduced ? { opacity: 0 } : { y: "110%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { y: "-110%", opacity: 0 }}
                transition={move}
              >
                {cur.label}
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="mt-2 flex gap-1">
            {Array.from({ length: total }, (_, i) => {
              const fill = run.finished || i < run.idx ? 1 : i === run.idx ? run.progress : 0;
              return (
                <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-current/10">
                  <span
                    className={
                      "block h-full origin-left rounded-full bg-current " +
                      (reduced ? "" : "transition-transform duration-100 ease-linear")
                    }
                    style={{ transform: `scaleX(${reduced ? (fill > 0 ? 1 : 0) : fill})`, opacity: reduced && fill < 1 ? 0.5 : 1 }}
                  />
                </span>
              );
            })}
          </div>
        </div>
        <Time ms={cur.ms} phase={cur.phase} />
      </div>

      <motion.div
        inert={!open}
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={{ default: size, opacity: { duration: 0.2 } }}
        className="overflow-hidden"
      >
        <ol
          id={listId}
          aria-label="Steps"
          className={`m-0 mt-2 flex list-none flex-col gap-0.5 rounded-[24px] border bg-(--s-card) p-2 text-(--s-ink) ${SHADOW} ${border}`}
        >
          {items.map((item) => {
            const interactive = open && !!item.more;
            const isExp = open && expanded === item.key;
            const extra = isExp ? measured[item.key] ?? 0 : 0;
            return (
              <motion.li
                key={item.key}
                className="overflow-hidden rounded-[16px]"
                initial={{ opacity: 0, y: reduced ? 0 : 6 }}
                animate={{ opacity: 1, y: 0, height: 36 + extra }}
                transition={{ default: move, height: size }}
                onPointerEnter={(e) => {
                  if (interactive && e.pointerType === "mouse") onExpand(item.key);
                }}
              >
                <RowShell interactive={interactive} isExp={isExp} open={open} itemKey={item.key} onExpand={onExpand} onClose={onClose} className="flex items-center gap-3 px-2" style={{ height: 36 }}>
                  <StatusIcon phase={item.phase} reduced={reduced} />
                  <Label className="text-sm">{item.label}</Label>
                  <Time ms={item.ms} phase={item.phase} />
                </RowShell>
                {item.more && (
                  <motion.span
                    className="block overflow-hidden"
                    inert={!isExp}
                    initial={false}
                    animate={{ height: extra, opacity: isExp ? 1 : 0 }}
                    transition={{ default: size, opacity: { duration: reduced ? 0.15 : 0.2 } }}
                  >
                    <MoreBody more={item.more} detail={item.detail} indent="pl-10" onHeight={(hh) => report(item.key, hh)} />
                  </motion.span>
                )}
              </motion.li>
            );
          })}
        </ol>
      </motion.div>
    </div>
  );
}
