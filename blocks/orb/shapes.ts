// The points each look is built from. Three numbers per point, on a sphere of radius 1.
const TAU = Math.PI * 2;

/** Rows of dots. Each row holds as many as its length allows, so the poles stay clean. */
export function meshPoints(rows: number): Float32Array {
  const out: number[] = [];
  for (let i = 0; i < rows; i++) {
    const down = (Math.PI * (i + 0.5)) / rows;
    const count = Math.max(6, Math.round(2.02 * rows * Math.sin(down)));
    for (let j = 0; j < count; j++) {
      const round = (TAU * j) / count;
      out.push(Math.sin(down) * Math.cos(round), Math.cos(down), Math.sin(down) * Math.sin(round));
    }
  }
  return new Float32Array(out);
}

/** Closed rings, as pairs of points: one pair for each short line. */
export function threadPoints(density: number, steps = 200): Float32Array {
  const out: number[] = [];
  const rings = Math.round(density * 0.6);
  for (let i = 0; i < rings; i++) {
    const down = (Math.PI * (i + 0.5)) / rings;
    for (let j = 0; j < steps; j++)
      for (const end of [j, j + 1]) {
        const round = (TAU * end) / steps;
        out.push(Math.sin(down) * Math.cos(round), Math.cos(down), Math.sin(down) * Math.sin(round));
      }
  }
  return new Float32Array(out);
}

const MOST = 14000;
/** Shares no factor with MOST, so stepping by it visits every point once. */
const STRIDE = 2741;

/** Particles spread evenly over the sphere, in a scattered order: the first few already cover all of it. */
export function swarmPoints(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  for (let j = 0; j < count; j++) {
    const i = (j * STRIDE) % MOST;
    const y = 1 - (2 * (i + 0.5)) / MOST;
    const r = Math.sqrt(1 - y * y);
    out.set([r * Math.cos(i * 2.39996), y, r * Math.sin(i * 2.39996)], j * 3);
  }
  return out;
}

/** Fixed noise from 0 to 1, the same on every load. */
export function noise(length: number): Float32Array {
  return Float32Array.from({ length }, (_, i) => {
    const s = Math.sin(i * 127.1 + 3.7) * 43758.5453;
    return s - Math.floor(s);
  });
}

/** One triangle that covers the whole canvas. */
export const SCREEN = new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]);
