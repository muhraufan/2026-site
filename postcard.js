// A postcard for Raufan, into the same guestbook as every other card on muhraufan.com.
// The one thing it brings from here: the pattern somebody turned is its stamp.
const LIVE = /(^|\.)muhraufan\.com$/.test(location.hostname) && !new URLSearchParams(location.search).has('dry'); // anywhere else is a practice run
const PAPER = '#f6ead0', INK = '#262226', SPOT = { x: 0.855, y: 0.235, s: 0.2, r: 5 };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The stamp: perforated paper with the pattern in the middle. /js/card-stickers.js draws the same one in the guestbook.
const PERF = (() => { const n = 24, at = (k) => { const a = (k / n) * Math.PI * 2; return (50 + Math.cos(a) * 48.5).toFixed(2) + ' ' + (50 + Math.sin(a) * 48.5).toFixed(2); }; let d = 'M' + at(0); for (let k = 0; k < n; k++) d += `A4.1 4.1 0 0 0 ${at(k + 0.62)}A48.5 48.5 0 0 1 ${at(k + 1)}`; return d + 'z'; })();
const stampHTML = (img) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${PERF}" fill="#fbf8f1"/></svg><img src="${img}" alt="">`;
export function cutStamp(from) { // the middle of the screen, small enough to travel with the card
  const N = 220, c = document.createElement('canvas'), x = c.getContext('2d'), s = Math.min(from.width, from.height) * 0.86; c.width = c.height = N; x.drawImage(from, (from.width - s) / 2, (from.height - s) / 2, s, s, 0, 0, N, N);
  x.translate(N / 2, N * 0.84); x.rotate(-0.05); x.fillStyle = '#ee5b2b'; x.fillRect(-37, -17, 74, 34); x.fillStyle = PAPER; x.font = '32px Londrina'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('2026', 0, 1);
  return c.toDataURL('image/jpeg', 0.82);
}

