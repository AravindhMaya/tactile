"use client";

import {
  animate,
  motion,
  useAnimate,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
  useVelocity,
  type MotionValue,
} from "motion/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { DAY_SECONDS, formatTime, mod, rollDistance, toColumns } from "@/lib/time";
import "./DigitalCounter.css";

/** Time a single roll takes to look settled, in seconds. */
const ROLL_DURATION = 0.42;
/** Hold a dragged digit this long (ms) before it starts repeating on its own. */
const HOLD_DELAY = 380;
const REPEAT_START = 150;
const REPEAT_MIN = 40;

/**
 * Map the 0–100 "Bounce" control to a Motion spring bounce.
 * 0 is critically damped (lands dead), 45 overshoots a 64px digit by ~6px,
 * 100 overshoots by roughly a third of a digit.
 */
export function springBounceFor(level: number): number {
  const t = Math.min(100, Math.max(0, level)) / 100;
  return 0.7 * Math.pow(t, 0.8);
}

export interface DigitalCounterProps {
  /** Whole seconds to show. */
  value: number;
  /** Clock mode: 23:59:59 -> 00:00:00 counts as moving forward. */
  cyclic?: boolean;
  /** 0–100. */
  bounce: number;
  /** Milliseconds between one rolling column and the next. */
  stagger: number;
  reducedMotion: boolean;
  /** Digits can be dragged and changed with the arrow keys. */
  editable: boolean;
  /** Ask to change the value by `steps` × `weight` seconds. Return false if refused. */
  onAdjust: (weight: number, steps: number) => boolean;
  /** Bump to flash the display three times. */
  flashKey: number;
  /** Accessible name, e.g. "Timer". */
  label: string;
  /** Id of the text that explains how to edit, when it is on screen. */
  describedBy?: string;
}

export default function DigitalCounter({
  value,
  cyclic = false,
  bounce,
  stagger,
  reducedMotion,
  editable,
  onAdjust,
  flashKey,
  label,
  describedBy,
}: DigitalCounterProps) {
  const columns = toColumns(value);

  // What was on screen at the last commit. Read during render to work out
  // which columns are about to change, so they can be staggered units-first.
  const committedValue = useRef(value);
  const committedColumns = useRef(columns);

  const previous = committedValue.current;
  let direction: 1 | -1 = value >= previous ? 1 : -1;
  if (cyclic && Math.abs(value - previous) > DAY_SECONDS / 2) direction = value < previous ? 1 : -1;

  const delays: number[] = new Array(columns.length).fill(0);
  let rank = 0;
  for (let fromRight = 0; fromRight < columns.length; fromRight++) {
    const i = columns.length - 1 - fromRight;
    const before = committedColumns.current[committedColumns.current.length - 1 - fromRight];
    if (!before || before.digit !== columns[i]!.digit) {
      delays[i] = rank * stagger;
      rank++;
    }
  }

  useEffect(() => {
    committedValue.current = value;
    committedColumns.current = toColumns(value);
  }, [value]);

  // Keyboard focus: which column the arrow keys change. Default to minute units.
  const [focusFromRight, setFocusFromRight] = useState(2);
  const [hasFocus, setHasFocus] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const focusedIndex = Math.min(columns.length - 1, Math.max(0, columns.length - 1 - focusFromRight));

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setFocusFromRight((f) => Math.min(columns.length - 1, f + 1));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setFocusFromRight((f) => Math.max(0, f - 1));
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      if (!editable) return;
      const column = columns[focusedIndex];
      if (column) onAdjust(column.weight, e.key === "ArrowUp" ? 1 : -1);
    }
  };

  // Flash three times when asked.
  const [flashScope, animateFlash] = useAnimate<HTMLDivElement>();
  useEffect(() => {
    if (flashKey === 0 || reducedMotion || !flashScope.current) return;
    const controls = animateFlash(
      flashScope.current,
      { opacity: [1, 0.12, 1, 0.12, 1, 0.12, 1] },
      { duration: 1.2, ease: "linear" },
    );
    return () => controls.stop();
  }, [flashKey, reducedMotion, animateFlash, flashScope]);

  const springBounce = springBounceFor(bounce);
  const items: ReactNode[] = [];
  columns.forEach((column, i) => {
    const fromRight = columns.length - 1 - i;
    // Colons sit before minutes tens (fromRight 3) and seconds tens (fromRight 1).
    if (fromRight === 3 || fromRight === 1) {
      items.push(
        <span key={`colon-${fromRight}`} className="tick-colon" aria-hidden="true">
          :
        </span>,
      );
    }
    items.push(
      <Digit
        key={`col-${fromRight}`}
        digit={column.digit}
        base={column.base}
        weight={column.weight}
        direction={direction}
        delay={delays[i] ?? 0}
        springBounce={springBounce}
        reducedMotion={reducedMotion}
        editable={editable}
        focused={hasFocus && i === focusedIndex}
        onAdjust={onAdjust}
        onPick={() => {
          setFocusFromRight(fromRight);
          rootRef.current?.focus({ preventScroll: true });
        }}
      />,
    );
  });

  return (
    <div
      ref={rootRef}
      className="tick-display"
      role="timer"
      aria-label={`${label}: ${formatTime(value)}`}
      aria-describedby={describedBy}
      tabIndex={0}
      data-editable={editable}
      onKeyDown={handleKeyDown}
      onFocus={() => setHasFocus(true)}
      onBlur={() => setHasFocus(false)}
    >
      <div ref={flashScope} className="tick-digits" aria-hidden="true">
        {items}
      </div>
    </div>
  );
}

