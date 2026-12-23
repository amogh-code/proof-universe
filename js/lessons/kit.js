// kit.js: pieces that several lessons share.
import { range, clamp, num } from '../stage.js';
export { range, clamp, mix, num, ease, C } from '../stage.js';
export const TAU = Math.PI * 2;
export const pol = (r, a) => [r * Math.cos(a), -r * Math.sin(a)];
export const poly = pts => `M${pts.map(p => p.map(v => +v.toFixed(3)).join(' ')).join('L')}Z`;
export const wedge = (x, y, r, a, b) => { const [p, q] = pol(r, a), [u, v] = pol(r, b), big = Math.abs(b - a) > Math.PI ? 1 : 0; return `M${x} ${y}L${x + p} ${y + q}A${r} ${r} 0 ${big} ${b > a ? 0 : 1} ${x + u} ${y + v}Z`; };
// a fraction written upright
export function frac(s, x, y, a, b, size = 7, col = 'ink', to) { const g = s.g(to); g.set({ transform: `translate(${x} ${y})` }); const t = s.text(0, -size * .22, a, size, { fill: col }, g), u = s.text(0, size * .92, b, size, { fill: col }, g), l = s.line(-size * .5, 0, size * .5, 0, col, size * .08, {}, g); g.write = (p, q) => { t.set({ text: p }); u.set({ text: q }); const w = Math.max(String(p).length, String(q).length); l.set({ x1: -size * .3 * w - .4, x2: size * .3 * w + .4 }); return g; }; return g.write(a, b); }
export const fracSvg = (a, b) => `<text x="24" y="21" text-anchor="middle" font-size="20" font-family="Main" fill="currentColor">${a}</text><path d="M13 25H35" stroke="currentColor" stroke-width="2"/><text x="24" y="43" text-anchor="middle" font-size="20" font-family="Main" fill="currentColor">${b}</text>`;
// a grid of square tiles, w by h, drawn from a corner
export function tiles(s, { x, y, u, fill = 'red', to, line = .5 }) {
  const g = s.g(to), body = s.rect(x, y, 0, 0, fill, {}, g), net = s.path('', { stroke: 'paper', w: line, cap: 'butt' }, g);
  g.size = (w, h) => { body.set({ width: Math.max(0, w * u), height: Math.max(0, h * u) }); let d = ''; for (let i = 1; i < w; i++) d += `M${x + i * u} ${y}V${y + h * u}`; for (let j = 1; j < h; j++) d += `M${x} ${y + j * u}H${x + w * u}`; net.set({ d }); return g; };
  g.body = body; return g;
}
export function numberLine(s, { from, to, y = 0, pad = 8, every = 1, labels = 1, size = 5, layer = s.under }) {
  const w = s.W - pad * 2, X = v => -w / 2 + (v - from) / (to - from) * w, g = s.g(layer);
  s.line(-s.W / 2, y, s.W / 2, y, 'ink', .7, {}, g);
  for (let v = from; v <= to + 1e-9; v += every) { const big = Math.abs(v) < 1e-9; s.line(X(v), y - (big ? 3 : 1.6), X(v), y + (big ? 3 : 1.6), 'ink', big ? 1 : .6, {}, g); if (labels && Math.abs(Math.round(v / labels) * labels - v) < 1e-9) s.text(X(v), y + 10, num(v), size, {}, g); }
  return { X, x: px => from + (px + w / 2) / w * (to - from), g, unit: w / (to - from) };
}
export const arrow = (s, col = 'red', w = 1.6, to) => { const g = s.g(to), l = s.line(0, 0, 0, 0, col, w, { cap: 'butt' }, g), h = s.path('', { fill: col }, g); g.aim = (x1, y1, x2, y2) => { const L = Math.hypot(x2 - x1, y2 - y1), n = Math.min(L, w * 3.2), ux = (x2 - x1) / (L || 1), uy = (y2 - y1) / (L || 1), bx = x2 - ux * n, by = y2 - uy * n, k = n * .5; l.set({ x1, y1, x2: bx, y2: by, show: L > .2 }); h.set({ d: `M${x2} ${y2}L${bx - uy * k} ${by + ux * k}L${bx + uy * k} ${by - ux * k}Z`, show: L > .2 }); return g; }; return g; };
export const near = (a, b, e) => Math.abs(a - b) <= e;
export const swatch = c => ({ svg: `<circle cx="24" cy="24" r="15" fill="${c}"/>` });
