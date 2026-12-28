"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Fork from "@/blocks/fork/Fork";
import { Failure } from "./Failure";
import { DoneRow } from "./DoneRow";
import { HelperCard } from "./HelperCard";
import { arrange, clean, handed, summary } from "./logic";
import { Report } from "./Report";
import { FAIL_TEXT, MARK, hueAt, mark, tokens, ui } from "./styles";
import type { Helper } from "./types";
import { useAutoClose } from "./useAutoClose";
import { joinedRadius, useSplit } from "./useSplit";

export type * from "./types";

/** Narrowest width, in px, at which helpers stand side by side. */
const ROOMY = 340;

export interface HandoffProps {
  /** The job that was split up. */
  title: string;
  helpers: Helper[];
  /** Stack helpers as rows. Left out, they stand side by side when there is room. */
  stacked?: boolean;
  /** Show the task splitting into its helpers when it appears. On by default. */
  intro?: boolean;
  fill?: "light" | "dark";
  /** A helper's question was answered. Leave it out to show the card as needing you, without the question. */
  onAnswer?: (helperId: string, answer: string) => void;
  /** The question was skipped. */
  onSkip?: (helperId: string) => void;
  /** Try a failed helper again. */
  onRetry?: (helperId: string) => void;
  /** Carry on without a failed helper. */
  onStop?: (helperId: string) => void;
  className?: string;
}

