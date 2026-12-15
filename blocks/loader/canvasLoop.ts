/** What a loader paints with: the 2D context, the text colour, and world units to pixels. */
export interface Frame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Pixels per world unit. */
  unit: number;
  /** The text colour of the canvas. */
  ink: string;
}

/** Where the motion has got to. Keep one per loader, so changing a prop does not jump the motion. */
export interface Clock {
  lap: number;
  last: number;
}
export const newClock = (): Clock => ({ lap: 0, last: 0 });

/**
 * Sizes a canvas for the screen, then paints `paint(frame, lap)` every frame, where `lap` counts laps (it keeps growing).
 * `rate()` is a speed multiplier read every frame, so a loader can slow down smoothly.
 * Pauses off screen, and under reduced motion paints one still frame at `stillLap`. Returns the clean-up.
 */
export function runLoop(el: HTMLCanvasElement, ctx: CanvasRenderingContext2D, side: number, world: number, lapSeconds: number, clock: Clock, stillLap: number, rate: () => number, paint: (frame: Frame, lap: number) => void): () => void {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  el.width = Math.round(side * ratio);
  el.height = Math.round(side * ratio);
  const unit = (side * ratio) / world;
  const draw = (lap: number) => {
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.lineCap = "round";
    paint({ ctx, width: el.width, height: el.height, unit, ink: getComputedStyle(el).color }, lap);
    ctx.globalAlpha = 1;
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    draw(stillLap);
    return () => {};
  }
  let visible = true;
  let frame = 0;
  clock.last = performance.now();
  const tick = (now: number) => {
    // A tab that slept for a while must not jump the motion, so one step is capped.
    const step = Math.min(0.1, Math.max(0, (now - clock.last) / 1000));
    clock.last = now;
    clock.lap += (step / lapSeconds) * rate();
    if (visible) draw(clock.lap);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  const watcher = new IntersectionObserver(([entry]) => (visible = entry?.isIntersecting ?? true));
  watcher.observe(el);
  return () => {
    cancelAnimationFrame(frame);
    watcher.disconnect();
  };
}
