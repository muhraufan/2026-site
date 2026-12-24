// Kaleidoskop 2026. One box of cut paper; every month it is turned and falls into the next picture.
import * as THREE from './lib/three.module.min.js';
import { pieces, P, cutPaper, C, rnd } from './paper.js?v=8c57cef0a4';
import { makeScenes } from './scenes.js?v=8c57cef0a4';
import * as snd from './sound.js?v=8c57cef0a4';
import * as card from './postcard.js?v=8c57cef0a4';
import * as door from './door.js?v=8c57cef0a4';

const $ = (s) => document.querySelector(s);
const q = new URLSearchParams(location.search);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // then nothing sweeps or jumps: pictures change through a short dip to dark
const OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ---------- the room ---------- */
const canvas = $('#stage');
const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, 1, 0.5, 120);
const sun = new THREE.DirectionalLight('#fff', 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
const amb = new THREE.HemisphereLight('#ffffff', '#ffffff', 1.5);
const lamp = new THREE.SpotLight('#ffd9a0', 0, 30, 0.6, 0.8, 1.2);
scene.add(sun, sun.target, amb, lamp, lamp.target);

const load = new THREE.TextureLoader();
const tex = async (f, srgb) => { const t = await load.loadAsync('art/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const [g, i, apr, arsip, oct] = await Promise.all([tex('gouache.webp'), tex('ink.webp'), tex('apr.webp', 1), tex('arsip.webp', 1), tex('oct.webp', 1), document.fonts.load('40px Londrina')]);
cutPaper({ g, i }).forEach((p) => scene.add(p.mesh));
// In the tube the small bright pieces sit nearest the point of the mirrors.
{ const near = 'leaf triR drop ball q2 ring leaf2 triW dotR halfO dotB q1 cap key3 play moon halfL triF brim sun bar4 slab camera triG wave1 key1 disc tower3 wave2 bar3 cloud disc2 frame tower2 key2 folder arch bar2 body armL armR hair page tower1 bar1'.split(' '); let n = 0; near.forEach((k) => { P[k].slot = n++; }); pieces.forEach((p) => { p.slot ??= n++; }); }

// The backdrop: one long sheet, curved up at the back like a photographer's sweep.
const sweep = (() => {
  const prof = []; for (let z = 30; z > -5; z -= 5) prof.push([0, z]); for (let a = 0; a <= 8; a++) prof.push([5 - Math.cos(a / 8 * Math.PI / 2) * 5, -5 - Math.sin(a / 8 * Math.PI / 2) * 5]); for (let y = 10; y < 60; y += 10) prof.push([y, -10]);
  const W = 70, pos = [], idx = [], uv = []; prof.forEach(([y, z], k) => { for (let s = 0; s < 2; s++) { pos.push((s - 0.5) * W * 2, y, z); uv.push(s * W * 2 / 9, k * 0.5); } });
  for (let k = 0; k < prof.length - 1; k++) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: 1, map: i, color: '#f3e7cf' });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'float g = texture2D(map, vMapUv).r; diffuseColor.rgb *= mix(0.93, 1.07, smoothstep(0.35, 0.85, g));'); };
  const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; scene.add(mesh); return mesh;
})();

/* ---------- small helpers glued to pieces: faces, prints, the thread ---------- */
const flat = (geo, col, z = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 1 })); m.position.z = z; return m; };
function face(name, s = 1) {
  const f = new THREE.Group(); f.position.z = 0.04; f.scale.setScalar(s);
  const eg = new THREE.CircleGeometry(0.058, 9), eyes = [-0.16, 0.16].map((x) => { const e = flat(eg, C.ink); e.position.set(x, 0.0, 0); f.add(e); return e; });
  const pts = []; for (let k = 0; k <= 8; k++) { const a = Math.PI * (1.18 + 0.64 * k / 8); pts.push([Math.cos(a) * 0.17, Math.sin(a) * 0.17]); }
  const sh = new THREE.Shape(); pts.forEach(([x, y], k) => k ? sh.lineTo(x, y) : sh.moveTo(x, y)); pts.reverse().forEach(([x, y]) => sh.lineTo(x * 0.8, y * 0.74));
  const mouth = flat(new THREE.ShapeGeometry(sh), C.ink); mouth.material.side = THREE.DoubleSide; mouth.position.y = -0.1; f.add(mouth);
  [-0.29, 0.29].forEach((x) => { const c = flat(new THREE.CircleGeometry(0.085, 9), '#ec7d5a', -0.004); c.position.set(x, -0.13, -0.002); c.material.transparent = true; c.material.opacity = 0.55; f.add(c); });
  P[name].mesh.add(f); return { g: f, eyes, mouth, mood: 1, m: 1, blink: rnd() * 4 };
}
const faces = { me: face('face') }; for (let n = 0; n < 6; n++) faces['p' + n] = face('ph' + n);
// A spare pair of googly eyes that turns any piece into a stranger.
const googly = (() => { const g0 = new THREE.Group(); const pup = [-0.25, 0.25].map((x) => { const w = flat(new THREE.CircleGeometry(0.2, 14), C.white), b = flat(new THREE.CircleGeometry(0.09, 10), C.ink, 0.01); w.position.x = x; w.add(b); g0.add(w); return b; }); g0.scale.setScalar(0); scene.add(g0); return { g: g0, pup, on: 0, s: 0, pos: V3() }; })();
const printMat = new THREE.MeshStandardMaterial({ roughness: 0.75, map: apr, emissive: '#ffffff', emissiveMap: apr, emissiveIntensity: 0.12 });
const print = new THREE.Mesh(new THREE.PlaneGeometry(3.26, 4.24), printMat); print.rotation.y = Math.PI; print.position.z = -0.045; print.receiveShadow = true; P.page.mesh.add(print);
const prints = { apr, arsip, oct };
// The shop sign, lettered on the red sheet.
const sign = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 340; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.727), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1 })); m.position.z = 0.045; m.visible = false; P.slab.mesh.add(m); return { m, set(w) { m.visible = !!w; if (!w || sign.w === w) return; sign.w = w; x.clearRect(0, 0, 512, 340); x.fillStyle = '#fbf1da'; x.font = (w.length > 5 ? 128 : 176) + 'px Londrina'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(256, 178); x.rotate(-0.03); x.fillText(w, 0, 0); x.restore(); t.needsUpdate = true; } }; })();
// Glued on: a lens, a play mark, a football's patches, a phone screen that can say something.
{ const glue = (n, geo, col, x, y, z) => { const m = flat(geo, col, z); m.position.x = x; m.position.y = y; P[n].mesh.add(m); }; const ci = (r, n = 16) => new THREE.CircleGeometry(r, n);
  glue('camera', ci(0.36), C.stone, 0, -0.04, 0.042); glue('camera', ci(0.27), C.ink, 0, -0.04, 0.05); glue('camera', ci(0.13, 9), C.sky, 0.04, 0.02, 0.058); glue('camera', ci(0.07, 7), C.orange, 0.58, 0.18, 0.042); glue('play', ci(0.3, 3), C.white, -0.03, 0, 0.042);
  for (const s of [1, -1]) { glue('ball', ci(0.17, 5), C.ink, 0, 0, 0.042 * s); for (let k = 0; k < 5; k++) glue('ball', ci(0.11, 5), C.ink, Math.cos(k * 1.257 + 0.3) * 0.37, Math.sin(k * 1.257 + 0.3) * 0.37, 0.042 * s); P.ball.mesh.children.slice(s > 0 ? 0 : 6).forEach((m) => { m.material.side = THREE.DoubleSide; }); } }
