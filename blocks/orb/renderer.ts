import { createBloom } from "./bloom";
import { amountFor, smallness } from "./fit";
import { buildProgram, readPoints, upload, type Program } from "./gl";
import type { Motion } from "./motion";
import { gradeColors, type OrbColors, type OrbKind, type OrbSettings, type OrbTheme } from "./settings";
import { PROGRAMS } from "./shaders";
import { SOLIDS } from "./solids";
import { SCREEN, meshPoints, noise, swarmPoints, threadPoints } from "./shapes";

export interface Picture {
  theme: OrbTheme;
  kind: OrbKind;
  /** Width of the canvas, in device pixels. */
  pixels: number;
  /** Width on the page, in CSS pixels. */
  size: number;
  dark: boolean;
  bloom: boolean;
  colors?: OrbColors;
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

  return {
    draw(picture: Picture): boolean {
      const { theme, kind, pixels, dark, settings, motion } = picture;
      const amount = amountFor(kind, picture.size, settings);
      const scene = sceneFor(kind, amount);
      if (!scene) return false;

      gl.viewport(0, 0, pixels, pixels);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      // Light adds up on a dark surface. Ink on a light one, and the solid themes, cover what is behind them.
      const shines = theme === "glow";
      gl.blendFunc(gl.ONE, shines && dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(scene.program.handle);

      // Fewer dots are drawn larger, so a small orb stays as solid as a big one.
      const spread = kind === "mesh" ? Math.min(settings.density, START_ROWS) / amount : kind === "swarm" ? Math.sqrt(Math.min(settings.particles, START_PARTICLES) / amount) : 1;
      const dotSize = settings.dotSize * Math.max(1, spread);
      const values: Record<string, number> = { ...settings, ...motion, dotSize, pixels, small: smallness(picture.size), dark: +dark };
      for (const [name, at] of scene.program.uniforms) {
        if (name === "colors") gl.uniform3fv(at, gradeColors(theme, picture.colors, settings, dark).flat());
        else gl.uniform1f(at, values[name] ?? 0);
      }
      readPoints(gl, 0, scene.points);
      if (scene.random) readPoints(gl, scene.randomSlot, scene.random);
      gl.drawArrays(kind === "threads" ? gl.LINES : kind === "mesh" || kind === "swarm" ? gl.POINTS : gl.TRIANGLES, 0, scene.count);
      if (scene.random) gl.disableVertexAttribArray(scene.randomSlot);

      if (shines && picture.bloom && settings.glow > 0) {
        bloom ??= createBloom(gl);
        bloom?.draw(pixels, settings.glow * (1.1 + 2.2 * motion.voice + 0.5 * motion.think), dark);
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
