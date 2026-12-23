// Opened from muhraufan.com, or from the shelf at apps.muhraufan.com (&from=apps), the film runs inside that page, so nothing is ever loaded over anything else and nothing can blink.
// The homepage flies its glass to the middle and lays a sheet of blue with a round hole over this film. The film starts on the
// very picture the glass is showing (one of three turns of the tube, below), lines it up in the hole, and says so; the homepage
// takes its picture away and widens the hole while this film lets the pattern out to its real size.
const $ = (s) => document.querySelector(s), root = document.documentElement;
export const inside = !!window.KAL_IN;
// How far the tube is turned in each of the glass's pictures, tall and wide windows. The pictures (muhraufan/portfolio, assets/kaleidoskop) are made from these: change both together.
export const PHI = { tall: [0.35, 1.4, 2.8], wide: [1.05, 2.45, 5.25] }, REACH = { tall: 0.32, wide: 0.42 }, RIM = 0.027;
const HOME = location.hostname === 'localhost' ? '*' : /[?&]from=apps\b/.test(location.search) ? 'https://apps.muhraufan.com' : 'https://muhraufan.com';
const say = (kal, more, move) => parent.postMessage({ kal, ...more }, HOME, move);
const known = (e) => e.source === parent && (location.hostname === 'localhost' || /^https:\/\/((www|apps)\.)?muhraufan\.com$/.test(e.origin));
const twice = (f) => requestAnimationFrame(() => requestAnimationFrame(f));
const ease = (t) => t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
const ui = '#overlay, #words, #ghosts, footer, #play, #mute, #home, .keep';
let F, going = false;
// GitHub keeps old files for ten minutes after a deploy, whatever their ?v= says. An older page may have put its own glass up: take it down.
if (!inside) { root.classList.remove('via'); $('#door')?.remove(); }
export const has = () => false; // asked for by an older main.js

const shape = () => F.S.portrait ? 'tall' : 'wide';
export function pose(f, n) { // the paper where that picture has it: always the same, however long the loading took
  F = f; const { S } = f, phi = PHI[shape()][n - 1];
  for (let k = 0; k < 90; k++) { S.time = 0; S.phi = phi; S.phiV = 0; f.dry(1); } S.time = 0; S.phi = phi; f.frame(0.0001);
}
export async function hold(f) { pose(f, window.KAL_IN); f.S.hold = true; addEventListener('resize', () => { if (f.S.hold && !going) pose(f, window.KAL_IN); }); }
export const ready = () => say('ready');

function open({ a, d }) {
  const { S, post, frame } = F, U = post.uniforms, z = REACH[shape()] * innerHeight / (d * (0.5 - RIM)), from = a * Math.PI / 180, third = Math.PI * 2 / 3;
  let to = Math.ceil(from / third) * third; if (to - from < 0.35) to += third; // on to the next turn where the pattern is upright again
  U.zoom.value = z; U.rot.value = from; frame(0.0001);
  twice(() => { say('up'); S.hold = false; root.classList.replace('via', 'in'); let t = 0, was = performance.now();
    const step = (now) => { t = Math.min(1, t + Math.min(34, Math.max(0, now - was)) / 900); was = now; const e = ease(t); U.zoom.value = z ** (1 - e); U.rot.value = t < 1 ? from + (to - from) * e : 0; if (t < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
    setTimeout(() => { $('#home').style.animation = 'none'; root.classList.remove('in'); focus(); }, 1500); });
}
export function leave() { if (!going) say('close'); } // the homepage closes the hole; it answers with 'closing', then 'shot'
function closing() { going = true; document.querySelectorAll(ui).forEach((n) => n.animate([{ opacity: 0 }], { duration: 180, easing: 'ease', fill: 'forwards' })); }
async function shot({ d }) { // what the hole shows now, for the glass to carry home
  const { S, canvas, frame } = F, k = canvas.width / innerWidth, w = Math.round(d * (1 - 2 * RIM) * k), c = document.createElement('canvas'); c.width = c.height = w;
  S.hold = true; frame(0.0001); c.getContext('2d').drawImage(canvas, (canvas.width - w) / 2, (canvas.height - w) / 2, w, w, 0, 0, w, w);
  const pic = await createImageBitmap(c); say('shot', { pic }, [pic]);
}
if (inside) addEventListener('message', (e) => { if (!known(e) || !e.data) return; const m = e.data; if (m.kal === 'open') open(m); else if (m.kal === 'closing') closing(); else if (m.kal === 'shot') shot(m); });
