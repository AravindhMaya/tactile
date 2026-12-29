import { createBloom } from "./bloom";
import { buildProgram, readPoints, upload, type Program } from "./gl";
import type { Motion } from "./motion";
import { gradeColors, type OrbColors, type OrbLook, type OrbSettings } from "./settings";
import { PROGRAMS } from "./shaders";
import { SCREEN, meshPoints, noise, swarmPoints, threadPoints } from "./shapes";

export interface Picture {
  look: OrbLook;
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

const START_ROWS = 104;

/** A small orb can't hold as many rows, or the dots merge into a pattern of their own. */
function amountFor({ look, size, settings }: Picture): number {
  if (look === "swarm") return Math.min(settings.particles, Math.round(size * 60));
  return look === "mesh" || look === "threads" ? Math.min(settings.density, Math.max(16, Math.round(size * 0.6))) : 0;
}

function pointsFor(look: OrbLook, amount: number): Float32Array {
  if (look === "mesh") return meshPoints(amount);
  if (look === "threads") return threadPoints(amount);
  return look === "swarm" ? swarmPoints(amount) : SCREEN;
}

/** Draws the orb on one WebGL context. `draw` returns false when the graphics card can't do it. */
export function createRenderer(gl: WebGLRenderingContext) {
  const scenes = new Map<OrbLook, Scene>();
  let bloom: ReturnType<typeof createBloom> | undefined;

  function sceneFor(look: OrbLook, amount: number): Scene | null {
    let scene = scenes.get(look);
    if (!scene) {
      const [vertex, fragment] = PROGRAMS[look];
      const program = buildProgram(gl, vertex, fragment);
      if (!program) return null;
      scene = { program, points: null, random: null, randomSlot: gl.getAttribLocation(program.handle, "random"), count: 0, amount: -1 };
      scenes.set(look, scene);
    }
    if (scene.amount !== amount) {
      gl.deleteBuffer(scene.points);
      gl.deleteBuffer(scene.random);
      const points = pointsFor(look, amount);
      scene.points = upload(gl, points);
      scene.random = scene.randomSlot >= 0 ? upload(gl, noise(points.length)) : null;
      scene.count = points.length / 3;
      scene.amount = amount;
    }
    return scene;
  }

  return {
    draw(picture: Picture): boolean {
      const { look, pixels, dark, settings, motion } = picture;
      const amount = amountFor(picture);
      const scene = sceneFor(look, amount);
      if (!scene) return false;

      gl.viewport(0, 0, pixels, pixels);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      // Light adds up on a dark surface; on a light one it layers like ink.
      gl.blendFunc(gl.ONE, dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(scene.program.handle);

      // Fewer rows get larger dots, so a small orb stays as solid as a big one.
      const dotSize = settings.dotSize * (look === "mesh" ? Math.max(1, Math.min(settings.density, START_ROWS) / amount) : 1);
      const values: Record<string, number> = { ...settings, ...motion, dotSize, pixels, dark: +dark };
      for (const [name, at] of scene.program.uniforms) {
        if (name === "colors") gl.uniform3fv(at, gradeColors(picture.colors, settings, dark).flat());
        else gl.uniform1f(at, values[name] ?? 0);
      }
      readPoints(gl, 0, scene.points);
      if (scene.random) readPoints(gl, scene.randomSlot, scene.random);
      gl.drawArrays(look === "threads" ? gl.LINES : look === "mesh" || look === "swarm" ? gl.POINTS : gl.TRIANGLES, 0, scene.count);
      if (scene.random) gl.disableVertexAttribArray(scene.randomSlot);

      if (picture.bloom && settings.glow > 0) {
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