const d2 = (n) => String(n).padStart(2, '0'), today = () => { const n = new Date(); return [d2(n.getDate()), d2(n.getMonth() + 1), d2(n.getFullYear() % 100)].join('.'); };
let box, f, stamp, msg, from, sig, ctx, post, note, snd, img = '', strokes = [], cur = null, busy = false;
function build() {
  box = document.createElement('dialog'); box.id = 'post'; box.setAttribute('aria-label', 'A postcard for Raufan');
  box.innerHTML = `<form novalidate><div class="face">
    <div class="pl"><label class="pm"><span>Message</span><textarea name="message" rows="2" maxlength="60" placeholder="Leave a short note"></textarea></label>
      <div class="ps"><span>Signature</span><canvas role="img" aria-label="Signature"></canvas><em aria-hidden="true">Sign here</em><button type="button" class="clear">Clear</button></div>
      <label class="pf"><span>From</span><input name="name" maxlength="40" autocomplete="name" enterkeyhint="send" placeholder="Your name"></label></div>
    <i class="rule" aria-hidden="true"><b>Kaleidoskop 2026</b></i>
    <div class="pr"><div class="to"><span>To</span><b>Raufan</b></div></div>
    <div class="stamp" role="img" aria-label="Your stamp, cut from the pattern you turned"></div>
    <svg class="mark" viewBox="0 0 150 80" aria-hidden="true"><defs><path id="k26ring" d="M 95 40 m -24 0 a 24 24 0 1 1 48 0 a 24 24 0 1 1 -48 0"/></defs><g fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="95" cy="40" r="31"/><circle cx="95" cy="40" r="18.5" stroke-width="1.1"/><path d="M2 27c8-4 16 4 24 0s16-4 24 0 12 3 14 2M2 40c8-4 16 4 24 0s16-4 24 0 10 3 13 2M2 53c8-4 16 4 24 0s16-4 24 0 12 3 14 2" stroke-linecap="round"/></g><text font-size="8" fill="currentColor"><textPath href="#k26ring" textLength="146">KALEIDOSKOP · 2026 ·</textPath></text><text class="date" x="95" y="43.4" text-anchor="middle" font-size="10" fill="currentColor"></text></svg></div>
    <p class="note" role="status"></p><div class="acts"><button type="submit" class="go" disabled>Post it</button><button type="button" class="back">Back</button></div></form>`;
  document.body.append(box); const $ = (s) => box.querySelector(s); f = $('form'); stamp = $('.stamp'); msg = $('textarea'); from = $('input'); sig = $('canvas'); post = $('.go'); note = $('.note');
  msg.oninput = from.oninput = ready; msg.onkeydown = (e) => { if (e.key === 'Enter' && msg.value.split('\n').length > 1) e.preventDefault(); }; // two lines, like the card
  $('.back').onclick = shut; box.oncancel = (e) => { e.preventDefault(); shut(); }; $('.clear').onclick = () => { strokes = []; draw(); ready(); }; f.onsubmit = (e) => { e.preventDefault(); send(); };
  const pt = (e) => { const r = sig.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * sig.offsetWidth, (e.clientY - r.top) / r.height * sig.offsetHeight]; };
  sig.onpointerdown = (e) => { if (busy) return; e.preventDefault(); sig.setPointerCapture(e.pointerId); strokes.push(cur = [pt(e)]); }; sig.onpointermove = (e) => { if (cur) { cur.push(pt(e)); draw(); } };
  sig.onpointerup = sig.onpointercancel = () => { if (cur && cur.length < 2) strokes.pop(); cur = null; ready(); };
}
const ink = (x) => { x.lineWidth = 2; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = INK; strokes.forEach((s) => { x.beginPath(); s.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); }); };
function draw() { box.classList.toggle('signed', strokes.length > 0); ctx.clearRect(0, 0, sig.offsetWidth, sig.offsetHeight); ink(ctx); }
function sizeSig() { const k = Math.min(3, devicePixelRatio || 1); sig.width = sig.offsetWidth * k; sig.height = sig.offsetHeight * k; ctx = sig.getContext('2d'); ctx.scale(k, k); draw(); }
function sigPNG() { if (!strokes.length) return null; const c = document.createElement('canvas'); c.width = sig.offsetWidth * 2; c.height = sig.offsetHeight * 2; const x = c.getContext('2d'); x.scale(2, 2); ink(x); return c.toDataURL('image/png'); }
function ready() { post.disabled = busy || !(msg.value.trim() || from.value.trim() || strokes.length); }

