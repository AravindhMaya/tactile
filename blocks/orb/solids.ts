// The solid themes: Plain, Gradient and Clay. Each paints one ball pixel by pixel, with no light of its own,
// so it looks the same on a light and a dark surface. Uniforms are named as in shaders.ts.
import { FLAT, SHARED } from "./shaders";

const BALL = /* glsl */ `${SHARED}
varying vec2 at;
uniform float pixels, shown;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
mat2 spin(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`;

const FLOW = /* glsl */ `${BALL}
uniform float softness, swirl;
// Bends space through itself a few times: broad, silky, and never the same twice.
vec2 silk(vec2 p, float t) {
  for (int i = 1; i < 5; i++) {
    float k = float(i);
    p += vec2(.62 / k * sin(k * 1.15 * p.y + t * (.9 + .13 * k) + k * 1.9 + seed), .62 / k * cos(k * 1.05 * p.x - t * (.7 + .17 * k) + k * 2.7 + seed * 1.7));
  }
  return p;
}
// What sound does to every flowing ball: ripples in to listen, out to speak, a slow whirl to think.
vec2 stir(vec2 p) {
  float r = length(p);
  p *= 1. + voice * .1 * (listen * sin(r * 6. + time * 7.) + speak * sin(r * 6. - time * 7.));
  return spin(think * 1.5 * (1. - min(r, 1.)) * sin(time * .7) + thinkTime * .5) * p * swirl;
}
float ballSize() { return .66 * (1. + .36 * small) * (1. + .012 * sin(time * 1.1) + .05 * voice * speak); }
float edge() { return 3. / (pixels * ballSize()); }
void show(vec3 c, float r) { float a = smoothstep(1. + edge(), 1. - edge(), r); gl_FragColor = vec4(clamp(c, 0., 1.) * a, a) * shown; }
// Near-black would sink into a dark surface, so it is lifted there.
void showTones(vec3 c, float r) { show(dark > .5 ? c + .2 * smoothstep(.22, .08, dot(c, vec3(.3, .6, .1))) : c, r); }
`;

// One tone wanders through the other, like dye in water.
const DRIFT = /* glsl */ `${FLOW}
void main() {
  vec2 p = at / ballSize(), w = silk(stir(p) * 1.15, time * .34 + thinkTime * .4);
  float f = .5 + .5 * sin(w.x * 1.25 + w.y * .8), line = .62 - .5 * energy, wide = .3 * softness;
  vec3 c = mix(colors[0], colors[1], smoothstep(line - wide, line + wide, f) * .8);
  c = mix(c, colors[2], (.45 + .35 * voice) * smoothstep(line + .02, line + .2 + wide, f) * smoothstep(line - .02, line + .02 + .3 * wide, f));
  showTones(c, length(p));
}`;

// Broad creases sweep over the ball, each fading into the next.
const FOLD = /* glsl */ `${FLOW}
void main() {
  vec2 p = at / ballSize(), q = stir(p);
  vec2 bend = .5 * vec2(sin(q.y * 1.7 + time * .31 + seed), cos(q.x * 1.5 - time * .27 + seed));
  vec3 c = colors[0];
  for (int i = 0; i < 4; i++) {
    float k = float(i), a = .7 + k * .55 + .25 * sin(time * .23 + k * 2.) + .5 * think * sin(time * .8 + k) + seed * .37;
    vec2 n = vec2(cos(a), sin(a)), side = vec2(-n.y, n.x);
    float d = dot(q, n) + .55 * dot(bend, side) + (.16 + .3 * energy) * sin(dot(q, side) * 1.9 + time * .4 + k * 1.7) + .62 - k * .4;
    vec3 tone = i == 3 ? mix(colors[1], colors[2], .7) : mix(colors[0], colors[1], .35 + .3 * k);
    c = mix(c, tone, smoothstep(-edge(), edge(), d) * exp(-max(d, 0.) * (2.6 - 1.2 * energy) / max(softness, .2)));
  }
  showTones(c, length(p));
}`;

// The level rises with the voice and sloshes from side to side while thinking.
const TIDE = /* glsl */ `${FLOW}
void main() {
  vec2 p = at / ballSize(), q = spin(think * .75 * sin(time * 2.1)) * p;
  float level = -.34 + energy + .12 * think, tall = .05 + .16 * energy + .05 * think, x = q.x * swirl + seed;
  float soft = edge() + .16 * max(0., softness - 1.);
  float far = level + .17 + .1 * energy + tall * (sin(x * 2.2 - time * 1.05 + 2.) + .4 * sin(x * 4.6 + time * 1.5));
  float near = level + tall * (sin(x * 2.7 + time * 1.3) + .45 * sin(x * 5.3 - time * 1.9));
  vec3 c = mix(colors[0], colors[1], smoothstep(soft, -soft, q.y - far));
  showTones(mix(c, colors[2], smoothstep(soft, -soft, q.y - near)), length(p));
}`;