/** One task and the helpers working on it. */
export default function Handoff({ title, helpers: given, stacked, intro = true, fill, onAnswer, onSkip, onRetry, onStop, className = "" }: HandoffProps) {
  const helpers = clean(given);
  const reduced = Boolean(useReducedMotion());
  const phase = useSplit(intro, reduced);
  const head = useRef<HTMLDivElement>(null);
  const [headHeight, setHeadHeight] = useState(0);
  const status = summary(helpers);
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      setWidth(el.clientWidth);
      setHeadHeight(head.current?.offsetHeight ?? 0);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    if (head.current) watch.observe(head.current);
    return () => watch.disconnect();
  }, []);

  // Up to three stand in one row, four make a square. Past that, or in a narrow space, rows read better.
  const beside = !stacked && (width === 0 || width >= ROOMY) && helpers.length > 1 && helpers.length <= 4;
  const columns = !beside ? 1 : helpers.length === 4 ? 2 : helpers.length;
  // A helper waits to be pressed, to be answered, fixed or read. One is open at a time.
  const [openId, setOpenId] = useState("");
  const askable = (h: Helper) => Boolean(onAnswer) && phase === "apart" && h.status === "needs-you" && Boolean(h.question);
  const readable = (h: Helper) => phase === "apart" && h.status === "done" && Boolean(h.report);
  const asker = helpers.find((h) => h.id === openId && askable(h));
  const read = helpers.find((h) => h.id === openId && readable(h));
  const fixable = (h: Helper) => Boolean(onRetry || onStop) && phase === "apart" && h.status === "failed";
  const broken = helpers.find((h) => h.id === openId && fixable(h));
  const shown = asker ?? read ?? broken;
  const reportId = useId();
  const [unfolded, setUnfolded] = useState(false);
  const { open, folded } = arrange(helpers);
  // An open report keeps its card in view, even if that card has just been set aside.
  const showDone = unfolded || folded.some((h) => h.id === openId);
  const listed = showDone ? [...open, ...folded] : open;
  const faded = `transition-opacity duration-300 motion-reduce:transition-none ${shown ? "opacity-40" : ""}`;
  // Folding the finished ones away also closes a report that was open among them.
  const fold = () => {
    setUnfolded(!showDone);
    if (read && folded.includes(read)) setOpenId("");
  };
  const tagFor = (h: Helper) => handed(h, helpers.find((o) => o.name === h.waitingOn));
  const away = useAutoClose(Boolean(read), root, () => setOpenId(""));
  // The question leaves once answered, so focus moves back to the group rather than being lost.
  const close = () => {
    setOpenId("");
    root.current?.focus({ preventScroll: true });
  };
  const toneColor = status.tone === "fail" ? FAIL_TEXT : undefined;
  // The line at the top is marked in the colour of the helper it names.
  const caller = status.tone === "ask" ? helpers.findIndex((h) => h.status === "needs-you") : -1;

  return (
    <div ref={root} tabIndex={-1} {...away} onKeyDown={(e) => e.key === "Escape" && (read || broken) && close()} style={tokens(fill)} data-theme={fill} data-layout={beside ? "beside" : "stacked"} data-phase={phase} className={`relative flex w-full min-w-0 flex-col gap-2 text-(--h-ink) outline-none ${className}`}>
      {/* The task's face. It grows around the helpers, then draws back. */}
      <span aria-hidden="true" className={`absolute top-0 rounded-[22px] transition-[height,left,right] duration-[450ms] ease-in-out motion-reduce:transition-none ${ui.card}`} style={phase === "open" ? { left: -6, right: -6, height: "calc(100% + 6px)" } : { left: 0, right: 0, height: headHeight || 60 }} />
      <div ref={head} className="relative px-4 py-3">
        <p className="m-0 truncate text-sm font-semibold">{title}</p>
        <p role="status" className={`m-0 text-xs ${caller >= 0 ? "mt-1" : toneColor ? "font-medium" : ui.muted}`} style={toneColor ? { color: toneColor } : undefined}>
          {caller < 0 ? status.text : <span className={`inline-block ${MARK}`} style={mark(hueAt(caller))}>{status.text}</span>}
        </p>
      </div>
      <ul
        aria-label="Helpers"
        className={`relative m-0 grid list-none p-0 transition-[gap,opacity] duration-[400ms] motion-reduce:transition-none ${phase === "apart" ? "gap-2" : "gap-0"} ${phase === "closed" ? "opacity-0" : phase === "open" ? "delay-300" : ""} ${columns === 3 ? "grid-cols-3" : columns === 2 ? "grid-cols-2" : "grid-cols-1"}`}
      >
        {/* Colour follows the order sent, so a card keeps its own when the list reorders. */}
        {listed.map((h, at) => (
            <Fragment key={h.id}>
              {at === open.length && <DoneRow count={folded.length} open onToggle={fold} className={faded} />}
              <li className={`min-w-0 transition-opacity duration-300 motion-reduce:transition-none ${shown && shown.id !== h.id ? "opacity-40" : ""}`}>
                <HelperCard helper={h} hue={hueAt(helpers.indexOf(h))} column={beside} tag={tagFor(h)} expanded={shown?.id === h.id} onOpen={askable(h) || readable(h) || fixable(h) ? () => setOpenId((id) => (id === h.id ? "" : h.id)) : undefined} joined={phase === "apart" ? undefined : joinedRadius(at, listed.length, columns)} />
              </li>
            </Fragment>
        ))}
        {!showDone && folded.length > 0 && <DoneRow count={folded.length} open={false} onToggle={fold} className={faded} />}
      </ul>
      {/* The question of the helper you pressed. The others keep working. */}
      <AnimatePresence initial={false}>
        {asker?.question && (
          <motion.div
            key={`${asker.id}:${asker.question.text}`}
            className="relative overflow-hidden"
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1, transition: { duration: 0.3 } }}
            exit={reduced ? undefined : { height: 0, opacity: 0, transition: { duration: 0.2 } }}
          >
            <div className="px-1 pt-2 pb-1">
              <Fork
                fill={fill}
                announce={false}
                question={{ question: asker.question.text, look: "chips", options: asker.question.options.map((o) => ({ id: o, label: o })) }}
                onAnswer={(a) => {
                  close();
                  onAnswer?.(asker.id, a.text || a.ids.join(", "));
                }}
                onSkip={() => {
                  close();
                  onSkip?.(asker.id);
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {broken && (
          <motion.div
            key={broken.id}
            className="relative overflow-hidden"
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1, transition: { duration: 0.3 } }}
            exit={reduced ? undefined : { height: 0, opacity: 0, transition: { duration: 0.2 } }}
          >
            <Failure
              id={reportId}
              helper={broken}
              onRetry={
                onRetry &&
                (() => {
                  close();
                  onRetry(broken.id);
                })
              }
              onSkip={
                onStop &&
                (() => {
                  close();
                  onStop(broken.id);
                })
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {read && (
          <motion.div
            key={read.id}
            className="relative overflow-hidden"
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1, transition: { duration: 0.3 } }}
            exit={reduced ? undefined : { height: 0, opacity: 0, transition: { duration: 0.2 } }}
          >
            <Report id={reportId} helper={read} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