interface DigitProps {
  digit: number;
  base: number;
  weight: number;
  direction: 1 | -1;
  delay: number;
  springBounce: number;
  reducedMotion: boolean;
  editable: boolean;
  focused: boolean;
  onAdjust: (weight: number, steps: number) => boolean;
  onPick: () => void;
}

interface DragState {
  pointerId: number;
  startY: number;
  y: number;
  height: number;
  committed: number;
  autoSteps: number;
  lastStepAt: number;
  repeating: boolean;
  repeatDelay: number;
  frame: number;
}

function Digit({
  digit,
  base,
  weight,
  direction,
  delay,
  springBounce,
  reducedMotion,
  editable,
  focused,
  onAdjust,
  onPick,
}: DigitProps) {
  // `position` is an unbounded count of steps; the digit shown is position mod base.
  // Rolling up always increases it, so 9 -> 0 still rolls upward.
  const position = useMotionValue(digit);
  const dragOffset = useMotionValue(0);
  const shown = useTransform(() => position.get() + dragOffset.get());
  const velocity = useVelocity(shown);

  const target = useRef(digit);
  const lastDigit = useRef(digit);
  const handledByPointer = useRef(0);

  useEffect(() => {
    const from = lastDigit.current;
    lastDigit.current = digit;
    if (from === digit) return;
    if (handledByPointer.current !== 0) {
      // The drag handler already moved the strip in step with the pointer.
      handledByPointer.current = 0;
      return;
    }
    target.current += rollDistance(from, digit, base, direction);
    if (reducedMotion) {
      position.jump(target.current);
      return;
    }
    animate(position, target.current, {
      type: "spring",
      bounce: springBounce,
      visualDuration: ROLL_DURATION,
      delay: delay / 1000,
    });
    // Only re-run when the digit itself changes; other props are read fresh.
  }, [digit]); // eslint-disable-line react-hooks/exhaustive-deps

  // Vertical motion blur, proportional to how fast the strip moves.
  const rawId = useId();
  const filterId = `tick-blur-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const blurRef = useRef<SVGFEGaussianBlurElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const clearBlur = useRef<number | undefined>(undefined);

  const setBlur = (sigma: number) => {
    const strip = stripRef.current;
    const blur = blurRef.current;
    if (!strip || !blur) return;
    if (sigma < 0.15) {
      strip.style.filter = "none";
      return;
    }
    blur.setAttribute("stdDeviation", `0 ${sigma.toFixed(2)}`);
    strip.style.filter = `url(#${filterId})`;
  };

  useMotionValueEvent(velocity, "change", (v) => {
    if (reducedMotion) return setBlur(0);
    const height = windowRef.current?.offsetHeight ?? 74;
    setBlur(Math.min(3.2, (Math.abs(v) * height) / 260));
    window.clearTimeout(clearBlur.current);
    clearBlur.current = window.setTimeout(() => setBlur(0), 90);
  });

  useEffect(() => () => window.clearTimeout(clearBlur.current), []);

  // ---- Dragging ---------------------------------------------------------
  const drag = useRef<DragState | null>(null);

  const rubberBand = (r: number) => {
    const a = Math.abs(r);
    if (a <= 0.5) return r;
    return Math.sign(r) * Math.min(0.75, 0.5 + (a - 0.5) * 0.25);
  };

  /** Turn the pointer position (+ any held-down repeats) into whole steps. */
  const syncDrag = (fromPointer: boolean) => {
    const s = drag.current;
    if (!s) return;
    const total = (s.startY - s.y) / s.height + s.autoSteps;
    const wanted = Math.round(total);
    if (wanted !== s.committed) {
      const diff = wanted - s.committed;
      if (fromPointer) handledByPointer.current = diff;
      if (onAdjust(weight, diff)) {
        s.committed = wanted;
        s.lastStepAt = performance.now();
        if (fromPointer) {
          // Follow the pointer 1:1: move the strip now, not after React re-renders.
          target.current += diff;
          position.jump(target.current);
          s.repeating = false;
          s.repeatDelay = REPEAT_START;
        }
      } else {
        handledByPointer.current = 0;
        if (!fromPointer) s.autoSteps -= Math.sign(diff); // refused at a limit: don't bank it
      }
    }
    dragOffset.set(rubberBand(total - s.committed));
  };

  const holdLoop = () => {
    const s = drag.current;
    if (!s) return;
    const displaced = (s.startY - s.y) / s.height;
    const wait = s.repeating ? s.repeatDelay : HOLD_DELAY;
    if (Math.abs(displaced) >= 0.5 && performance.now() - s.lastStepAt >= wait) {
      s.autoSteps += Math.sign(displaced);
      if (s.repeating) s.repeatDelay = Math.max(REPEAT_MIN, s.repeatDelay * 0.8);
      s.repeating = true;
      s.lastStepAt = performance.now();
      syncDrag(false);
    }
    s.frame = requestAnimationFrame(holdLoop);
  };

  const endDrag = () => {
    const s = drag.current;
    if (!s) return;
    cancelAnimationFrame(s.frame);
    drag.current = null;
    handledByPointer.current = 0;
    if (reducedMotion) dragOffset.jump(0);
    else animate(dragOffset, 0, { type: "spring", bounce: springBounce, visualDuration: 0.3 });
  };

  useEffect(() => {
    if (!editable) endDrag();
  }, [editable]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    onPick();
    if (!editable) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      y: e.clientY,
      height: e.currentTarget.offsetHeight || 74,
      committed: 0,
      autoSteps: 0,
      lastStepAt: performance.now(),
      repeating: false,
      repeatDelay: REPEAT_START,
      frame: 0,
    };
    drag.current.frame = requestAnimationFrame(holdLoop);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = drag.current;
    if (!s || s.pointerId !== e.pointerId) return;
    s.y = e.clientY;
    syncDrag(true);
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === e.pointerId) endDrag();
  };

  return (
    <div
      ref={windowRef}
      className="tick-window"
      data-editable={editable}
      data-focused={focused}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
    >
      <svg className="tick-filter" aria-hidden="true" focusable="false">
        <filter id={filterId} x="0" y="-20%" width="100%" height="140%">
          <feGaussianBlur ref={blurRef} stdDeviation="0 0" />
        </filter>
      </svg>
      <div ref={stripRef} className="tick-strip">
        {Array.from({ length: base }, (_, n) => (
          <Cell key={n} n={n} base={base} shown={shown} />
        ))}
      </div>
    </div>
  );
}

/** One symbol on the strip. It sits n − position steps below the window's centre, wrapped round. */
function Cell({ n, base, shown }: { n: number; base: number; shown: MotionValue<number> }) {
  const y = useTransform(shown, (p) => `${(mod(n - p + base / 2, base) - base / 2) * 100}%`);
  return (
    <motion.span className="tick-cell" style={{ y }}>
      {n}
    </motion.span>
  );
}
