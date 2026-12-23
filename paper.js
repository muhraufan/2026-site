// The box of paper: every piece, how it is cut, how it is painted.
import * as THREE from './lib/three.module.min.js';

/* ---------- scissors ---------- */
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const setSeed = (s) => { seed = s; };
const V = (x, y) => new THREE.Vector2(x, y);

// Real scissors cut a curve as a run of short, nearly straight snips.
function snip(pts, step, jit) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], d = a.distanceTo(b);
    const n = Math.max(1, Math.round(d / step));
    for (let j = 0; j < n; j++) {
      const t = j / n + (j ? (rnd() - 0.5) * 0.3 / n : 0);
      const nx = -(b.y - a.y) / (d || 1), ny = (b.x - a.x) / (d || 1), k = (rnd() - 0.5) * 2 * jit;
      out.push(V(a.x + (b.x - a.x) * t + nx * k, a.y + (b.y - a.y) * t + ny * k));
    }
  }
  return out;
}
const poly = (...c) => { const p = []; for (let i = 0; i < c.length; i += 2) p.push(V(c[i], c[i + 1])); return p; };
function arc(cx, cy, rx, ry, a0, a1, n) {
  const p = []; let a = a0; const d = (a1 - a0) / n;
  for (let i = 0; i <= n; i++) { a = a0 + d * i + (i && i < n ? (rnd() - 0.5) * d * 0.35 : 0); const k = 1 + (rnd() - 0.5) * 0.018; p.push(V(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k)); }
  return p;
}
const PI = Math.PI;
const rect = (w, h, j = 0.018) => snip(poly(-w / 2 + (rnd() - 0.5) * 0.05, -h / 2, w / 2, -h / 2 + (rnd() - 0.5) * 0.05, w / 2 + (rnd() - 0.5) * 0.05, h / 2, -w / 2, h / 2 + (rnd() - 0.5) * 0.05), 1.3, j);
const round = (w, h, r, n = 4) => [...arc(w / 2 - r, h / 2 - r, r, r, 0, PI / 2, n), ...arc(-w / 2 + r, h / 2 - r, r, r, PI / 2, PI, n), ...arc(-w / 2 + r, -h / 2 + r, r, r, PI, 1.5 * PI, n), ...arc(w / 2 - r, -h / 2 + r, r, r, 1.5 * PI, 2 * PI, n)];
const circle = (r, n = 26) => arc(0, 0, r, r, 0, 2 * PI * (1 - 1 / n), n - 1);
const half = (r, n = 15) => arc(0, -r * 0.42, r, r, 0, PI, n);
const quarter = (r, n = 9) => [V(-r / 2, -r / 2), ...arc(-r / 2, -r / 2, r, r, 0, PI / 2, n)];
function scallop(w, h, n) { // a wave, or an awning, depending on which way up it is
  const p = [V(-w / 2, -h / 2), V(w / 2, -h / 2)], s = w / n;
  for (let i = 0; i < n; i++) p.push(...arc(w / 2 - s * (i + 0.5), h / 2 - s * 0.42, s / 2, s * 0.42, 0.12, PI - 0.12, 5));
  return p;
}
function leafShape(w, h) { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push(V(Math.sin(t * PI) ** 0.8 * w / 2 * (1 + (rnd() - 0.5) * 0.12), (t - 0.5) * h)); } for (let i = 7; i > 0; i--) { const t = i / 8; p.push(V(-(Math.sin(t * PI) ** 0.8) * w / 2 * (1 + (rnd() - 0.5) * 0.12), (t - 0.5) * h)); } return p; }
function ogee(w, h) { const s = h * 0.56 - h / 2; return [V(-w / 2, -h / 2), V(w / 2, -h / 2), V(w / 2, s), V(w * 0.47, s + h * 0.13), V(w * 0.37, s + h * 0.23), V(w * 0.2, s + h * 0.33), V(w * 0.07, s + h * 0.39), V(0, h / 2), V(-w * 0.07, s + h * 0.39), V(-w * 0.2, s + h * 0.33), V(-w * 0.37, s + h * 0.23), V(-w * 0.47, s + h * 0.13), V(-w / 2, s)]; }
const blob = (w, h) => [...arc(w * 0.3, -h * 0.12, w * 0.2, h * 0.36, -PI / 2, PI * 0.55, 5), ...arc(0, h * 0.08, w * 0.24, h * 0.42, 0.3, PI - 0.4, 6), ...arc(-w * 0.3, -h * 0.14, w * 0.2, h * 0.34, PI * 0.5, PI * 1.5, 5)];
const drop = (w, h) => [...arc(0, -h * 0.16, w / 2, h * 0.34, -PI, 0, 8), V(w * 0.36, h * 0.1), V(w * 0.14, h * 0.32), V(0.02, h / 2), V(-w * 0.16, h * 0.3), V(-w * 0.38, h * 0.08)];
const folder = (w, h) => [V(-w / 2, -h / 2 + 0.12), V(-w / 2 + 0.12, -h / 2), V(w / 2 - 0.12, -h / 2), V(w / 2, -h / 2 + 0.12), V(w / 2, h / 2 - 0.42), V(w / 2 - 0.12, h / 2 - 0.3), V(-w * 0.05, h / 2 - 0.3), V(-w * 0.14, h / 2), V(-w / 2 + 0.14, h / 2), V(-w / 2, h / 2 - 0.14)];
const torso = (w, h) => [V(-w * 0.47, -h / 2), V(w * 0.47, -h / 2 + 0.03), V(w / 2, h * 0.12), V(w * 0.46, h * 0.33), V(w * 0.33, h * 0.46), V(w * 0.12, h / 2), V(-w * 0.12, h / 2), V(-w * 0.34, h * 0.46), V(-w * 0.47, h * 0.32), V(-w / 2, h * 0.1)];
const hairLong = (w, h) => [V(-w * 0.5, -h * 0.4), V(-w * 0.43, -h * 0.5), V(-w * 0.3, -h * 0.44), V(-w * 0.17, -h * 0.5), V(0, -h * 0.45), V(w * 0.16, -h * 0.5), V(w * 0.3, -h * 0.43), V(w * 0.42, -h * 0.5), V(w * 0.52, -h * 0.4), V(w * 0.47, -h * 0.1), ...arc(0, h * 0.08, w * 0.46, h * 0.42, 0, PI, 9), V(-w * 0.47, -h * 0.1)];
const bob = (w, h) => [V(-w / 2, -h / 2), V(-w * 0.2, -h * 0.46), V(w * 0.2, -h / 2), V(w / 2, -h * 0.46), ...arc(0, 0, w / 2, h / 2, 0, PI, 10)];
const crop = (w, h) => [V(-w / 2, -h / 2), V(-w * 0.3, -h * 0.1), V(-w * 0.05, -h * 0.25), V(w * 0.25, -h * 0.05), V(w / 2, -h / 2), ...arc(0, -h * 0.05, w / 2, h * 0.55, 0.1, PI - 0.1, 8)];
const hand = () => [V(-0.4, -1.9), V(0.4, -1.88), V(0.43, -0.35), V(0.74, -0.02), V(1.0, 0.42), V(0.9, 0.56), V(0.74, 0.5), V(0.5, 0.2), V(0.47, 0.62), V(0.5, 1.12), V(0.4, 1.24), V(0.28, 1.14), V(0.22, 0.62), V(0.17, 1.3), V(0.05, 1.42), V(-0.06, 1.3), V(-0.05, 0.62), V(-0.16, 1.2), V(-0.28, 1.28), V(-0.37, 1.16), V(-0.29, 0.56), V(-0.45, 0.94), V(-0.57, 0.96), V(-0.62, 0.84), V(-0.5, 0.1), V(-0.43, -0.4)];

