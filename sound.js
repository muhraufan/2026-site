// Every sound is made here, no files: paper, scissors, keys, and one note a month.
let ac, out, off = false; try { off = localStorage.getItem('k26-mute') === '1'; } catch {}
export const muted = () => off;
export function toggle() { off = !off; try { localStorage.setItem('k26-mute', off ? '1' : '0'); } catch {} if (out) out.gain.setTargetAtTime(off ? 0 : 0.5, ac.currentTime, 0.03); }
let nz;
export function wake() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = off ? 0 : 0.5; out.connect(ac.destination); nz = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
function noise(at, dur, f, qv, vol, type = 'bandpass', f2) { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; s.buffer = nz; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = qv; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.5, dur + 0.05); }
function tone(at, f, dur, vol, type = 'sine') { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); }
const SC = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5];
export const note = (n, vol = 0.16) => { const f = SC[((Math.round(n) % 13) + 13) % 13]; tone(0, f, 1.1, vol); tone(0, f * 4, 0.12, vol * 0.3); };
export const rustle = (v = 1) => { for (let i = 0; i < 9; i++) noise(i * 0.09 + Math.random() * 0.05, 0.09 + Math.random() * 0.1, 2500 + Math.random() * 4000, 0.8, 0.11 * v); };
export const land = (m) => { for (let i = 0; i < 6; i++) noise(0.35 + i * 0.07 + Math.random() * 0.05, 0.05, 900 + Math.random() * 900, 1.5, 0.14); setTimeout(() => note(m, 0.13), 640); };
export const pick = () => noise(0, 0.06, 3800, 1, 0.12);
export const tap = (i = 0) => { noise(0, 0.05, 1200 + (i % 7) * 200, 2, 0.22); tone(0, SC[i % 8] * 0.75, 0.28, 0.09); };
let lt = 0; export const thud = (i, v) => { if (!ac || ac.currentTime - lt < 0.018) return; lt = ac.currentTime; noise(0, 0.09, 260 + (i % 5) * 90, 1.2, Math.min(0.5, v * 0.05), 'lowpass'); };
export const snip = () => { noise(0, 0.05, 5200, 3, 0.35); noise(0.07, 0.07, 3600, 3, 0.4); tone(0.12, 330, 0.5, 0.12, 'triangle'); tone(0.12, 247, 0.6, 0.08, 'triangle'); };
export const clack = (n) => { if (n === 0) { noise(0, 0.03, 2600, 3, 0.6); noise(0.05, 0.03, 1700, 3, 0.3); tone(0, 180, 0.06, 0.25, 'square'); } else if (n === 1) { noise(0, 0.025, 1500, 2, 0.6); noise(0.045, 0.02, 2200, 2, 0.25); } else { noise(0, 0.02, 4200, 4, 0.35); tone(0, 1250, 0.05, 0.08); } };
export const suck = () => noise(0, 0.16, 420, 0.8, 0.07);
export const low = () => { tone(0, 82, 0.5, 0.25); };
export const shutter = () => { noise(0, 0.03, 3000, 2, 0.4); noise(0.09, 0.04, 2000, 2, 0.35); };
export const roll = () => { for (let i = 0; i < 14; i++) noise(i * 0.05, 0.04, 700 + i * 60, 3, 0.2); };
export const scratch = () => noise(0, 0.08, 1900 + Math.random() * 900, 0.8, 0.07);
export const chord = () => [0, 2, 4, 7].forEach((n, i) => setTimeout(() => note(n, 0.12), i * 90));
