"use client";

import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useMotionKit, StatusIcon, Time, SHADOW, H, GAP, PEEK, FAN, type PileProps, MoreBody } from "./shared";

export function Pile({ items, open, visible, mode, border, listId, bounce, expanded, onExpand, onClose }: PileProps) {
  const { reduced, move, size } = useMotionKit(bounce);
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const report = useCallback(
    (key: string, h: number) => setMeasured((m) => (m[key] === h ? m : { ...m, [key]: h })),
    [],
  );
  const n = items.length;
  const rows = Math.min(visible, n);
  const peeks = rows - 1;
  // Stack: the newest `visible` cards stay readable; up to two older ones peek out above them.
  const full = rows;
  const edges = mode === "stack" ? Math.min(2, n - full) : 0;
  const stackTop = edges * PEEK;

  // Open list: a card that is expanded gets taller and pushes the ones below it down.
  const extras = items.map((it) => (open && expanded === it.key ? measured[it.key] ?? 0 : 0));
  const openY: number[] = [];
  let acc = 0;
  items.forEach((_, i) => {
    openY.push(acc);
    acc += H + (extras[i] ?? 0) + GAP;
  });
  const openHeight = Math.max(0, acc - GAP);
  const height = open
    ? openHeight
    : mode === "stack" ? stackTop + full * H + (full - 1) * GAP : H + peeks * FAN + 6;

  const pose = (i: number) => {
    const d = n - 1 - i;
    if (open) return { x: 0, y: openY[i] ?? 0, height: H + (extras[i] ?? 0), scale: 1, rotate: 0, opacity: 1 };
    if (mode === "stack") {
      if (d < full) return { x: 0, y: stackTop + (full - 1 - d) * (H + GAP), height: H, scale: 1, rotate: 0, opacity: 1 };
      const k = d - full + 1;
      return k <= edges
        ? { x: 0, y: stackTop - k * PEEK, height: H, scale: 1 - k * 0.05, rotate: 0, opacity: 1 - (k - 1) * 0.35 }
        : { x: 0, y: 0, height: H, scale: 1 - (edges + 1) * 0.05, rotate: 0, opacity: 0 };
    }
    const top = peeks * FAN + 6;
    return d >= rows
      ? { x: -rows * 5, y: top - rows * FAN, height: H, scale: 0.92, rotate: -rows * 3, opacity: 0 }
      : { x: -d * 5, y: top - d * FAN, height: H, scale: 1 - d * 0.02, rotate: -d * 3, opacity: Math.max(0.35, 1 - d * 0.16) };
  };

  return (
    <motion.ol
      id={listId}
      aria-label="Steps"
      className="relative m-0 list-none p-0"
      initial={false}
      animate={{ height }}
      transition={size}
    >
      <AnimatePresence>
        {items.map((item, i) => {
          const d = n - 1 - i;
          const p = pose(i);
          const active = d === 0;
          const behind = !open && d >= (mode === "stack" ? full : 1);
          const readable = open || (mode === "stack" ? d < full : active);
          const isExp = open && expanded === item.key;
          const enter = reduced
            ? { ...p, opacity: 0 }
            : mode === "deck"
              ? { ...p, x: p.x + 28, y: p.y + 16, rotate: p.rotate + 8, opacity: 0 }
              : { ...p, y: p.y + 28, scale: p.scale * 0.96, opacity: 0 };
          const surface =
            mode === "deck" && active
              ? "bg-(--s-ink) text-(--s-page)"
              : behind
                ? "bg-[color-mix(in_oklab,var(--s-card),var(--s-ink)_11%)] text-(--s-ink)"
                : "bg-(--s-card) text-(--s-ink)";
          const interactive = open && !!item.more;
          const body = (
            <>
              <motion.span
                className="flex items-center gap-4 px-4"
                style={{ height: H }}
                animate={{ opacity: readable ? 1 : 0 }}
                transition={{ duration: reduced ? 0.15 : 0.22 }}
              >
                <StatusIcon phase={item.phase} reduced={reduced} big />
                <span className="flex w-0 min-w-0 flex-1 flex-col">
                  <span className={`block truncate text-[17px] leading-[22px] font-medium ${item.phase === "done" ? "text-current/60" : ""}`} title={item.label}>
                    {item.label}
                  </span>
                  {item.detail && (
                    <span className="block truncate font-mono text-[13px] leading-[18px] font-normal text-current/45" title={item.detail}>
                      {item.detail}
                    </span>
                  )}
                </span>
                <Time ms={item.ms} phase={item.phase} className="text-sm" />
              </motion.span>
              {item.more && (
                <motion.span
                  className="block"
                  inert={!isExp}
                  animate={{ opacity: isExp ? 1 : 0 }}
                  transition={{ duration: reduced ? 0.15 : 0.2, delay: isExp && !reduced ? 0.08 : 0 }}
                >
                  <MoreBody more={item.more} onHeight={(h) => report(item.key, h)} />
                </motion.span>
              )}
            </>
          );
          return (
            <motion.li
              key={item.key}
              className={`absolute inset-x-0 top-0 overflow-hidden rounded-[24px] border transition-[background-color,box-shadow] duration-300 ${border} ${surface} ${readable ? SHADOW : ""}`}
              style={{
                zIndex: i,
                transformOrigin: mode === "deck" ? "50% 100%" : "50% 0%",
              }}
              initial={enter}
              animate={p}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={move}
              onPointerEnter={(e) => {
                if (interactive && e.pointerType === "mouse") onExpand(item.key);
              }}
            >
              {interactive ? (
                <button
                  type="button"
                  aria-expanded={isExp}
                  className="block w-full cursor-pointer rounded-[inherit] bg-transparent p-0 text-left text-inherit outline-offset-[-3px] outline-(--s-ink) focus-visible:outline-2"
                  onFocus={(e) => {
                    if (e.currentTarget.matches(":focus-visible")) onExpand(item.key);
                  }}
                  onClick={(e) => {
                    const t = (e.nativeEvent as PointerEvent).pointerType;
                    if (t === "mouse" || t === "pen") return; // hover already handles it
                    onExpand(isExp ? null : item.key);
                  }}
                >
                  {body}
                </button>
              ) : (
                <div onClick={(e) => {
                  const t = (e.nativeEvent as PointerEvent).pointerType;
                  if (open && t === "touch") onClose();
                }}>{body}</div>
              )}
            </motion.li>
          );
        })}
      </AnimatePresence>
    </motion.ol>
  );
}
