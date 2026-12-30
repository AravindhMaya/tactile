import { QUALITY, advance, newMotion, nextQuality, stillMotion, toState, type OrbState } from "./motion";
import { createRenderer, type Form } from "./renderer";
import { resolveSettings, toKind, toTheme, type OrbColors, type OrbLook, type OrbPattern, type OrbSettings, type OrbTheme } from "./settings";

export interface OrbInput extends Partial<OrbSettings> {
  state?: OrbState;
  level?: number | { readonly current: number };
  theme?: OrbTheme;
  /** Only in the Glow theme. */
  look?: OrbLook;
  /** Only in the Plain theme. */
  pattern?: OrbPattern;
  colors?: OrbColors;
  dark?: boolean;
}

/** Frames measured before deciding whether the device keeps up. */
const SAMPLE = 45;

/** How long one look or theme takes to fade into another, in seconds. */
const FADE = 0.8;

/** Light text means a dark surface. */
function onDark(el: HTMLElement): boolean {
  const [r = 0, g = 0, b = 0] = getComputedStyle(el).color.match(/[\d.]+/g)?.map(Number) ?? [];
  return r + g + b > 382;
}

/**
 * Runs the orb on a canvas until `stop` is called. `read` returns the latest props, so changing one never restarts it.
 * It rests off screen, holds still under reduced motion, steps its quality down on a slow device,
 * and comes back by itself if the browser takes the graphics card away.
 */
export function runOrb(el: HTMLCanvasElement, read: () => OrbInput, onFail: () => void) {
  const gl = el.getContext("webgl", { alpha: true, antialias: true, depth: false, premultipliedAlpha: true });
  if (!gl) {
    onFail();
    return { refresh() {}, stop() {} };
  }
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motion = newMotion();
  let renderer = createRenderer(gl);
  let frame = 0;
  let last = 0;
  let visible = true;
  let quality = 0;
  let slow = { frames: 0, ms: 0 };
  let dark = true;
  let looked = -Infinity;
  let form: Form | null = null;
  let leaving: Form | null = null;
  let arrived = 1;

  function draw(now: number) {
    const size = el.clientWidth;
    if (!size || gl!.isContextLost()) return;
    const input = read();
    const step = QUALITY[quality]!;
    // An icon is cheap to draw, so it always gets every pixel of the screen.
    const pixels = Math.round(size * Math.min(window.devicePixelRatio || 1, size <= 96 ? 3 : step.ratio));
    // Both sides: a new canvas is 300 by 150, so its width alone can already match.
    if (el.width !== pixels || el.height !== pixels) el.width = el.height = pixels;
    // The surface rarely changes, so its colour is read twice a second and not every frame.
    if (now - looked > 500) {
      dark = onDark(el);
      looked = now;
    }
    const theme = toTheme(input.theme);
    const next: Form = { theme, kind: toKind(theme, input.look, input.pattern), colors: input.colors };
    if (form && form.kind !== next.kind && !calm.matches) {
      leaving = form;
      arrived = 0;
    }
    form = next;
    if (arrived >= 1) leaving = null;
    const drawn = renderer.draw({
      form, leaving, arrived: arrived * arrived * (3 - 2 * arrived), pixels, size, bloom: step.bloom,
      dark: input.dark ?? dark,
      settings: resolveSettings(input),
      motion: calm.matches ? stillMotion(toState(input.state)) : motion,
    });
    if (!drawn && !gl!.isContextLost()) {
      stop();
      onFail();
    }
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const ms = now - last;
    last = now;
    const input = read();
    const { speed, reactivity } = resolveSettings(input);
    const level = typeof input.level === "object" ? input.level?.current : input.level;
    // A tab that slept must not jump, so one step is capped.
    const dt = Math.min(0.05, ms / 1000);
    advance(motion, toState(input.state), level, dt, speed, reactivity);
    arrived = Math.min(1, arrived + dt / FADE);
    if (ms < 250) slow = { frames: slow.frames + 1, ms: slow.ms + ms };
    if (slow.frames === SAMPLE) {
      quality = nextQuality(quality, slow.ms / SAMPLE);
      slow = { frames: 0, ms: 0 };
    }
    draw(now);
  }

  function rest() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  /** Starts, rests or paints one still frame, whichever fits now. */
  function settle() {
    rest();
    looked = -Infinity;
    if (calm.matches) {
      arrived = 1;
      return draw(performance.now());
    }
    if (!visible) return;
    last = performance.now();
    slow = { frames: 0, ms: 0 };
    frame = requestAnimationFrame(tick);
  }

  const lost = (e: Event) => {
    // Without this the browser never gives the card back.
    e.preventDefault();
    rest();
  };
  const restored = () => {
    renderer = createRenderer(gl);
    settle();
  };
  const refresh = () => {
    if (!frame) draw(performance.now());
  };
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    settle();
  });
  const sizer = new ResizeObserver(refresh);
  function stop() {
    rest();
    watcher.disconnect();
    sizer.disconnect();
    calm.removeEventListener("change", settle);
    el.removeEventListener("webglcontextlost", lost);
    el.removeEventListener("webglcontextrestored", restored);
    renderer.dispose();
  }

  el.addEventListener("webglcontextlost", lost);
  el.addEventListener("webglcontextrestored", restored);
  calm.addEventListener("change", settle);
  watcher.observe(el);
  sizer.observe(el);
  settle();
  return { refresh, stop };
}
