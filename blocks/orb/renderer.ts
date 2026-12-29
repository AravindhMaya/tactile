import { createBloom } from "./bloom";
import { amountFor, smallness } from "./fit";
import { buildProgram, readPoints, upload, type Program } from "./gl";
import type { Motion } from "./motion";
import { gradeColors, type OrbColors, type OrbKind, type OrbSettings, type OrbTheme } from "./settings";
import { PROGRAMS } from "./shaders";
import { SOLIDS } from "./solids";
import { SCREEN, meshPoints, noise, swarmPoints, threadPoints } from "./shapes";

/** One form of the orb. Two overlap while one fades into the other. */
export interface Form {
  theme: OrbTheme;
  kind: OrbKind;
  colors?: OrbColors;
}

export interface Picture {
  form: Form;
  /** The form that is leaving, and how far the new one has arrived, 0 to 1. */
  leaving?: Form | null;
  arrived: number;
  /** Width of the canvas, in device pixels. */
  pixels: number;
  /** Width on the page, in CSS pixels. */
  size: number;
  dark: boolean;
  bloom: boolean;
  settings: OrbSettings;
  motion: Motion;
}

interface Scene {
  program: Program;
  points: WebGLBuffer | null;
  random: WebGLBuffer | null;
  randomSlot: number;
  count: number;
  /** How many rows or particles the points were made for. */
  amount: number;
}

const FORMS = { ...PROGRAMS, ...SOLIDS };
const START_ROWS = 104;
const START_PARTICLES = 7000;

function pointsFor(kind: OrbKind, amount: number): Float32Array {
  if (kind === "mesh") return meshPoints(amount);
  if (kind === "threads") return threadPoints(amount);
  return kind === "swarm" ? swarmPoints(amount) : SCREEN;
}

/** Draws the orb on one WebGL context. `draw` returns false when the graphics card can't do it. */
export function createRenderer(gl: WebGLRenderingContext) {
  const scenes = new Map<OrbKind, Scene>();
  let bloom: ReturnType<typeof createBloom> | undefined;

  function sceneFor(kind: OrbKind, amount: number): Scene | null {
    let scene = scenes.get(kind);
    if (!scene) {
      const [vertex, fragment] = FORMS[kind];
      const program = buildProgram(gl, vertex, fragment);
      if (!program) return null;
      scene = { program, points: null, random: null, randomSlot: gl.getAttribLocation(program.handle, "random"), count: 0, amount: -1 };
      scenes.set(kind, scene);
    }
    if (scene.amount !== amount) {
      gl.deleteBuffer(scene.points);
      gl.deleteBuffer(scene.random);
      const points = pointsFor(kind, amount);
      scene.points = upload(gl, points);
      scene.random = scene.randomSlot >= 0 ? upload(gl, noise(points.length)) : null;
      scene.count = points.length / 3;
      scene.amount = amount;
    }
    return scene;
  }

  /** Draws one form, `shown` from 0 to 1, over what is already there. */
  function layer({ theme, kind, colors }: Form, shown: number, { pixels, size, dark, settings, motion }: Picture): boolean {
    const amount = amountFor(kind, size, settings);
    const scene = sceneFor(kind, amount);
    if (!scene) return false;

    // Light adds up on a dark surface. Ink on a light one, and the solid themes, cover what is behind them.
    gl.blendFunc(gl.ONE, theme === "glow" && dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(scene.program.handle);

    // Fewer dots are drawn larger, so a small orb stays as solid as a big one.
    const spread = kind === "mesh" ? Math.min(settings.density, START_ROWS) / amount : kind === "swarm" ? Math.sqrt(Math.min(settings.particles, START_PARTICLES) / amount) : 1;
    const dotSize = settings.dotSize * Math.max(1, spread);
    const values: Record<string, number> = { ...settings, ...motion, dotSize, pixels, shown, small: smallness(size), dark: +dark };
    for (const [name, at] of scene.program.uniforms) {
      if (name === "colors") gl.uniform3fv(at, gradeColors(theme, colors, settings, dark).flat());
      else gl.uniform1f(at, values[name] ?? 0);
    }
    readPoints(gl, 0, scene.points);
    if (scene.random) readPoints(gl, scene.randomSlot, scene.random);
    gl.drawArrays(kind === "threads" ? gl.LINES : kind === "mesh" || kind === "swarm" ? gl.POINTS : gl.TRIANGLES, 0, scene.count);
    if (scene.random) gl.disableVertexAttribArray(scene.randomSlot);
    return true;
  }

  return {
    draw(picture: Picture): boolean {
      const { form, leaving, arrived, pixels, dark, settings, motion } = picture;
      gl.viewport(0, 0, pixels, pixels);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      if (leaving && !layer(leaving, 1 - arrived, picture)) return false;
      if (!layer(form, leaving ? arrived : 1, picture)) return false;

      // The glow follows whichever form shines, so it fades with it.
      const shine = leaving ? (form.theme === "glow" ? arrived : 0) + (leaving.theme === "glow" ? 1 - arrived : 0) : +(form.theme === "glow");
      if (shine > 0 && picture.bloom && settings.glow > 0) {
        bloom ??= createBloom(gl);
        gl.blendFunc(gl.ONE, dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
        bloom?.draw(pixels, shine * settings.glow * (1.1 + 2.2 * motion.voice + 0.5 * motion.think), dark);
      }
      return true;
    },
    dispose() {
      for (const scene of scenes.values()) {
        gl.deleteBuffer(scene.points);
        gl.deleteBuffer(scene.random);
        gl.deleteProgram(scene.program.handle);
      }
      scenes.clear();
      bloom?.dispose();
      bloom = undefined;
    },
  };
}