const screen = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 480; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const mt = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.1, roughness: 0.8 }), m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.9), mt); m.position.z = 0.045; P.phone.mesh.add(m); let was;
  return { t, set(txt = '', bg = '#39404c', ink = '#aab1bd', glow = 0.1) { mt.emissiveIntensity = glow; if (was === txt + bg) return; was = txt + bg; x.fillStyle = bg; x.fillRect(0, 0, 256, 480); x.fillStyle = ink; x.font = '50px Londrina'; x.textAlign = 'center'; x.textBaseline = 'middle'; const l = txt.split('|'); l.forEach((s, k) => x.fillText(s, 128, 240 + (k - (l.length - 1) / 2) * 54)); t.needsUpdate = true; } }; })(); screen.set();
// The crowd in March: grey card, all the same, no faces. Not from the box.
const shades = (() => { const all = [], body = new THREE.Shape(), g0 = new THREE.Group(); [[-0.68, 0], [0.68, 0], [0.74, 2.0], [0.5, 2.5], [0.16, 2.66], [-0.16, 2.66], [-0.5, 2.5], [-0.74, 2.0]].forEach(([x, y], k) => k ? body.lineTo(x, y) : body.moveTo(x, y)); const bg = new THREE.ExtrudeGeometry(body, { depth: 0.05, bevelEnabled: false }), hg = new THREE.CylinderGeometry(0.5, 0.5, 0.05, 16); hg.rotateX(Math.PI / 2); const mB = new THREE.MeshStandardMaterial({ color: '#7d828d', roughness: 1, map: i }), mH = new THREE.MeshStandardMaterial({ color: '#4c505a', roughness: 1 }), mF = new THREE.MeshStandardMaterial({ color: '#e9e4d8', roughness: 1 }), fg = new THREE.CircleGeometry(0.4, 14);
  bg.attributes.uv.array.forEach((v, k, a) => { a[k] = v * 0.2; }); for (let k = 0; k < 14; k++) { const s = new THREE.Group(), b = new THREE.Mesh(bg, mB), h = new THREE.Mesh(hg, mH), f = new THREE.Mesh(fg, mF); h.position.set(0, 3.12, 0.02); f.position.set(0, 3.08, 0.052); b.castShadow = h.castShadow = b.receiveShadow = true; s.add(b, h, f); s.userData = { r: 0, y: -6 }; all.push(s); g0.add(s); } g0.visible = false; scene.add(g0);
  return { g: g0, all, show(list) { g0.visible = true; all.forEach((s, k) => { const l = list[k]; s.visible = !!l; if (l) { s.position.set(l[0], -5, l[1]); s.userData.d = l[2] ?? 0; s.userData.y = 0; s.userData.r = Math.PI; s.rotation.y = Math.PI; } }); }, step(dt, turned, t = 9) { all.forEach((s, k) => { if (!s.visible) return; const u = s.userData; s.position.y = lerp(s.position.y, u.y, 1 - Math.exp(-dt * 6)); const go = turned > 0 && t > turned + k * 0.035; s.rotation.y = lerp(s.rotation.y, go ? u.d : Math.PI, 1 - Math.exp(-dt * 13)); }); }, hide() { g0.visible = false; } }; })();
const thread = (() => { const N = 40, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); const ix = []; for (let k = 0; k < N - 1; k++) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); geo.setIndex(ix); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 6).map((_, k) => k % 3 === 2 ? 1 : 0), 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: C.red, side: THREE.DoubleSide })); m.frustumCulled = false; m.castShadow = true; m.visible = false; scene.add(m);
  return { m, set(a, b, sag, col, cut = 1) { m.visible = true; m.material.color.set(col || C.red); const p = geo.attributes.position; for (let k = 0; k < N; k++) { const t = k / (N - 1) * cut, y = lerp(a.y, b.y, t) - sag * 4 * t * (1 - t), x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t); p.setXYZ(k * 2, x - 0.012, y + 0.028, z); p.setXYZ(k * 2 + 1, x + 0.012, y - 0.028, z); } p.needsUpdate = true; } }; })();
// Offcuts: 5,000 of them, one for every download.
const DUST = 5000, dust = new THREE.InstancedMesh(new THREE.CircleGeometry(0.055, 4), new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), DUST);
dust.frustumCulled = false; dust.visible = false; dust.receiveShadow = true; scene.add(dust);
{ const c = new THREE.Color(), cs = [C.orange, C.blue, C.ink, C.mustard, C.pink, C.white, C.teal, C.lilac]; for (let k = 0; k < DUST; k++) dust.setColorAt(k, c.set(cs[(rnd() * cs.length) | 0])); }
// The sheet you can colour in, for The Weekend Project.
const crayon = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1 })); m.visible = false; scene.add(m);
  return { m, t, x, clear() { x.clearRect(0, 0, 512, 512); t.needsUpdate = true; }, line(a, b, col = '#ffc21f', w = 34) { x.lineCap = 'round'; for (let k = 0; k < 26; k++) { const ox = (Math.random() - 0.5) * w, oy = (Math.random() - 0.5) * w; x.strokeStyle = col; x.globalAlpha = 0.25 + Math.random() * 0.5; x.lineWidth = 0.8 + Math.random() * 3; x.beginPath(); x.moveTo(a[0] + ox, a[1] + oy); x.lineTo(b[0] + ox, b[1] + oy); x.stroke(); } x.globalAlpha = 1; t.needsUpdate = true; } }; })();