/* ---------- paint ---------- */
export const C = {
  orange: '#ee5b2b', blue: '#5f93c9', ink: '#262226', skin: '#dc9a6b', olive: '#6d7038', grey: '#a9a59f', cream: '#f6ead0', navy: '#24386b', sky: '#7fb8de', cobalt: '#2f6bd6',
  pink: '#f3a3b3', red: '#d93a2f', mustard: '#f4b42c', lilac: '#b8a6dd', teal: '#1f8f8a', green: '#3c9457', forest: '#1f5a45', white: '#fbf6ea', brown: '#8a5a38', stone: '#d8d3c8',
};
// name: [outline, colour, texture, belongs to him]
const CUT = {
  cap: [() => half(0.66, 11), C.orange, 'g', 1], brim: [() => round(1.06, 0.24, 0.11, 3), C.blue, 'g', 1], hair: [() => hairLong(1.36, 1.5), C.ink, 'g', 1],
  face: [() => arc(0, 0, 0.45, 0.5, 0, 2 * PI * 0.93, 14), C.skin, 'i', 1], body: [() => torso(1.36, 1.42), C.olive, 'g', 1],
  armL: [() => round(0.33, 1.16, 0.15, 3), C.olive, 'i', 1], armR: [() => round(0.33, 1.16, 0.15, 3), C.olive, 'g', 1],
  legL: [() => rect(0.47, 1.22), C.ink, 'i', 1], legR: [() => rect(0.47, 1.22), C.ink, 'g', 1],
  shoeL: [() => half(0.34, 7), C.grey, 'i', 1], shoeR: [() => half(0.34, 7), C.grey, 'g', 1],
  page: [() => rect(3.4, 4.4, 0.01), C.cream, 'i'], tower1: [() => rect(1.3, 4.6), C.navy, 'g'], tower2: [() => rect(1.25, 3.7), C.sky, 'g'], tower3: [() => rect(1.2, 3.0), C.pink, 'g'],
  slab: [() => round(2.7, 1.8, 0.3, 4), C.red, 'g'], sun: [() => circle(1.25), C.mustard, 'g'], halfO: [() => half(1.5), C.orange, 'g'], halfL: [() => half(1.5), C.lilac, 'g'],
  moon: [() => circle(0.62, 17), C.white, 'i'], dotR: [() => circle(0.42, 13), C.red, 'i'], dotB: [() => circle(0.42, 13), C.teal, 'g'],
  disc2: [() => circle(1.35), C.stone, 'g'], disc: [() => circle(1.0, 22), C.ink, 'g'], ring: [() => circle(0.36, 12), C.sky, 'i'],
  triG: [() => snip(poly(-1.1, -1.2, 1.1, -1.17, 0.04, 1.25), 0.8, 0.03), C.green, 'g'], triF: [() => snip(poly(-0.8, -0.9, 0.8, -0.88, -0.03, 0.95), 0.8, 0.02), C.forest, 'g'],
  triW: [() => snip(poly(-0.5, -0.52, 0.52, -0.5, 0, 0.56), 0.8, 0.012), C.white, 'i'], triR: [() => snip(poly(-0.5, -0.5, 0.52, -0.52, 0.01, 0.55), 0.8, 0.012), C.red, 'g'],
  bar1: [() => rect(5.2, 0.24, 0.012), C.ink, 'g'], bar2: [() => rect(4.4, 0.36, 0.014), C.brown, 'g'], bar3: [() => rect(3.6, 0.3, 0.012), C.white, 'i'], bar4: [() => rect(2.5, 0.34, 0.012), C.mustard, 'i'],
  q1: [() => quarter(1.7), C.teal, 'g'], q2: [() => quarter(1.3), C.pink, 'i'], arch: [() => ogee(2.3, 3.4), C.navy, 'i'],
  key1: [() => round(0.98, 0.98, 0.16, 3), C.white, 'i'], key2: [() => round(0.98, 0.98, 0.16, 3), C.stone, 'g'], key3: [() => round(0.98, 0.98, 0.24, 3), C.cobalt, 'g'],
  wave1: [() => scallop(5.8, 1.0, 7), C.sky, 'g'], wave2: [() => scallop(5.8, 1.0, 6), C.cobalt, 'g'], cloud: [() => blob(2.3, 1.15), C.white, 'i'],
  leaf: [() => leafShape(0.66, 1.6), C.green, 'g'], leaf2: [() => leafShape(0.6, 1.3), C.forest, 'i'], drop: [() => drop(0.72, 1.1), C.mustard, 'g'], folder: [() => folder(3.8, 2.5), C.cobalt, 'g'],
  frame: [() => round(3.2, 3.2, 0.72, 5), C.ink, 'g'],
  // what he loves, and the phone he keeps checking
  camera: [() => [V(-0.8, -0.5), V(0.8, -0.5), V(0.82, 0.36), V(0.42, 0.38), V(0.32, 0.6), V(-0.3, 0.6), V(-0.4, 0.38), V(-0.8, 0.36)], C.ink, 'g'], ball: [() => circle(0.5, 18), C.white, 'i'], play: [() => round(1.6, 1.12, 0.26, 4), C.red, 'g'], phone: [() => round(1.2, 2.2, 0.2, 4), C.ink, 'g'],
};
// The only new pieces of the year: people.
const PEOPLE = [];
const kin = [['#e2ab7f', C.mustard], ['#c98a5e', C.teal], ['#f2cba6', C.lilac]];
kin.forEach(([s, c], i) => { CUT['hand' + i] = [hand, s, 'i', 2]; CUT['sleeve' + i] = [() => rect(1.12, 2.6), c, 'g', 2]; });
[['#e7b48c', C.teal, crop, '#3a2a22'], ['#dba274', C.mustard, crop, C.ink], ['#ecbf98', C.lilac, bob, C.ink], ['#c98a5e', C.red, crop, C.ink], ['#d79a6c', C.sky, bob, '#2b201c'], ['#b97b50', C.pink, crop, '#2b201c']].forEach(([s, c, h, hc], i) => {
  CUT['pb' + i] = [() => torso(1.4, 1.7), c, 'g', 2]; CUT['ph' + i] = [() => arc(0, 0, 0.45, 0.5, 0, 2 * PI * 0.93, 14), s, 'i', 2];
  CUT['pt' + i] = [h === bob ? () => bob(1.2, 1.24) : () => crop(1.04, 0.66), hc, 'g', 2]; CUT['pa' + i] = [() => round(0.33, 1.2, 0.15, 3), c, 'i', 2]; PEOPLE.push(i);
});
export const N_PEOPLE = PEOPLE.length;

