// sound.js: small wooden sounds, made here, no files.
let ctx = null, on = (() => { try { return localStorage.getItem('pu-sound') !== 'off'; } catch { return true; } })();
export const soundOn = () => on;
export function setSound(v) { on = v; try { localStorage.setItem('pu-sound', v ? 'on' : 'off'); } catch { /* private window */ } }
addEventListener('pointerdown', () => { if (!ctx && on) try { ctx = new (window.AudioContext ?? window.webkitAudioContext)(); } catch { /* silent */ } if (ctx?.state === 'suspended') ctx.resume(); }, { capture: true });
function note(f, at, len, vol, type = 'sine') {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (type === 'triangle') o.frequency.exponentialRampToValueAtTime(f * .7, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .02);
}
const buzz = ms => { if (matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(ms); };
export function knock(p = 0) { buzz(6); if (on && ctx) note(420 * 2 ** (p / 12), 0, .07, .05, 'triangle'); }
export function thud() { buzz(14); if (on && ctx) note(130, 0, .16, .11, 'triangle'); }
export function chime() { buzz([10, 50, 14]); if (on && ctx) [0, 4, 7].forEach((n, i) => note(523.25 * 2 ** (n / 12), i * .07, .5, .035)); }
export function finale() { buzz([12, 60, 12, 60, 24]); if (on && ctx) [0, 4, 7, 12, 16].forEach((n, i) => note(392 * 2 ** (n / 12), i * .09, .9, .035)); }
