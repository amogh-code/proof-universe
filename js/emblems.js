// emblems.js: one small picture for each lesson, on a 100 by 100 square.
const R = '#d8311f', B = '#0e638e', Y = '#fac22b', K = '#000', W = '#fff', M = '#e4e4e0', T = Math.PI * 2;
const n = v => +v.toFixed(2), r = (c, f) => Array.from({ length: c }, (_, i) => f(i)).join('');
const box = (x, y, w, h, f, s = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}" ${s}/>`, dot = (x, y, q, f, s = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(q)}" fill="${f}" ${s}/>`;
const path = (d, f = 'none', s = '') => `<path d="${d}" fill="${f}" ${s}/>`, ink = (w = 3, c = K) => `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const poly = p => `M${p.map(q => q.map(n).join(' ')).join('L')}Z`, cv = (f, a = 8, b = 92, c = 60) => Array.from({ length: c + 1 }, (_, i) => { const x = a + (b - a) * i / c; return `${i ? 'L' : 'M'}${n(x)} ${n(f(x))}`; }).join('');
const at = (q, a, x = 50, y = 50) => [x + q * Math.cos(a), y + q * Math.sin(a)], arrow = (a, b, c, d, f, w = 5) => { const L = Math.hypot(c - a, d - b), u = (c - a) / L, v = (d - b) / L, x = c - u * w * 2.4, y = d - v * w * 2.4; return path(`M${n(a)} ${n(b)}L${n(x)} ${n(y)}`, 'none', `stroke="${f}" stroke-width="${w}"`) + path(poly([[c, d], [x - v * w * 1.3, y + u * w * 1.3], [x + v * w * 1.3, y - u * w * 1.3]]), f); };
const sier = (x, y, s, k) => k ? sier(x, y, s / 2, k - 1) + sier(x - s / 4, y + s * .43, s / 2, k - 1) + sier(x + s / 4, y + s * .43, s / 2, k - 1) : path(poly([[x, y], [x - s / 2, y + s * .86], [x + s / 2, y + s * .86]]), B);
const art = {
  ten: () => r(10, i => dot(14 + (i % 5) * 18, 38 + Math.floor(i / 5) * 22, 7.6, i < 7 ? R : B)),
  times: () => r(12, i => box(12 + (i % 4) * 19.5, 21 + Math.floor(i / 4) * 19.5, 17.6, 17.6, B)),
  pieces: () => box(8, 14, 84, 20, W, ink(2.4)) + box(8, 14, 42, 20, R) + box(8, 40, 84, 20, W, ink(2.4)) + box(8, 40, 28, 20, B) + box(8, 66, 84, 20, W, ink(2.4)) + box(8, 66, 70, 20, Y) + path('M50 14v20M36 40v20M64 40v20' + r(5, i => `M${22 + i * 14} 66v20`), 'none', ink(2)),
  below: () => path('M4 62H96', 'none', ink(2.6)) + r(9, i => path(`M${10 + i * 10} ${i === 4 ? 54 : 58}v${i === 4 ? 16 : 8}`, 'none', ink(i === 4 ? 4 : 2))) + arrow(80, 40, 22, 40, R, 6),
  primes: () => r(25, i => { const v = i + 1, p = v > 1 && !r(v, d => d > 1 && v % d === 0 ? 'x' : ''); return box(10 + (i % 5) * 16.4, 10 + Math.floor(i / 5) * 16.4, 14.4, 14.4, p ? B : M); }),
  balance: () => path('M44 90L50 26L56 90Z', K) + path('M14 26H86', 'none', ink(4)) + path('M14 26L4 62M14 26L24 62M86 26L76 62M86 26L96 62', 'none', ink(1.6)) + path('M2 62H26Q22 72 14 72T2 62ZM74 62H98Q94 72 86 72T74 62Z', K) + box(7, 46, 15, 15, Y, ink(1.6)) + dot(80, 57, 5, B) + dot(91, 57, 5, B) + dot(85.5, 48, 5, B),
  machines: () => path('M50 4V96', 'none', `stroke="${M}" stroke-width="6"`) + box(24, 26, 52, 20, R) + box(24, 54, 52, 20, B) + dot(50, 11, 9, W, ink(2.6)) + dot(50, 89, 9, Y, ink(2.6)),
  squares: () => box(10, 10, 48, 48, B) + box(60, 10, 30, 48, Y) + box(10, 60, 48, 30, Y) + box(60, 60, 30, 30, W, 'stroke="#000" stroke-width="2.4" stroke-dasharray="5 4"'),
  patterns: () => r(5, k => { const u = 16.4, c = [R, B, Y][k % 3], s = 9; return r(k + 1, i => box(s + k * u, s + i * u, u - 1.2, u - 1.2, c) + (i < k ? box(s + i * u, s + k * u, u - 1.2, u - 1.2, c) : '')); }),
  angles: () => path(poly([[50, 10], [94, 86], [6, 86]]), W, ink(3)) + path('M6 86L19 63.500A26 26 0 0 1 32 86Z', R) + path('M94 86L68 86A26 26 0 0 1 81 63.500Z', B) + path('M50 10L63 32.500A26 26 0 0 1 37 32.500Z', Y) + path(poly([[50, 10], [94, 86], [6, 86]]), 'none', ink(3)),
  area: () => path(poly([[8, 82], [58, 82], [34, 22]]), B) + path(poly([[58, 82], [34, 22], [84, 22]]), Y, 'transform="translate(6)"'),
  pythagoras: () => path(poly([[40, 56], [40, 32], [72, 56]]), K) + box(16, 32, 24, 24, R) + box(40, 56, 32, 32, B) + path(poly([[40, 32], [72, 56], [96, 24], [64, 0]]), Y),
  circle: () => r(12, i => { const a = at(42, i * T / 12), b = at(42, (i + 1) * T / 12); return path(`M50 50L${a.map(n).join(' ')}A42 42 0 0 1 ${b.map(n).join(' ')}Z`, i % 2 ? Y : R); }),
  waves: () => path('M4 50H96', 'none', ink(1.6)) + path(cv(x => 50 - 30 * Math.sin((x - 8) / 84 * T), 8, 92), 'none', ink(6, B)),
  slope: () => path('M12 8V88H92', 'none', ink(2.6)) + path(poly([[12, 88], [84, 88], [84, 22]]), Y) + path('M12 88L84 22', 'none', ink(6, R)),
  curves: () => path('M4 88H96', 'none', ink(2.6)) + path(cv(x => 18 + (x - 50) ** 2 / 25, 9, 91), 'none', ink(5.5, B)) + dot(50, 18, 8, Y, ink(2.6)),
  doubling: () => r(6, i => box(9 + i * 14, 90 - 2.5 * 2 ** i, 12, 2.5 * 2 ** i, Y)) + path('M4 91H96', 'none', ink(2.6)),
  logs: () => box(26, 28, 74, 22, Y) + box(4, 50, 74, 22, M) + r(7, i => { const q = Math.log10(i + 1) * 78; return path(`M${n(30 + q)} 50v-10M${n(8 + q)} 50v10`, 'none', ink(2)); }),
  e: () => path(`M8 88${cv(x => 88 - 9 * Math.exp((x - 8) / 40), 8, 92).replace('M', 'L')}V88Z`, R) + path('M8 6V88H96', 'none', ink(2.6)),
  zoom: () => dot(44, 44, 34, W, ink(5)) + path('M69 69L92 92', 'none', ink(9)) + path('M22 62L66 26', 'none', ink(6, R)),
  fill: () => r(8, i => { const h = 22 + 46 * Math.sin((i + .5) / 8 * 2.7); return box(10 + i * 10, 88 - h, 9, h, Y); }) + path(cv(x => 88 - 22 - 46 * Math.sin((x - 10) / 80 * 2.7), 10, 90), 'none', ink(5, B)) + path('M6 89H94', 'none', ink(2.6)),
  copycat: () => path(cv(x => 50 - 26 * Math.sin((x - 50) / 11), 6, 94, 90), 'none', ink(8, B)) + path(cv(x => { const t = (x - 50) / 11; return 50 - 26 * (t - t ** 3 / 6 + t ** 5 / 120); }, 14.5, 85.500, 90), 'none', ink(3.4, Y)),
  flow: () => r(16, i => { const x = 14 + (i % 4) * 24, y = 14 + Math.floor(i / 4) * 24, a = Math.sin(x / 26) * 1.1 + .1; return arrow(x - 9 * Math.cos(a), y - 9 * Math.sin(a), x + 10 * Math.cos(a), y + 10 * Math.sin(a), i === 6 || i === 9 ? R : B, 3.2); }),
  paths: () => sier(50, 8, 90, 4),
  bell: () => r(11, i => { const h = 74 * Math.exp(-((i - 5) ** 2) / 8); return box(6 + i * 8, 88 - h, 7, h, B); }) + path('M4 89H96', 'none', ink(2.6)),
  doors: () => box(6, 18, 26, 66, R, ink(2.4)) + box(37, 18, 26, 66, W, ink(2.4)) + box(68, 18, 26, 66, R, ink(2.4)) + path('M41 80l4 -13h10l4 13z', Y, ink(2)) + dot(27, 52, 2.4, Y) + dot(89, 52, 2.4, Y),
  evidence: () => r(64, i => box(9 + (i % 8) * 10.4, 9 + Math.floor(i / 8) * 10.4, 8.8, 8.8, i === 0 ? R : i % 9 === 5 ? B : M)),
  arrows: () => arrow(14, 84, 74, 66, R, 6) + arrow(74, 66, 44, 16, B, 6) + arrow(14, 84, 43, 21, K, 4),
  grids: () => path(r(7, i => `M${n(-6 + i * 16)} ${n(96 - i * 5)}L${n(20 + i * 16)} ${n(20 - i * 5)}M${n(-6 + i * 4.300)} ${n(96 - i * 12.600)}L${n(90 + i * 4.300)} ${n(66 - i * 12.600)}`), 'none', `stroke="#bcbbb5" stroke-width="1.6"`) + path(poly([[31, 78], [63, 68], [76, 30], [44, 40]]), Y, ink(2)) + arrow(31, 78, 66, 67, R, 5) + arrow(31, 78, 45, 36, B, 5),
  turns: () => dot(50, 50, 36, 'none', `stroke="${M}" stroke-width="4"`) + arrow(50, 50, 90, 50, B, 6) + arrow(50, 50, 50, 10, R, 6) + path('M72 50A22 22 0 0 0 50 28', 'none', ink(3)),
  fourier: () => path(cv(x => { const t = (x - 6) / 88 * T * 1.5; return 50 - 32 * (Math.sin(t) + Math.sin(3 * t) / 3 + Math.sin(5 * t) / 5 + Math.sin(7 * t) / 7); }, 6, 94, 140), 'none', ink(5, R)),
  clock: () => dot(50, 50, 43, W, ink(3)) + path(r(90, i => { const a = at(43, i / 90 * T - T / 4), b = at(43, i * 2 / 90 * T - T / 4); return `M${a.map(n).join(' ')}L${b.map(n).join(' ')}`; }), 'none', `stroke="${R}" stroke-width=".8"`),
  symmetry: () => path(poly([0, 1, 2].map(i => at(48, i * T / 3 - T / 4, 50, 58))), W, ink(4)) + dot(50, 30, 9, R) + dot(74, 72, 9, B) + dot(26, 72, 9, Y),
  bridges: () => path('M22 50Q18 18 56 16M22 50Q46 40 56 16M22 50Q18 82 56 84M22 50Q46 60 56 84M22 50H88M56 16L88 50L56 84', 'none', ink(4.500, B)) + [[22, 50], [56, 16], [56, 84], [88, 50]].map(p => dot(...p, 8, K)).join(''),
  curved: () => dot(50, 50, 44, W, ink(3)) + path('M50 10Q22 24 14 62Q50 78 86 62Q78 24 50 10Z', Y, ink(3)) + path('M50 10Q54 40 50 74M8 36Q50 52 92 36', 'none', `stroke="#0004" stroke-width="1.500"`),
  infinity: () => path('M50 50C36 24 8 24 8 50S36 76 50 50S92 24 92 50S64 76 50 50Z', 'none', `stroke="${Y}" stroke-width="13"`) + path('M50 50C36 24 8 24 8 50S36 76 50 50S92 24 92 50S64 76 50 50Z', 'none', ink(2)),
  chaos: () => path(cv(x => 50 - 40 * Math.sin((x - 8) / 84 * 2.8) * Math.cos((x - 8) / 5.300) * .9, 8, 92, 160), 'none', ink(3, B)) + path(cv(x => { const t = (x - 8) / 84; return 50 - 40 * Math.sin(t * 2.8) * Math.cos((x - 8) / 5.300 + t * t * 3.400) * .9; }, 8, 92, 160), 'none', ink(3, R)),
  fourth: () => { const D = [[44, 0], [0, -44], [16, -12], [-20, -14]], c = [R, B, K, Y], P = Array.from({ length: 16 }, (_, i) => D.reduce((p, d, k) => i >> k & 1 ? [p[0] + d[0], p[1] + d[1]] : p, [30, 85])); return r(16, i => r(4, k => i >> k & 1 ? '' : path(`M${P[i].join(' ')}L${P[i | 1 << k].join(' ')}`, 'none', ink(3, c[k])))) + P.map(p => dot(...p, 3.2, K)).join(''); },
  truth: () => dot(50, 50, 44, W, ink(3)) + dot(43, 55, 28, Y) + [[82, 40], [76, 72], [56, 13], [84, 56], [28, 19]].map(p => dot(...p, 3.6, R)).join(''),
  mystery: () => box(36, 2, 28, 96, '#f1f1ee') + path('M50 2V98', 'none', ink(3, R)) + [90, 74, 65, 53, 47, 36, 28, 22, 12].map(y => dot(50, y, 5, K)).join(''),
};
export const emblem = l => `<svg viewBox="0 0 100 100" aria-hidden="true">${(art[l.id] ?? art.ten)()}</svg>`;
