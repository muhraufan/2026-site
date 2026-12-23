// The door between muhraufan.com and this film: one paper glass that never leaves the screen.
// The homepage flies it to the middle and passes it on in the address (#glass=pattern,angle,x,y,size). The script at the top of
// index.html has it up again before anything else is drawn, still turning while the film loads. open() lets the live
// kaleidoscope take over inside the rim and widens the rim past the edges of the screen; close() is the same thing backwards.
const $ = (s) => document.querySelector(s), root = document.documentElement;
const OUT = 'cubic-bezier(0.23, 1, 0.32, 1)', RIM = 0.027;
const ui = '#overlay, #words, #ghosts, footer, #play, #mute, #home, .keep';
let g = window.DOOR || null, busy = false; const stage = $('#stage');
export const has = () => !!g;
const far = () => Math.hypot(Math.max(g.x, innerWidth - g.x), Math.max(g.y, innerHeight - g.y)) + 4;
const hole = (r) => `circle(${r.toFixed(1)}px at ${g.x}px ${g.y}px)`;
// The hole and the rim are moved by hand in the same frame: left to the browser they run on two clocks, and a slow frame shows a gap between them.
const ease = (t) => t < 0.5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4;
const iris = (rim, r0, r1, r, ms) => new Promise((ok) => { let t = 0, was = performance.now(); const step = (now) => { t = Math.min(1, t + Math.min(34, Math.max(0, now - was)) / ms); was = now; const x = r0 + (r1 - r0) * ease(t); stage.style.clipPath = hole(x); rim.style.transform = `scale(${(x / r).toFixed(4)})`; t < 1 ? requestAnimationFrame(step) : ok(); }; step(was); });
const done = (...a) => Promise.all(a.map((x) => x.finished)).catch(() => {});

export async function open() {
  if (!g || !root.classList.contains('via')) return;
  busy = true; const el = $('#door'), rim = el.firstElementChild, im = el.querySelector('img'), r = g.d * (0.5 - RIM);
  stage.style.clipPath = hole(r); // the live glass is under the still one, inside the rim
  await done(im.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease', fill: 'forwards' }));
  im.parentNode.style.visibility = 'hidden'; const f = far();
  root.classList.replace('via', 'in'); // the title strips land as the rim goes past them
  await iris(rim, r, f, r, 720);
  stage.style.clipPath = ''; el.remove(); busy = false;
  setTimeout(() => { $('#home').style.animation = 'none'; root.classList.remove('in'); }, 900);
}

export async function close(go) {
  if (busy) return; busy = true;
  const h = g.d / 2; if (g.x < h || g.y < h || g.x + h > innerWidth || g.y + h > innerHeight) g = { ...g, x: innerWidth / 2, y: innerHeight / 2, d: Math.min(g.d, innerWidth * 0.8, innerHeight * 0.8) }; // the phone was turned since they came in
  const el = window.doorMake(g), rim = el.firstElementChild, im = el.querySelector('img'), r = g.d * (0.5 - RIM), f = far();
  document.querySelectorAll(ui).forEach((n) => n.animate([{ opacity: 0 }], { duration: 180, easing: 'ease', fill: 'forwards' }));
  im.parentNode.getAnimations().forEach((a) => a.cancel());
  im.parentNode.animate([{ rotate: g.a - 90 + 'deg' }, { rotate: g.a + 'deg' }], { duration: 860, easing: OUT, fill: 'both' });
  const seen = im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 480, easing: 'ease', fill: 'both' });
  document.body.append(el);
  await Promise.all([iris(rim, f, r, r, 600), done(seen)]);
  go();
}
// the browser's Forward button brings this page back as it was left: closed. Open it again.
addEventListener('pageshow', (e) => { if (!e.persisted || !busy) return; $('#door')?.remove(); stage.style.clipPath = ''; document.querySelectorAll(ui).forEach((n) => n.getAnimations().forEach((a) => a.cancel())); busy = false; });