/* ---------- posing ---------- */
const E = new THREE.Euler(), M = new THREE.Matrix4(), O = new THREE.Object3D(), Lc = new THREE.Object3D();
function put(name, x, y, z = 0, rz = 0, ry = 0, rx = 0) { const p = P[name]; p.tp.set(x, y, z + p.i * 0.0006); p.tq.setFromEuler(E.set(rx, ry, rz)); p.used = S.stamp; return p; }
// Him: eleven pieces, always the same size.
function me(x, y, z, o = {}) {
  const { ry = 0, lean = 0, flat: fl = 0, walk = 0, armL = 0.12, armR = -0.12, back = 0, bob = 0, nod = 0, sit = 0, look = 0, spread = 0, noCap = 0 } = o;
  O.position.set(x, y, z); O.rotation.set(-fl * Math.PI / 2, ry, lean, 'YXZ'); O.updateMatrix();
  const at = (n, px, py, pz, rz = 0) => { const p = P[n]; Lc.position.set(px + spread * (p.r - 0.5) * 3.4, py + spread * (p.r2 - 0.5) * 2.6, pz); Lc.rotation.set(0, 0, rz + spread * (p.r3 - 0.5) * 3); Lc.updateMatrix(); M.multiplyMatrices(O.matrix, Lc.matrix); M.decompose(p.tp, p.tq, Lc.scale); Lc.scale.set(1, 1, 1); p.used = S.stamp; };
  const limb = (n, px, py, len, a, pz) => at(n, px + Math.sin(a) * len, py - Math.cos(a) * len, pz, a);
  const w = Math.sin(walk) * 0.42 * (still ? 0 : 1) * (walk ? 1 : 0), d = -sit * 0.75, b = still ? 0 : bob;
  limb('legL', -0.28, 1.42 + d, 0.56, w + sit * 0.9, -0.03); limb('legR', 0.28, 1.42 + d, 0.56, -w + sit * 0.9, 0.03);
  limb('shoeL', -0.28, 1.42 + d, 1.2, w + sit * 0.9, 0.05); limb('shoeR', 0.28, 1.42 + d, 1.2, -w + sit * 0.9, 0.1);
  at('body', 0, 1.98 + d + b * 0.5, 0.07); limb('armL', -0.6, 2.46 + d + b * 0.5, 0.46, -armL, 0.15); limb('armR', 0.6, 2.46 + d + b * 0.5, 0.46, -armR, 0.15);
  const hy = d + b, s = Math.sin(nod), hz = back ? 0.22 : 0;
  at('hair', -s * 0.6, 2.98 + hy, back ? 0.22 : -0.04, nod); at('face', -s * 0.65 + look * 0.06, 2.97 + hy, back ? 0.0 : 0.13, nod);
  if (!noCap) { at('cap', -s * 1.1, 3.57 + hy, 0.2 + hz, nod); at('brim', -s * 0.9 + look * 0.26, 3.3 + hy, (back ? -0.12 : 0.28), nod + look * -0.06); }
}
// Whatever a picture doesn't need lies around on the table, waiting for its turn.
function rest(list, r0 = 5.6, r1 = 8.5, front = 0) { pieces.forEach((p) => { if (p.used === S.stamp || p.kind === 2) return; if (p.gone) { p.tp.set(p.r < 0.5 ? -24 : 24, 2, 4); return; } const a = p.r * 6.28, r = lerp(r0, r1, p.r2); const zz = Math.sin(a) * r * 0.62; let xx = Math.cos(a) * r * 1.25; if (!S.portrait && xx < 0 && !scenes[S.n].kal) xx = -xx + 1.5; // on a wide screen the left belongs to the words
    p.tp.set(xx, 0.04 + p.i * 0.006, front ? Math.abs(zz) : zz + 0.5); p.tq.setFromEuler(E.set(-Math.PI / 2, 0, p.r3 * 6.28)); }); pieces.forEach((p) => { if (p.kind === 2 && p.used !== S.stamp) { p.tp.set((p.r < 0.5 ? -1 : 1) * 26, 3, 6); } }); }

/* ---------- state ---------- */
const S = { wordAt: 0, wordN: 0, n: 0, t: 0, time: 0, stamp: 0, turn: 0, turnTo: 0, dir: 1, ptr: new THREE.Vector2(), ptrW: V3(), grab: null, idle: 0, act: 0, phi: 0, phiV: 0, k: 0, mem: {}, W: 0, H: 0, portrait: true };
const curC = { look: V3(0, 2, 0), dir: V3(0, 0.1, 1).normalize(), dist: 20, fov: 30, cx: 0.5, cy: 0.5, bg: new THREE.Color('#f3e7cf'), sunC: new THREE.Color('#fff'), sunI: 2.4, amb: 1.4, ambC: new THREE.Color('#fff'), sunP: V3(-6, 11, 9), lamp: 0, lampP: V3(0, 8, 6), lampT: V3(0, 2, 0) };
const ctx = { THREE, S, P, C, put, me, rest, faces, googly, thread, dust, DUST, crayon, prints, sign, screen, shades, print: (n) => { printMat.map = printMat.emissiveMap = prints[n]; }, say, hint, lift, dismiss, OUT, snd, clamp, lerp, smooth, V3, cur: curC, go: (n) => go(n), pieces, $, next: () => step(1), still, sweep, cam, proj };
const scenes = makeScenes(ctx);
function proj(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }

/* ---------- words ---------- */
const wordsEl = $('#words'), hintEl = $('#hint'), monthEl = $('#month'), ghosts = $('#ghosts');
// Lines that are done lift off the page while the next ones land.
function lift(ps, swap) {
  const was = ps.map((p) => { const r = p.getBoundingClientRect(); return { p, r, c: getComputedStyle(p).color, o: [...p.querySelectorAll('b')].map((b) => getComputedStyle(b).opacity) }; });
  was.forEach(({ p, r, c, o }) => { if (swap) p.replaceWith(swap); ghosts.append(p); Object.assign(p.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', margin: 0, color: c }); p.querySelectorAll('b').forEach((b, i) => { b.style.opacity = o[i]; });
    p.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: still ? 'none' : 'translateY(-.4em) rotate(-1deg)' }], { duration: 180, easing: OUT, fill: 'forwards' }).onfinish = () => p.remove(); });
}
function dismiss(e) { const o = getComputedStyle(e).opacity; ghosts.append(e); e.style.animation = 'none'; e.animate([{ opacity: o }, { opacity: 0 }], { duration: 160, easing: OUT, fill: 'forwards' }).onfinish = () => e.remove(); }
function say(...lines) { // each line lands a word at a time, like letters being laid down; words already on the page stay where they are
  lines = lines.filter(Boolean); const old = [...wordsEl.children], top = old[0]?.getBoundingClientRect().top; let n = 0, same = 0, late = 0;
  const lay = (p, words) => words.forEach((w) => { const s = document.createElement('span'), b = document.createElement('b'); b.textContent = w; b.style.setProperty('--d', late + n++ * 0.05 + 's'); b.style.setProperty('--r', ((n * 37) % 9 - 4) * 1.3 + 'deg'); s.append(b); p.append(s, ' '); });
  while (same < lines.length && old[same] && old[same].dataset.l === lines[same]) same++;
  late = old.length > same || ghosts.childElementCount ? 0.08 : 0; const grow = old[same]?.dataset.l && lines[same]?.startsWith(old[same].dataset.l + ' ') ? old[same] : null; if (grow) { lay(grow, lines[same].slice(grow.dataset.l.length + 1).split(' ')); grow.dataset.l = lines[same]; same++; }
  lift(old.slice(same)); lines.slice(same).forEach((l) => { const p = document.createElement('p'); p.className = l[0] === '~' ? 'small' : ''; p.dataset.l = l; lay(p, l.replace('~', '').split(' ')); wordsEl.append(p); });
  if (same && !still) { const d = top - old[0].getBoundingClientRect().top; if (Math.abs(d) > 1) old.slice(0, same).forEach((p) => p.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 500, easing: OUT })); }
  if (n) { S.wordAt = S.time; S.wordN = n; } $('#live').textContent = lines.join(' ').replace(/~/g, '');
}
function hint(h) { hintEl.classList.toggle('on', !!h); if (h) hintEl.textContent = h; }

/* ---------- moving through the year ---------- */
function enter(n) {
  const s0 = scenes[S.n]; s0?.leave?.();
  S.stamp++; S.n = n; S.t = 0; S.act = 0; S.doneT = 0; S.idle = 0; S.mem = {}; S.grab = null; thread.m.visible = false; dust.visible = false; crayon.m.visible = false; googly.on = 0; sign.set(''); shades.hide(); for (const f of Object.values(faces)) f.mood = 1;
  const s = scenes[n]; pieces.forEach((p) => { p.gone = !!s.gone?.includes(p.name); p.fall = 0; p.wait = S.turn ? 0 : p.r * 0.35; }); hint(''); if (S.turn) wordsEl.innerHTML = ''; else lift([...wordsEl.children]);
  document.body.dataset.ink = s.ink || 'dark'; document.body.dataset.scene = s.id; monthEl.textContent = s.month || '';
  s.enter?.(S.mem); S.said = false; if (S.turn) $('#overlay').innerHTML = ''; else [...$('#overlay').children].forEach(dismiss); s.overlay?.($('#overlay'));
}
function step(d) { if (S.turnTo) return; const n = S.n + d; if (n < 0 || n >= scenes.length) return; const s = scenes[S.n]; if (d > 0 && s.before && !s.before(S.mem)) return;
  if (scenes[d > 0 ? n : S.n].soft && !still) { enter(n); snd.rustle(0.4); return; } // same month: the pieces only move over
  S.dir = d; S.turnTo = 1; S.auto = true; snd.rustle(1); }
function go(n) { S.turn = 0; S.turnTo = 0; enter(clamp(n, 0, scenes.length - 1)); }

