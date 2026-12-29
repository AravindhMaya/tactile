// The Glow theme, and the glow itself. The solid themes are in solids.ts. A uniform always has the name of the motion value or setting it carries,
// so adding a setting means adding it to settings.ts and using it here.

export const SHARED = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float time, energy, voice, listen, think, speak, thinkTime, speakTime, seed, dark;
// 0 at full size, 1 for an icon. A small orb fills its square, folds less and hides its far side.
uniform float small;
uniform vec3 colors[4];
vec3 ramp(float u) {
  u = clamp(u, 0., 1.);
  return u < .5 ? mix(colors[0], colors[1], smoothstep(0., 1., u * 2.)) : mix(colors[1], colors[2], smoothstep(0., 1., u * 2. - 1.));
}
`;

const SPHERE = /* glsl */ `
attribute vec3 point;
uniform float pixels, depth, detail, twist, flow;
varying vec4 tint;
float ripple(vec3 p, float t) {
  return (sin(p.x * 2.3 + p.y * 1.4 + t) + .7 * sin(p.y * 3.1 - p.z * 2.4 - t * 1.2 + 1.2) + .45 * sin(p.z * 4.2 + p.x * 2.6 + t * 1.6 + 2.1)) / 2.15;
}
// How far the surface stands out at p. Your voice travels in toward the front; the reply travels out from it.
float lift(vec3 p) {
  vec3 q = p * detail + seed * vec3(1.7, 2.9, .8);
  float fold = ripple(q + .35 * vec3(ripple(q.yzx, time * .4), ripple(q.zxy, -time * .3), 0.), time * .55);
  float away = acos(clamp(p.z, -1., 1.));
  return fold * (.07 + .16 * energy + .06 * think) * depth
    + (listen * voice * .09 * sin(away * 11. + time * 9.)
    + speak * voice * .13 * sin(away * 7. - time * 11.) * exp(-away * .45)) * (1. - .4 * small);
}
vec3 turn(vec3 p) {
  float a = time * .18 + think * p.y * 1.5 * sin(time * .9) + twist * p.y, c = cos(a), s = sin(a);
  p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
  return vec3(p.x, p.y * .9 - p.z * .436, p.z * .9 + p.y * .436);
}
vec4 place(vec3 q, float radius) { return vec4(q.xy * radius * (1. + .27 * small) * (1. + q.z * .12), 0., 1.); }
// How much of a point shows, from the back (0) to the front (1).
float facing(float front, float back) { return mix(mix(back, 1., front * front), smoothstep(.42, .62, front), small); }
// The colour at u, pulled into veins by flow. On a light surface it sits a little deeper.
vec3 paint(float u, vec3 p, float light) {
  float n = ripple(p * 2.1 + seed, time * .35);
  vec3 c = ramp(u + flow * .5 * n) * (light + flow * pow(1. - abs(n), 5.));
  return dark > .5 ? c : c * .72;
}
float radius() { return (.62 + .05 * energy) / (1. + .22 * max(0., depth - 1.)); }
`;

const MESH = /* glsl */ `${SHARED}${SPHERE}
uniform float dotSize;
void main() {
  float d = lift(point);
  vec3 q = turn(point * (1. + d));
  float front = q.z * .5 + .5;
  gl_Position = place(q, radius());
  gl_PointSize = dotSize * pixels * (.0034 + .0042 * front) * (1. + d * 1.5);
  tint = vec4(paint(.5 - .48 * q.y + d * 1.3 + .12 * sin(time * .4), point, 1. + max(0., d) * 3.), facing(front, .16) * (.75 + .5 * small + d * 2.));
}`;

const THREADS = /* glsl */ `${SHARED}${SPHERE}
void main() {
  float d = lift(point);
  vec3 q = turn(point * (1. + d * 1.25));
  float front = q.z * .5 + .5;
  gl_Position = place(q, radius());
  tint = vec4(paint(.5 + .42 * q.x + d * 1.4, point, 1.35 + max(0., d) * 3.), mix(mix(.08, 1., front), smoothstep(.42, .6, front) * 1.4, small) * (1.05 + d * 2.5));
}`;

// A shell at rest, a tight core while listening, orbiting rings while thinking, a burst while speaking.
const SWARM = /* glsl */ `${SHARED}${SPHERE}
attribute vec3 random;
uniform float dotSize, scatter, burst, rings, tilt, ringWidth;
void main() {
  vec3 shell = turn(point * (1. + .12 * scatter * (random.x - .5) + lift(point) * .8));

  float last = max(rings - 1., 1.), ring = min(floor(random.y * rings), rings - 1.);
  float round = random.z * 6.2832 + time * (1.1 + .7 * ring / last) * (mod(ring, 2.) > .5 ? -1. : 1.);
  float wide = (rings < 1.5 ? .85 : .62 + .4 * ring / last) + .045 * ringWidth * (random.x - .5);
  vec3 orbit = vec3(cos(round) * wide, (fract(random.x * 7.3) - .5) * .06 * ringWidth, sin(round) * wide);
  orbit = vec3(orbit.x, orbit.y * .9 - orbit.z * .42, orbit.z * .9);
  float lean = (ring / last * 2.1 - .9) * tilt, c = cos(lean), s = sin(lean);
  orbit = vec3(orbit.x * c - orbit.y * s, orbit.x * s + orbit.y * c, orbit.z);

  float leaves = speak * step(.45, random.y), out1 = fract(random.x + time * .38);
  vec3 flying = turn(point) * mix(.5, .5 + .72 * burst, out1) * (.78 + .42 * voice);

  vec3 q = mix(shell, shell * (.8 - .14 * voice), listen);
  q = mix(mix(q, orbit, smoothstep(0., 1., think)), flying, leaves);
  float front = clamp(q.z * .5 + .5, 0., 1.);
  gl_Position = place(q, .7);
  gl_PointSize = dotSize * pixels * (.0034 + .0052 * front) * (.6 + random.z * .8);
  float u = mix(.5 - .5 * q.y + .2 * (random.x - .5), ring / last, think);
  tint = vec4(paint(u, point, 1.15), mix(.2, 1., front * front) * (1. + .5 * small) * mix(1., 1. - out1 * .85, leaves) * smoothstep(1., .86, length(gl_Position.xy)));
}`;

const DOT = /* glsl */ `precision mediump float;
varying vec4 tint;
uniform float shown;
void main() {
  float a = smoothstep(.5, .28, length(gl_PointCoord - .5)) * tint.a * shown;
  gl_FragColor = vec4(tint.rgb * a, a);
}`;

const LINE = /* glsl */ `precision mediump float;
varying vec4 tint;
uniform float shown;
void main() {
  float a = clamp(tint.a, 0., 1.) * shown;
  gl_FragColor = vec4(tint.rgb * a, a);
}`;

const FLAT = /* glsl */ `attribute vec3 point;
varying vec2 at;
void main() { at = point.xy; gl_Position = vec4(point.xy, 0., 1.); }`;

// Silk and Curtain add up light on a dark surface and layer ink on a light one.
const GLASS = /* glsl */ `
varying vec2 at;
// 1, or less while this form fades into another.
uniform float shown;
vec3 light = vec3(0.), ink = vec3(0.);
float cover = 0.;
void add(vec3 c, float amount, float weight) { light += c * amount; ink += c * amount; cover += amount * weight; }
void finish() {
  light = 1. - exp(-light * 1.55);
  cover = clamp(cover, 0., 1.);
  gl_FragColor = dark > .5 ? vec4(light, max(light.r, max(light.g, light.b))) : vec4(ink / max(max(ink.r, max(ink.g, ink.b)), .001) * .82 * cover, cover);
  gl_FragColor *= shown;
}
float hair(float away, float width) { float l = width / (abs(away) + width); return l * l; }
`;

const SILK = /* glsl */ `${SHARED}${GLASS}
uniform float ribbons, foldIn, waves, sheen, line;
void main() {
  vec2 p = at / (.7 * (1. + .3 * small));
  float r = length(p), a = atan(p.y, p.x);
  for (int i = 0; i < 14; i++) {
    float k = float(i);
    if (k >= ribbons) break;
    float slide = (.22 + .05 * k) * (mod(k, 2.) * 2. - 1.) * (time + 2.2 * thinkTime);
    float dip = .5 + .5 * sin(a * (waves + mod(k, 3.)) + slide + k * 1.9 + seed * (k + 1.) + .8 * sin(a + time * .3 + k));
    float deep = min(.92, (.13 + .42 * energy + .12 * think) * (.45 + .55 * fract(k * .37)) * foldIn);
    float shiver = .02 * voice * (listen * sin(a * 9. + time * 8.) + speak * sin(a * 9. - time * 8.));
    float inside = .985 - deep * dip * dip - shiver - r;
    float sheet = smoothstep(1., .96, r) * step(inside, 0.) * exp(inside * (9. - 3. * energy)) * .34 * sheen;
    float amount = (hair(inside, .006 * line * (1. + small)) * .9 + sheet) * (1. - .55 * small) * smoothstep(1.02, .985, r) * sqrt(8. / ribbons);
    add(ramp(fract(k * .29 + .08 * (time + 3. * thinkTime)) * .5 + .25 + .25 * sin(a + k + time * .2)), amount, .8);
  }
  add(ramp(.5 + .5 * sin(a + time * .5)), smoothstep(1.012, .995, r) * smoothstep(.86, 1., r) * .45, 1.1);
  finish();
}`;

const CURTAIN = /* glsl */ `${SHARED}${GLASS}
uniform float height, layers, tightness, line, glass;
void main() {
  vec2 p = at / (.7 * (1. + .3 * small));
  float r = length(p), ball = smoothstep(1., .985, r), edge = pow(max(0., 1. - p.x * p.x), 1.4);
  float slide = 1.5 * time + 1.2 * speakTime + 1.6 * thinkTime, x = p.x * tightness;
  for (int i = 0; i < 40; i++) {
    if (float(i) >= layers) break;
    float k = float(i) / max(layers - 1., 1.);
    float tall = (.06 + .95 * energy + .1 * think) * edge * (1. - .55 * k) * height;
    float y = tall * (.62 * sin(x * 3.4 + slide + k * 1.9 + seed) + .33 * sin(x * 7.3 - slide * 1.5 + k * 3.1 + seed * 2.3) + .12 * sin(x * 13. + slide * 2. + k * 4.));
    float amount = hair(p.y - y, .0045 * line * (1. + 4. * small)) * (.9 - .6 * k) + exp(-abs(p.y - y) * (9. - 4. * energy)) * .05 * edge;
    add(ramp(p.x * .42 + .5 + .3 * (k - .5) + .12 * sin(time * .5)), amount * ball * smoothstep(1., .72, abs(p.x)) * sqrt(22. / layers), .8);
  }
  light += hair(p.y, .007) * edge * ball * (.28 + .4 * voice);
  add(ramp(.5 + .5 * p.x - .2 * p.y), ball * pow(clamp(r, 0., 1.), 9.) * glass * .55, .9);
  add(colors[1], ball * .05 * glass, 1.);
  finish();
}`;

/** One direction of a soft blur. */
export const BLUR = /* glsl */ `precision mediump float;
varying vec2 at;
uniform sampler2D image;
uniform vec2 reach;
void main() {
  vec2 p = at * .5 + .5;
  gl_FragColor = texture2D(image, p) * .227
    + (texture2D(image, p + reach * 1.385) + texture2D(image, p - reach * 1.385)) * .316
    + (texture2D(image, p + reach * 3.231) + texture2D(image, p - reach * 3.231)) * .0703;
}`;

/** Lays a tight and a wide blur back over the orb. */
export const GLOW = /* glsl */ `precision mediump float;
varying vec2 at;
uniform sampler2D image, wide;
uniform float amount, dark;
void main() {
  vec2 p = at * .5 + .5;
  vec4 c = (texture2D(image, p) * .9 + texture2D(wide, p) * 1.25) * amount * smoothstep(1., .72, length(at));
  if (dark > .5) { c.rgb = 1. - exp(-c.rgb); gl_FragColor = vec4(c.rgb, max(c.r, max(c.g, c.b))); }
  else gl_FragColor = min(c * .55, vec4(.8));
}`;

export { FLAT };
export const PROGRAMS = {
  mesh: [MESH, DOT],
  threads: [THREADS, LINE],
  silk: [FLAT, SILK],
  curtain: [FLAT, CURTAIN],
  swarm: [SWARM, DOT],
} as const;