// Two to four colours folded through each other.
const GRADIENT = /* glsl */ `${FLOW}
uniform float grain, colorCount;
void main() {
  vec2 p = at / ballSize(), w = silk(stir(p) * (.95 + .35 * energy), time * .3 + thinkTime * .45);
  float wide = .38 * softness;
  float one = smoothstep(.5 - wide, .5 + wide, .5 + .5 * sin(w.x * 1.1 + .5 * w.y));
  float two = smoothstep(.83 - .5 * wide, .83 + .5 * wide, .5 + .5 * sin(w.y * 1.25 - .6 * w.x + 1.4 + .8 * voice));
  float three = smoothstep(.81 - .5 * wide, .81 + .5 * wide, .5 + .5 * sin(w.x * .8 + w.y * 1.3 + 3.9));
  // Blended as light, not as paint, so the middle never turns muddy.
  vec3 c = mix(colors[0] * colors[0], colors[1] * colors[1], one);
  if (colorCount > 2.5) c = mix(c, colors[2] * colors[2], two * .92);
  if (colorCount > 3.5) c = mix(c, colors[3] * colors[3], three * .95);
  show(sqrt(c) + grain * (hash(floor(at * 230.)) - .5) * .16, length(p));
}`;

// A matte lump under one soft lamp. Your voice presses into it; the reply pushes back out.
const CLAY = /* glsl */ `${BALL}
uniform float press, lumps, stripes, shadow;
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y);
}
// Distance to the clay. Halved, because the dents bend it: longer steps would jump through a thin edge.
float body(vec3 p) {
  float len = length(p), t = time * .6;
  vec3 n = p / max(len, .001), b = n * 1.3;
  float lump = sin(b.x * 2.6 + t + seed) * sin(b.y * 2.9 - t * .8 + 1.) * sin(b.z * 2.4 + t * .6 + 2.);
  float gap = acos(clamp(dot(n, normalize(vec3(.42 * sin(time * 1.3), .36 * cos(time * 1.05), 1.))), -1., 1.));
  float dent = listen * (.05 + .3 * voice) * (exp(-gap * gap * 5.) - .28 * exp(-(gap - .75) * (gap - .75) * 14.));
  float push = speak * voice * .085 * sin(n.y * 6. + 1.2 * n.x - time * 8.) * (1. - .5 * n.y * n.y);
  float groove = think * .05 * sin(atan(n.x, n.z) * 4. + n.y * 6. * sin(time * .7) + thinkTime * 3.) * (1. - n.y * n.y);
  return (len - (.62 + .035 * lumps * lump + (push + groove - dent) * press)) * .5;
}
void main() {
  vec2 seen = at / (1. + .32 * small);
  vec3 eye = vec3(seen.x, seen.y - .05 * (1. - small), 1.3);
  float gone = 0., near = 1., nearAt = 0.;
  bool hit = false;
  for (int i = 0; i < 72; i++) {
    float d = body(eye - vec3(0., 0., gone));
    if (d < near) { near = d; nearAt = gone; }
    if (d < .0012) { hit = true; break; }
    gone += d;
    if (gone > 2.2) break;
  }
  vec2 g = (at - vec2(.03, -.74)) / vec2(.5 + .05 * energy, .1);
  vec4 ground = vec4(0., 0., 0., min(1., exp(-dot(g, g) * 1.5) * (dark > .5 ? .55 : .26) * shadow * (1. - small)));
  // Just past the edge the clay fades over about a pixel, so its outline stays smooth.
  float cover = hit ? 1. : smoothstep(2.2 / pixels, 0., near);
  if (cover <= 0.) { gl_FragColor = ground * shown; return; }

  vec3 p = eye - vec3(0., 0., hit ? gone : nearAt);
  vec2 e = vec2(.004, 0.);
  vec3 n = normalize(vec3(body(p + e.xyy) - body(p - e.xyy), body(p + e.yxy) - body(p - e.yxy), body(p + e.yyx) - body(p - e.yyx)));
  float grit = noise(p.xy * 46. + p.z * 21.) - .5;
  n = normalize(n + .07 * vec3(grit, noise(p.yx * 52. + 7.) - .5, 0.));
  float lamp = clamp(dot(n, normalize(vec3(-.5, .75, .62))) * .62 + .38, 0., 1.);
  vec3 c = mix(colors[0], colors[1], smoothstep(.42, .58, .5 + .5 * sin(stripes * (p.y * 4.2 + 1.6 * sin(p.x * 2.6 + .8) + 1.2 * p.z) + seed)));
  c *= mix(colors[2] * .62, vec3(1.1), lamp * lamp * (3. - 2. * lamp));
  c += colors[3] * .16 * pow(1. - clamp(n.z, 0., 1.), 2.) * clamp(.3 - n.y, 0., 1.) + .05 * pow(lamp, 14.) + grit * .03;
  gl_FragColor = mix(ground, vec4(clamp(c, 0., 1.), 1.), cover) * shown;
}`;

export const SOLIDS = {
  drift: [FLAT, DRIFT],
  fold: [FLAT, FOLD],
  tide: [FLAT, TIDE],
  gradient: [FLAT, GRADIENT],
  clay: [FLAT, CLAY],
} as const;