/* ---------- hands on the page ---------- */
const ray = new THREE.Raycaster(), plane = new THREE.Plane();
function aim(e) { S.ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(S.ptr, cam); return ray; }
const onPlane = (at) => { plane.setFromNormalAndCoplanarPoint(cam.getWorldDirection(V3()).negate(), at); const v = V3(); return ray.ray.intersectPlane(plane, v) ? v : null; };
function hit() { const h = ray.intersectObjects(pieces.map((p) => p.mesh), false)[0]; return h ? { p: h.object.userData.p, at: h.point } : null; }
let down = null;
canvas.addEventListener('pointerdown', (e) => {
  snd.wake(); aim(e); S.idle = 0; canvas.setPointerCapture(e.pointerId); const s = scenes[S.n], h = s.kal ? null : hit();
  down = { x: e.clientX, y: e.clientY, t: performance.now(), h, moved: 0, id: e.pointerId, lx: e.clientX, ly: e.clientY, tr: [[performance.now(), 0]] };
  if (s.down?.(h, S.mem)) { down.own = true; return; }
  if (h) { S.grab = { p: h.p, off: h.p.pos.clone().sub(h.at), at: h.at.clone() }; h.p.v.multiplyScalar(0.2); snd.pick(); }
});
canvas.addEventListener('pointermove', (e) => {
  aim(e); if (!down) { canvas.style.cursor = scenes[S.n].kal ? 'grab' : hit() ? 'grab' : ''; return; } if (e.pointerId !== down.id) return;
  S.idle = 0; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.moved = Math.max(down.moved, Math.hypot(dx, dy)); down.tr.push([performance.now(), Math.hypot(dx, dy)]); const s = scenes[S.n];
  if (down.own) { s.move?.(S.mem, e, down); down.lx = e.clientX; down.ly = e.clientY; return; }
  if (S.grab) { const w = onPlane(S.grab.at); if (w) S.grab.to = w.add(S.grab.off); return; }
  if (s.free) { const a0 = Math.atan2(down.ly - innerHeight / 2, down.lx - innerWidth / 2), a1 = Math.atan2(e.clientY - innerHeight / 2, e.clientX - innerWidth / 2); let da = a1 - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); S.phiV += da * 9; S.stir = Math.min(1, (S.stir || 0) + Math.abs(da) * 2); down.lx = e.clientX; down.ly = e.clientY; return; }
  if (s.hold && !s.hold(S.mem)) return;
  const amt = Math.hypot(dx, dy) / (Math.min(innerWidth, innerHeight) * 1.05); if (down.moved > 14 && !S.auto) { S.dir = (Math.abs(dx) > Math.abs(dy) ? dx < 0 || S.n === 0 : dy < 0 || S.n === 0) ? 1 : -1; if (S.n + S.dir >= 0 && S.n + S.dir < scenes.length) { if (S.dir > 0 && s.before && !s.before(S.mem, 1)) return; if (scenes[S.dir > 0 ? S.n + 1 : S.n].soft) { down.soft = 1; if (down.moved > 46 && !down.done) { down.done = 1; step(S.dir); } return; } if (down.done) return; if (!S.turn) snd.rustle(0.7); S.turn = Math.min(0.49, amt); S.scrub = true; } }
});
const up = (e) => {
  if (!down || e.pointerId !== down.id) return; const s = scenes[S.n], tap = down.moved < 9 && performance.now() - down.t < 600;
  S.flick = { x: (e.clientX - down.x) / innerWidth * 2, y: (down.y - e.clientY) / innerHeight * 2 }; if (down.own) s.up?.(S.mem, tap, down.h); else if (tap) { if (down.h) { const p = down.h.p; if (!s.tap?.(down.h, S.mem)) { p.v.add(V3((rnd() - 0.5) * 3, 5, 3)); p.w.add(V3((rnd() - 0.5) * 9, (rnd() - 0.5) * 12, (rnd() - 0.5) * 6)); snd.tap(p.i); } } else s.tap?.(null, S.mem); }
  else if (S.grab) s.drop?.(S.grab.p, S.mem);
  const now = performance.now(), from = down.tr.find((a) => now - a[0] < 110) || down.tr.at(-1), end = Math.hypot(e.clientX - down.x, e.clientY - down.y), v = (end - from[1]) / Math.max(16, now - from[0]), flung = end > 22 && v > 0.3; // px a millisecond: a quick short swipe counts as much as a long slow one
  if (down.soft && !down.done && flung) step(S.dir);
  if (S.scrub) { S.scrub = false; if (flung || (S.turn > 0.2 && v > -0.2)) { S.turnTo = 1; S.auto = true; } else S.turnTo = -1; }
  S.grab = null; down = null;
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
let wheel = 0, wheelT = 0;
addEventListener('wheel', (e) => { if ($('dialog[open]')) return; e.preventDefault(); snd.wake(); const now = performance.now(); if (now - wheelT > 260) wheel = 0; wheelT = now; if (S.turnTo || now < (S.lock || 0)) return; if (scenes[S.n].free) { S.phiV += e.deltaY * 0.004; S.stir = 1; return; } wheel += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (Math.abs(wheel) > 70) { step(Math.sign(wheel)); wheel = 0; S.lock = now + 1300; } }, { passive: false });
addEventListener('keydown', (e) => { if ($('dialog[open]')) return; snd.wake(); const s = scenes[S.n]; if (e.target.closest?.('button,a') && (e.key === 'Enter' || e.key === ' ')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') step(1); else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') step(-1); else if (!e.metaKey && !e.ctrlKey && s.key?.(e, S.mem)) e.preventDefault(); else if (e.key === ' ' || e.key === 'Enter') s.tap?.(null, S.mem); });
$('#turn').addEventListener('click', () => { snd.wake(); const s = scenes[S.n]; if (s.last) { go(0); return; } step(1); });
// Play: every picture already knows how to finish by itself, so this only waits until it has been read, then turns.
// The ring runs on story time: how long each picture takes when nobody touches it.
const SEC = { me: 5.8, years: 9.5, feb: 8.5, mar: 4.5, tower: 5.2, crowd: 6.2, fall: 11.4, apr: 12.9, interviews: 8.3, async: 6.2, wait: 12.0, stop: 11.4, may: 11.2, arsip: 3.4, cafe: 10.5, jul: 10.9, golf: 8.1, tell: 7.4, aug: 5.6, fix: 10.6, told: 5.9, back: 6.8, videos: 5.9, oct: 4.5, horizon: 6.3, robodust: 10.8, clacky: 5.3, twp: 5.8, dec: 9.3, android: 5.3, good: 12.7, door: 11.4, all: 10.5 };
const START = []; { let t = 0; scenes.forEach((s, n) => { START[n] = t; t += SEC[s.id] || 0; }); START.push(t); } const ringEl = $('#play .ring'); let ring = 0, drawn = -1;
function progress(dt) { const n = S.n, full = SEC[scenes[n].id] || 0, lead = scenes[n].soft ? 0 : 1.3, u = S.turn && !S.said ? 0 : clamp((S.t + lead) / (full || 1), 0, 0.97), to = scenes[n].last ? 1 : (START[n] + full * u) / START[scenes.length]; ring = !n ? 0 : lerp(ring, to, 1 - Math.exp(-dt * 2.5)); if (Math.abs(ring - drawn) > 0.0006) { drawn = ring; ringEl.style.strokeDashoffset = 1 - ring; } }
const playBtn = $('#play'), setPlay = (on) => { if (on) document.body.classList.add('played'); S.play = on; S.doneT = 0; playBtn.setAttribute('aria-pressed', on); playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play the year by itself'); };
playBtn.addEventListener('click', () => { snd.wake(); const s = scenes[S.n]; if (s.last) { setPlay(true); go(0); step(1); return; } setPlay(!S.play); if (S.play && !S.n) step(1); });
function autoplay(dt, sc) { if (!S.play || S.turn || S.turnTo || down) return; if (sc.last) { setPlay(false); return; } S.doneT = sc.done?.(S.mem) ? S.doneT + dt : 0; if ((S.doneT > 0.6 && S.time - S.wordAt > 1.1 + S.wordN * 0.25 && S.idle > 1.2) || S.t > 26) { S.doneT = 0; step(1); } }
// The month dial follows the turn one to one, and wiggles when a picture is ready to go on.
const turnBtn = $('#turn'), ticksEl = $('#turn .ticks'), wig = [$('#turn .dial'), monthEl]; let dial = 0, dialWas = -1;
function ask(on) { if (on === turnBtn.classList.contains('ready')) return; const now = getComputedStyle(wig[0]).transform; turnBtn.classList.toggle('ready', on); if (!on && !still && now !== 'none') wig.forEach((e) => e.animate([{ transform: now }, { transform: 'none' }], { duration: 220, easing: OUT })); }
/* the way back, only for people who came in from the homepage (?from=home) or the app shelf (?from=apps). The address is cleaned at once, so nothing they share carries it */
(() => { const a = $('#home'); let on = false, from = q.get('from'); try { on = !!sessionStorage.getItem('k26-home'); if (on && !from) from = sessionStorage.getItem('k26-home'); } catch {}
  if (door.inside) on = true; else if (/^(home|apps)$/.test(q.get('from'))) { on = true; try { sessionStorage.setItem('k26-home', from); } catch {} q.delete('from'); history.replaceState({ home: 1 }, '', location.pathname + (q.size ? '?' + q : '') + location.hash); }
  if (!on) return; a.hidden = false;
  if (from === 'apps') { a.href = 'https://apps.muhraufan.com/'; a.setAttribute('aria-label', 'Back to apps.muhraufan.com'); $('#home span').textContent = 'Back to apps.muhraufan.com'; }
  a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); snd.rustle(0.6);
    let ref = ''; try { ref = new URL(document.referrer).hostname; } catch {} const back = history.state?.home && history.length > 1 && (/^((www|apps)\.)?muhraufan\.com$/.test(ref) || (ref === 'localhost' && location.hostname === 'localhost')); // the page before this one is the homepage, just as they left it
    const go = () => back ? history.back() : location.assign(a.href); if (door.inside) return door.leave(); if (still) return go();
    const r = a.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, d = document.createElement('div'); d.id = 'leave'; document.body.append(d);
    d.animate([{ clipPath: `circle(0 at ${x}px ${y}px)` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)` }], { duration: 420, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'both' }).onfinish = go; });
  addEventListener('pageshow', (e) => { if (e.persisted) $('#leave')?.remove(); });
})();
const muteUI = () => { $('#mute').setAttribute('aria-pressed', snd.muted()); $('#mute').setAttribute('aria-label', snd.muted() ? 'Turn sound on' : 'Turn sound off'); }; $('#mute').addEventListener('click', () => { snd.toggle(); muteUI(); }); muteUI();

/* ---------- glass: the fold that makes a kaleidoscope out of whatever is on the table ---------- */
const rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType }); rt.texture.wrapS = rt.texture.wrapT = THREE.MirroredRepeatWrapping;
const post = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: rt.texture }, k: { value: 0 }, phi: { value: 0 }, asp: { value: 1 }, base: { value: 0 }, fade: { value: 0 }, time: { value: 0 }, zoom: { value: 1 }, rot: { value: 0 } },
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float k, phi, asp, base, fade, time, zoom, rot; const float PI = 3.14159265;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    vec2 p = (u - .5) * vec2(asp, 1.); float sh = 1., r = length(p);
    p *= zoom; p = vec2(cos(rot) * p.x - sin(rot) * p.y, sin(rot) * p.x + cos(rot) * p.y); // both at rest except while the glass opens (door.js)
    float q = length(p);
    if (k > .001) {
      float a = atan(p.y, p.x) - base - phi; a = mod(a + PI, 2. * PI) - PI;
      float w = mix(PI, PI / 6., k), x = mod(a + w, 4. * w), n = floor((a + w) / (2. * w));
      float f = x < 2. * w ? x - w : 3. * w - x;            // folded back and forth between two mirrors
      sh = 1. - .05 * min(abs(n), 3.) * k; float e = w - abs(f); sh *= 1. - .16 * k * (1. - smoothstep(0., .006 / max(q, .05), e));
      f += base + phi * (1. - k); p = vec2(cos(f), sin(f)) * q * mix(1., .86, k);
    }
    vec3 c = texture2D(t, p / vec2(asp, 1.) + .5).rgb * sh;
    c *= 1. - .16 * smoothstep(.45, 1.05, r); c += (h(u * 913. + fract(time)) - .5) * .012;
    c = mix(c, vec3(.045,.04,.045), fade);
    gl_FragColor = vec4(c, 1.); gl_FragColor = linearToOutputTexel(gl_FragColor);
  }` });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
let DPR = Math.min(devicePixelRatio || 1, 2);
function size() { S.W = innerWidth; S.H = innerHeight; S.portrait = S.W / S.H < 0.95; gl.setPixelRatio(DPR); gl.setSize(S.W, S.H, false); rt.setSize(Math.round(S.W * DPR), Math.round(S.H * DPR)); cam.aspect = S.W / S.H; post.uniforms.asp.value = cam.aspect; post.uniforms.base.value = S.W > S.H ? 0 : Math.PI / 2; document.body.classList.toggle('wide', !S.portrait); }
addEventListener('resize', size); size();

/* ---------- one frame ---------- */
const goL = V3(), goD = V3(), vel = {};
const glide = (key, x, to, w, dt) => { if (w > 999) { vel[key] = 0; return to; } const d = x - to, q = ((vel[key] || 0) + w * d) * dt, e = Math.exp(-w * dt); vel[key] = ((vel[key] || 0) - w * q) * e; return to + (d + q) * e; }; // critically damped: no jolt at the start, no wobble at the end
const tmp = V3(), tq = new THREE.Quaternion(), fwd = V3(), right = V3(), upv = V3(), T3 = V3();
const PACE = 1.12; // Play runs the whole table a touch faster than a hand does
const TURN = { look: V3(0, 15, 0), dir: V3(0, 0, 1) };
function frame(dt) {
  if (S.play) dt *= PACE;
  S.t += dt; S.time += dt; S.idle += dt; S.stamp++; const s = scenes[S.n], mem = S.mem;
  // the turn
  if (S.turnTo === 1) { S.turn += dt / (still ? 0.6 : S.turn < 0.5 ? 1.08 : 1.2); if (S.turn >= 1) { S.turn = 0; S.turnTo = 0; S.auto = false; } }
  else if (S.turnTo === -1) { S.turn -= dt * 1.6; if (S.turn <= 0) { S.turn = 0; S.turnTo = 0; } }
  if (S.turn >= 0.5 && !S.swapped) { S.swapped = true; S.snap = still; enter(S.n + S.dir); snd.land(scenes[S.n].m ?? 0); } if (!S.turn) S.swapped = false;
  const sc = scenes[S.n], T = S.turn, base = sc.kal ? 1 : 0, prevKal = T && T < 0.5 ? (s.kal ? 1 : 0) : base;
  const kT = Math.max(T ? Math.min(smooth(0.1, 0.38, T), 1 - smooth(0.64, 0.95, T)) : 0, T < 0.5 ? prevKal : base * smooth(0.5, 0.6, T || 1)); S.k = still ? prevKal : kT;
  const swirl = T && !still ? Math.min(smooth(0, 0.2, T), 1 - smooth(0.6, 0.84, T)) : 0, sw = Math.max(swirl, sc.kal ? 1 : 0);
  S.phi += S.phiV * dt; S.phiV *= Math.exp(-dt * (sc.free ? 1.6 : 2.5)); if (sc.kal && !still) S.phi += dt * 0.06; if (T && !still) S.phi += dt * 1.0 * S.dir; S.stir = (S.stir || 0) * Math.exp(-dt * 1.2);
  if (!S.said && (T === 0 || T > 0.8)) { S.said = true; S.t = 0; sc.words?.(mem); document.body.classList.remove('turning'); } if (T > 0.12 && T < 0.78) document.body.classList.add('turning');
  // the picture
  if (sc === s) sc.update?.(dt, S.t, mem); else sc.update?.(0, 0, S.mem);
  // camera
  const c = curC, por = S.portrait, box = sc.cam, z = sw;
  const rw = por ? 1.08 : 0.58, rh = por ? 0.6 : 0.88; const fov = lerp(box.fov || 28, 30, z);
  const tn = Math.tan(fov * Math.PI / 360), need = Math.max(box.h / rh / (2 * tn), (por ? box.w : box.ww || box.w) / rw / (2 * tn * cam.aspect));
  goL.copy(box.look).lerp(TURN.look, z); goD.copy(box.dir).normalize().lerp(TURN.dir, z).normalize(); const dist = lerp(need, por ? 24 : 18, z), cx = z > 0.5 ? 0.5 : por ? 0.5 : 0.685, cy = z > 0.5 ? 0.5 : por ? 0.55 : 0.5;
  let snap = S.snap; S.snap = false; // a camera on a heavy head: it gathers speed, then settles
  if (still && !T && !snap) { if (S.cut == null && goL.distanceTo(c.look) + goD.distanceTo(c.dir) * 4 + Math.abs(dist - c.dist) * 0.5 > 1.2) S.cut = 0; if (S.cut != null) { const b = S.cut; S.cut += dt / 0.45; snap = b < 0.5 && S.cut >= 0.5; if (S.cut >= 1) S.cut = null; } } else S.cut = null;
  const om = snap ? 1e4 : S.cut != null && S.cut < 0.5 ? 0 : T ? 14 : (sc.camK || 3.2) * 1.7;
  if (om) { for (const a of ['x', 'y', 'z']) { c.look[a] = glide('l' + a, c.look[a], goL[a], om, dt); c.dir[a] = glide('d' + a, c.dir[a], goD[a], om, dt); } c.dir.normalize(); c.dist = glide('dist', c.dist, dist, om, dt); c.fov = glide('fov', c.fov, fov, om, dt); c.cx = glide('cx', c.cx, cx, om, dt); c.cy = glide('cy', c.cy, cy, om, dt); }
  const px = S.ptr.x * (still ? 0 : 0.05) * (1 - z), py = S.ptr.y * (still ? 0 : 0.03) * (1 - z); c.px = lerp(c.px || 0, px, 1 - Math.exp(-dt * 4)); c.py = lerp(c.py || 0, py, 1 - Math.exp(-dt * 4));
  tmp.copy(c.dir).applyAxisAngle(T3.set(0, 1, 0), c.px); tmp.y += c.py; cam.position.copy(c.look).addScaledVector(tmp.normalize(), c.dist); cam.fov = c.fov; cam.up.set(0, 1, 0); cam.lookAt(c.look);
  cam.setViewOffset(S.W, S.H, -(c.cx - 0.5) * S.W, -(c.cy - 0.5) * S.H, S.W, S.H); cam.updateMatrixWorld();
  // light
  const L = sc.light || {}, rl = 1 - Math.exp(-dt * (sc.lightK || 3)); c.bg.lerp(new THREE.Color(sc.bg), rl); sweep.material.color.copy(c.bg); scene.background = c.bg; c.sunI = lerp(c.sunI, L.sun ?? 2.5, rl); c.amb = lerp(c.amb, L.amb ?? 1.55, rl); c.sunC.lerp(new THREE.Color(L.color || '#fff4e2'), rl); c.ambC.lerp(new THREE.Color(L.ambC || '#eef1ff'), rl); c.lamp = lerp(c.lamp, L.lamp || 0, rl);
  tmp.copy(L.from || V3(-5, 10, 9)); c.sunP.lerp(tmp, rl); sun.color.copy(c.sunC); sun.intensity = c.sunI; amb.color.copy(c.ambC); amb.groundColor.copy(c.ambC); amb.intensity = c.amb; sun.target.position.copy(c.look); sun.position.copy(c.look).addScaledVector(c.sunP, 1.5);
  lamp.intensity = c.lamp; if (L.lampAt) { c.lampP.lerp(L.lampAt, rl); c.lampT.lerp(L.lampTo, rl); } lamp.position.copy(c.lampP); lamp.target.position.copy(c.lampT);
  // paper
  cam.matrixWorld.extractBasis(right, upv, fwd); const N = pieces.length, hh = (S.portrait ? 24 : 18) * Math.tan(15 * Math.PI / 180), sub = dt > 0.012 ? 2 : 1, h = Math.min(dt, 0.05) / sub;
  for (const p of pieces) {
    let tx = p.tp.x, ty = p.tp.y, tz = p.tp.z; tq.copy(p.tq);
    if (sw > 0.001 && (p.kind !== 2 || sc.free) && !p.gone) { // tumbling in the tube
      const a = p.slot * 2.39996 + S.time * (0.05 + p.r * 0.08) + S.phi * 0.35, rad = Math.pow((p.slot + 0.5) / N, 0.6) * hh * 1.25, dep = 3.2 - p.slot * 0.11;
      const out = p.r3 > (sc.full ?? 1) ? 3 : 1, sx = Math.cos(a) * rad * out * (S.portrait ? 1 : 1.3), sy = Math.sin(a) * rad * out; // a poor month has fewer pieces in the glass
      tx = lerp(tx, TURN.look.x + sx, sw); ty = lerp(ty, TURN.look.y + sy, sw); tz = lerp(tz, dep, sw);
      E.set(Math.sin(S.time * 0.3 + p.r * 9) * 0.35, Math.sin(S.time * 0.24 + p.r2 * 9) * 0.45, p.r3 * 6.28 + S.time * (p.r - 0.5) * 0.5 + S.phi * (p.r2 - 0.5) * 1.6); tq.slerp(T3q.setFromEuler(E), sw);
    }
    if (snap && !p.fall) { p.pos.set(tx, ty, tz); p.q.copy(tq); p.v.set(0, 0, 0); p.w.set(0, 0, 0); }
    const gr = S.grab?.p === p ? S.grab : null; let k = p.k, damp = 13;
    if (gr?.to) { const pull = sc.heavy?.(p, mem) ?? 1; tx = lerp(tx, gr.to.x, pull); ty = lerp(ty, gr.to.y, pull); tz = lerp(tz, gr.to.z + 0.25 * pull, pull); k = 160; damp = 20; }
    if (p.wait > 0 && !gr) { p.wait -= dt; k = 14; damp = 8; }
    if (T) { k = 105; damp = 14; }
    for (let j = 0; j < sub; j++) {
      if (p.fall) { // let go: paper falls, sways, lands flat
        p.v.y -= 17 * h; p.v.multiplyScalar(1 - 0.5 * h); p.pos.addScaledVector(p.v, h); const fl = p.fy ?? 0.05;
        if (p.pos.y < fl) { if (p.v.y < -3) snd.thud(p.i, -p.v.y); p.pos.y = fl; p.v.y *= -0.22; p.v.x *= 0.72; p.v.z *= 0.72; p.w.multiplyScalar(0.5); p.down = 1; } if (p.down) p.v.x *= 1 - 3 * h, p.v.z *= 1 - 3 * h;
      } else { p.v.x += ((tx - p.pos.x) * k - p.v.x * damp) * h; p.v.y += ((ty - p.pos.y) * k - p.v.y * damp) * h; p.v.z += ((tz - p.pos.z) * k - p.v.z * damp) * h; p.pos.addScaledVector(p.v, h); }
      const qt = p.fall ? (p.down ? p.lie : p.q) : tq, d = dq.copy(p.q).invert().premultiply(qt); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); const kr = p.fall ? (p.down ? 120 : 0) : k * 0.9;
      p.w.x += (d.x * 2 * kr - p.w.x * (p.fall && !p.down ? 0.2 : damp)) * h; p.w.y += (d.y * 2 * kr - p.w.y * (p.fall && !p.down ? 0.2 : damp)) * h; p.w.z += (d.z * 2 * kr - p.w.z * (p.fall && !p.down ? 0.2 : damp)) * h;
      const wl = p.w.length(); if (wl > 1e-5) p.q.premultiply(dq.setFromAxisAngle(tmp.copy(p.w).divideScalar(wl), wl * h)).normalize();
    }
  }
  // faces look at you
  for (const [n, f] of Object.entries(faces)) { f.blink -= dt; if (f.blink < -0.12) f.blink = 1.6 + rnd() * 3.5; const shut = f.blink < 0 || f.mood < -1.5 ? 0.12 : 1; f.eyes.forEach((e, j) => { e.scale.y = lerp(e.scale.y, shut, 0.5); e.position.x = (j ? 0.16 : -0.16) + S.ptr.x * 0.035 * (f.mood > -1.5); e.position.y = -0.03 + S.ptr.y * 0.03 * (f.mood > -1.5); }); f.m = lerp(f.m, clamp(f.mood, -1, 1.6), 1 - Math.exp(-dt * 9)); f.mouth.scale.y = Math.abs(f.m) < 0.12 ? 0.12 : f.m; f.mouth.position.y = f.m > 0 ? -0.08 : -0.3; }
  googly.s = lerp(googly.s, googly.on, 1 - Math.exp(-dt * 14)); googly.g.scale.setScalar(googly.s); googly.g.visible = googly.s > 0.02; googly.g.position.copy(googly.pos); googly.pup.forEach((b) => b.position.set(S.ptr.x * 0.07, S.ptr.y * 0.07, 0.01));
  sc.after?.(dt, S.t, S.mem);
  if (S.idle > 2.2 && !T && !S.demo) { S.demo = true; } if (S.idle < 2) S.demo = false;
  autoplay(dt, sc); progress(dt); ask(!S.play && !!sc.done?.(S.mem) && !T);
  { const m = (k) => scenes[clamp(k, 0, scenes.length - 1)].m ?? 0, a = T ? S.n - (S.swapped ? S.dir : 0) : S.n, to = T ? lerp(m(a), m(a + S.dir), smooth(0.05, 0.9, T)) : m(S.n); dial = still && snap ? to : glide('dial', dial, to, 14, dt); if (Math.abs(dial - dialWas) > 0.002) { dialWas = dial; ticksEl.style.transform = `rotate(${(-dial * 30).toFixed(2)}deg)`; } }
  post.uniforms.k.value = S.k; post.uniforms.phi.value = S.phi; post.uniforms.time.value = S.time % 7; post.uniforms.fade.value = still ? Math.sin((T || S.cut || 0) * Math.PI) : 0;
  if (S.dry) return; gl.setRenderTarget(rt); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(qs, qc);
}
const T3q = new THREE.Quaternion(), dq = new THREE.Quaternion();
const keep = () => { frame(0.0001); return canvas.toDataURL('image/png'); }; ctx.keep = keep; ctx.write = () => { frame(0.0001); card.open(canvas, snd); };

/* ---------- run ---------- */
enter(clamp(+(q.get('s') ?? 0), 0, scenes.length - 1)); S.said = false;
pieces.forEach((p) => { p.pos.copy(p.tp).add(V3((p.r - 0.5) * 6, p.r2 * 6, 0)); p.q.copy(p.tq); });
// Everything goes to the graphics chip before the first picture, so no month stutters on arrival. A little per frame: in one go it
// holds up the whole screen, and the glass people came in through would stop turning (door.js). Settling the paper needs no drawing at all.
const breath = () => new Promise((r) => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
const soon = (p) => Promise.race([p.catch(() => {}), new Promise((r) => setTimeout(r, 4000))]); // a graphics chip that never answers must not leave the page blank
for (const t of [apr, arsip, oct, g, i, crayon.t, screen.t]) { gl.initTexture(t); await breath(); }
const dry = (n) => { S.dry = true; for (let k = 0; k < n; k++) frame(1 / 60); S.dry = false; };
sign.set('OPEN'); shades.show([[0, 0]]); dust.visible = crayon.m.visible = googly.g.visible = thread.m.visible = true; dust.instanceMatrix.needsUpdate = true; googly.on = 1; dry(1);
gl.setRenderTarget(rt); await soon(gl.compileAsync(scene, cam)); gl.setRenderTarget(null); await soon(gl.compileAsync(qs, qc)); await breath();
frame(1 / 60); await breath(); sign.set('CLOSED'); frame(1 / 60); await breath(); sign.set(''); shades.hide(); dust.visible = crayon.m.visible = thread.m.visible = false; googly.on = 0;
dry(60); S.t = 0; S.said = false; S.time = S.wordAt = 0; const c0 = scenes[S.n]; c0.enter?.(S.mem); frame(0.0001); await breath();
if (door.inside) await door.hold({ S, post, canvas, frame, dry });
document.body.classList.add('ready');
let last = performance.now(), slow = 0, manual = q.has('manual');
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!manual && !S.hold) { frame(dt); // step the resolution down on a phone that can't hold 60
    if (dt > 0.021) slow++; else slow = Math.max(0, slow - 0.25); if (slow > 40 && DPR > 1.25) { DPR -= 0.35; slow = 0; size(); } } requestAnimationFrame(loop); }
requestAnimationFrame(loop);
if (door.inside) door.ready();
window.K = { door, dry, post, canvas, S, scenes, P, cam, step, go, frame, get DPR() { return DPR; }, run(sec, fps = 60) { for (let k = 0; k < sec * fps; k++) frame(1 / fps); } };
