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

/**
 * Sizes a canvas for the screen, then paints `paint(frame, lap)` every frame, where `lap` counts laps (it keeps growing).
 * Pauses off screen, and under reduced motion paints one still frame at `stillLap`. Returns the clean-up.
 * `started` keeps the clock across restarts, so changing a prop does not jump the motion.
 */
export function runLoop(el: HTMLCanvasElement, ctx: CanvasRenderingContext2D, side: number, world: number, lapSeconds: number, started: { current: number }, stillLap: number, paint: (frame: Frame, lap: number) => void): () => void {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  el.width = Math.round(side * ratio);
  el.height = Math.round(side * ratio);
  const unit = (side * ratio) / world;
  if (started.current === 0) started.current = performance.now();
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
  const tick = (now: number) => {
    if (visible) draw((now - started.current) / 1000 / lapSeconds);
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