const THICK = 0.055;
export const pieces = [], P = {};
export function cutPaper(tex) {
  setSeed(20);
  const edge = new THREE.MeshStandardMaterial({ color: '#efe3cc', roughness: 1 });
  for (const [name, [shape, colour, t, kind]] of Object.entries(CUT)) {
    const s = new THREE.Shape(shape());
    if (name === 'frame') s.holes.push(new THREE.Path(round(2.5, 2.5, 0.5, 5)));
    const g = new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 4 });
    g.translate(0, 0, -THICK / 2);
    const m = new THREE.Mesh(g, [paint(colour, tex[t], name), edge]);
    m.castShadow = m.receiveShadow = true;
    const p = { name, mesh: m, kind: kind || 0, i: pieces.length, pos: m.position, q: m.quaternion, v: new THREE.Vector3(), w: new THREE.Vector3(), tp: new THREE.Vector3(), tq: new THREE.Quaternion(), wait: 0, k: 70 + rnd() * 40, r: rnd(), r2: rnd(), r3: rnd(), fall: 0 };
    m.userData.p = p; pieces.push(p); P[name] = p;
  }
  return pieces;
}
export function paint(colour, map, name = '') {
  const m = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.94, map, bumpMap: map, bumpScale: 1.1 });
  const a = rnd() * 6.28, sc = 0.15 + rnd() * 0.05, ox = rnd(), oy = rnd();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = { value: new THREE.Vector4(Math.cos(a) * sc, Math.sin(a) * sc, ox, oy) };
    // Brush direction differs per sheet, and dry-brush spots let the bare paper through.
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uT;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvec2 _u = vec2(position.x*uT.x - position.y*uT.y, position.x*uT.y + position.y*uT.x) + uT.zw;\nvMapUv = _u;\nvBumpMapUv = _u;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      float g = texture2D(map, vMapUv).r;
      diffuseColor.rgb *= mix(0.72, 1.32, smoothstep(0.3, 0.86, g));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.87, 0.74), smoothstep(0.70, 0.95, g) * 0.42);`);
  };
  m.customProgramCacheKey = () => 'paper';
  return m;
}