export function open(canvas, sounds) {
  if (!box) build(); snd = sounds; img = cutStamp(canvas); stamp.innerHTML = stampHTML(img); busy = false; box.className = ''; box.querySelector('.bits')?.remove(); box.querySelector('form').getAnimations().forEach((a) => a.cancel()); note.textContent = ''; msg.readOnly = from.readOnly = false; post.textContent = 'Post it'; box.querySelector('.back').textContent = 'Back'; box.showModal(); sizeSig(); ready(); f.tabIndex = -1; f.focus({ preventScroll: true });
  if (still) return; const face = box.querySelector('.face'), r = stamp.getBoundingClientRect(), dx = innerWidth / 2 - r.left - r.width / 2, dy = innerHeight / 2 - r.top - r.height / 2, k = Math.min(innerWidth, innerHeight) * 0.8 / r.width;
  face.animate([{ transform: 'translateY(70vh) rotate(5deg)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }); // the card comes up, and the pattern shrinks onto it
  const a = stamp.animate([{ translate: `${dx}px ${dy}px`, scale: k, rotate: '-40deg' }, { translate: `${dx}px ${dy}px`, scale: k * 0.94, rotate: '-34deg', offset: 0.22, easing: 'cubic-bezier(0.6, 0, 0.3, 1)' }, { translate: '0 0', scale: 1.0, rotate: SPOT.r + 'deg' }], { duration: 900 }); a.onfinish = () => { snd.thud(3, 9); snd.note(4, 0.12); face.animate([{ transform: 'none' }, { transform: 'translateY(4px) rotate(.5deg)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' }); };
}
function shut() { // the card drops back down while the lights come up
  if (!box.open || box.classList.contains('closing')) return; box.classList.add('closing'); const a = f.animate(still ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: 'translateY(90vh) rotate(4deg)', opacity: 0 }], { duration: still ? 160 : 300, easing: still ? 'ease' : 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' });
  a.onfinish = () => { box.close(); box.classList.remove('closing'); a.cancel(); };
}
function scraps() { // what is left of the pattern after the stamp was cut
  const w = document.createElement('div'); w.className = 'bits'; w.setAttribute('aria-hidden', 'true'); box.append(w); let n = 0; const G = 1500;
  for (let i = 0; i < 18; i++) { const e = document.createElement('i'), s = 26 + Math.random() * 32, k = 3 + (i % 3), pts = Array.from({ length: k }, (_, j) => { const a = (j + Math.random() * 0.5) / k * 6.283; return `${50 + Math.cos(a) * 50}% ${50 + Math.sin(a) * 50}%`; });
    Object.assign(e.style, { width: s + 'px', height: s + 'px', margin: -s / 2 + 'px', clipPath: `polygon(${pts})`, backgroundImage: `url(${img})`, backgroundPosition: `${-20 - Math.random() * 190}px ${-20 - Math.random() * 190}px` }); w.append(e);
    const vx = (i / 17 - 0.5) * Math.min(innerWidth, 900) * 0.95 + (Math.random() - 0.5) * 80, vy = -(620 + Math.random() * 420), T = 1.7, r = (Math.random() - 0.5) * 900, rx = Math.random() * 720, fr = []; for (let q = 0; q <= 16; q++) { const t = q / 16 * T, x = vx * t * (1 - t * 0.18), y = vy * t + G * t * t / 2; fr.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(r * t / T).toFixed(0)}deg) rotateX(${(rx * t / T).toFixed(0)}deg)` }); }
    n++; e.animate(fr, { duration: T * 1000, delay: Math.random() * 60, fill: 'both' }).onfinish = () => { e.remove(); if (!--n) w.remove(); }; }
}
async function send() {
  if (busy || post.disabled) return; busy = true; ready(); document.activeElement?.blur?.(); note.textContent = ''; post.textContent = 'Posting…';
  const entry = { name: from.value, message: msg.value, drawData: sigPNG(), cardColor: PAPER, pattern: null, stickers: [{ k: 'kal26', ...SPOT, img }] }; let saved = null;
  try { saved = LIVE ? await (await import('https://muhraufan.com/components/Guestbook/guestbookService.js?v=5')).addEntry(entry) : await new Promise((r) => setTimeout(() => r({ id: '', ...entry }), 450)); } catch { saved = null; }
  if (!saved) { busy = false; ready(); post.textContent = 'Post it'; note.textContent = 'It didn’t go through. Try again?'; return; }
  window.K && (window.K.posted = entry); box.querySelector('.date').textContent = today(); msg.readOnly = from.readOnly = true; box.classList.add('posted'); snd.thud(2, 10); snd.chord();
  setTimeout(() => { // gone, and a word of thanks where it was
    const face = box.querySelector('.face'), end = () => { box.classList.add('sent'); note.innerHTML = '<b>' + ['Posted.', 'Thank', 'you!'].map((x, i) => `<span style="--i:${i}">${x}</span>`).join(' ') + '</b>' + (LIVE ? `<a href="https://muhraufan.com/cards.html#note-${encodeURIComponent(saved.id)}" target="_blank" rel="noopener">See it on the rack</a>` : '<span>This is a preview, so the card stayed here.</span>'); if (!still) { scraps(); snd.rustle(0.8); } box.querySelector('.back').textContent = 'Turn it again'; msg.value = from.value = ''; strokes = []; };
    if (still) return end(); snd.rustle(0.6); face.animate([{ transform: 'none', easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }, { transform: 'translateY(12px) rotate(-1.5deg)', offset: 0.25, easing: 'cubic-bezier(0.5, 0, 0.75, 0)' }, { transform: 'translate(12vw, -110vh) rotate(9deg)' }], { duration: 620 }).onfinish = end;
  }, 1300);
}
