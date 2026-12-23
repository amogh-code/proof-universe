// pics.js — one moving picture per level. Flat colour, no labels unless they are letters
// in the statement. Each entry gives sliders (one per letter) and draw(values, s), where
// s runs from 0 to 1 when the picture is tapped: it plays the idea of the proof.
const RED = 'var(--red)', BLUE = 'var(--blue)', YEL = 'var(--yellow)', INK = 'var(--ink)', PAPER = 'var(--paper)';
const mix = (a, b, s) => a + (b - a) * s;
const ease = s => s < .5 ? 4 * s ** 3 : 1 - (-2 * s + 2) ** 3 / 2;
const part = (s, a, b) => ease(Math.max(0, Math.min(1, (s - a) / (b - a))));
const rect = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" fill="${f}" ${o}/>`;
const circ = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${Math.max(0, r)}" fill="${f}" ${o}/>`;
const line = (x, y, X, Y, c = INK, w = 3, o = '') => `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}" ${o}/>`;
const poly = (ps, f, o = '') => `<polygon points="${ps.map(p => p.join()).join(' ')}" fill="${f}" ${o}/>`;
const path = (d, f = 'none', c = INK, w = 3, o = '') => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}" ${o}/>`;
const text = (x, y, t, o = '', size = 26) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central" class="pt" ${o}>${t}</text>`;
const group = (t, s) => `<g transform="${t}">${s}</g>`;
const range = n => Array.from({ length: Math.max(0, n) }, (_, i) => i);
const block = (x, y, u, f) => rect(x + 1, y + 1, u - 2, u - 2, f);
const hollow = 'stroke="var(--ink)" stroke-width="3"';
// the canvas is 400 × 300 throughout
const row = (x, y, n, u, f) => range(n).map(i => block(x + i * u, y, u, f)).join('');
const N = (name, val, max = 7, min = 0) => ({ name, val, max, min });
const COLS = [RED, BLUE, YEL, INK];

export const pics = {
  hand: () => ({ params: [], draw: (_, s) => { const y = mix(60, 178, ease(s)); return rect(150, 170, 100, 100, PAPER, `${hollow} stroke-width="5"`) + rect(158, y, 84, 84, RED); } }),
  feed: () => ({ params: [], draw: (_, s) => { const a = part(s, 0, .5), b = part(s, .5, 1); return rect(150, 125, 60, 50, INK) + poly([[210, 105], [260, 150], [210, 195]], INK) + rect(mix(30, 152, a), 125, 50, 50, RED, a > .98 ? 'opacity="0"' : '') + rect(mix(200, 320, b), 125, 50, 50, BLUE, b < .02 ? 'opacity="0"' : ''); } }),
  chain: () => ({ params: [], draw: (_, s) => range(7).map(i => { const a = part(s, i * .11, i * .11 + .3) * (i === 6 ? 88 : 68); return group(`translate(${60 + i * 45} 220) rotate(${a} 14 0)`, rect(0, -110, 14, 110, COLS[i % 3])); }).join('') + line(20, 221, 390, 221) }),
  halves: () => ({ params: [], draw: (_, s) => { const a = ease(s); return rect(mix(110, 210, a), 105 - 60 * Math.sin(a * Math.PI), 80, 90, RED) + rect(mix(200, 120, a), 105 + 60 * Math.sin(a * Math.PI), 80, 90, BLUE); } }),
  fork: () => ({ params: [], draw: (_, s) => { const a = ease(s); return path('M40 150 C120 150 130 70 200 70 S 280 150 360 150', 'none', INK, 6) + path('M40 150 C120 150 130 230 200 230 S 280 150 360 150', 'none', INK, 6) + rect(mix(25, 335, a), 135 - 80 * Math.sin(a * Math.PI) - 5, 36, 36, RED) + rect(mix(25, 335, a), 135 + 80 * Math.sin(a * Math.PI) - 5, 36, 36, BLUE, a > .97 || a < .03 ? 'opacity="0"' : ''); } }),

  bars: o => ({
    params: o.fixed ? [] : [N('a', o.a), N('b', o.b)],
    draw: (v, s) => {
      const a = v.a ?? o.a, b = v.b ?? o.b, x = o.extra ? 1 : 0, u = Math.min(38, 360 / (a + b + x || 1)), t = ease(s), L = 200 - (a + b + x) * u / 2;
      if (o.flip) return group(`rotate(${180 * t} 200 150)`, row(L, 150 - u / 2, a, u, RED) + row(L + a * u, 150 - u / 2, b, u, BLUE));
      if (o.extra) return block(mix(L, L + (a + b) * u, t), 150 - u / 2 - 60 * Math.sin(t * Math.PI), u, INK) + group(`translate(${-u * t + u} 0)`, row(L, 150 - u / 2, a, u, RED) + row(L + a * u, 150 - u / 2, b, u, BLUE));
      const g = (1 - t) * 50;
      return group(`translate(${-g} 0)`, row(L, 150 - u / 2, a, u, RED)) + group(`translate(${g} 0)`, row(L + a * u, 150 - u / 2, b, u, BLUE));
    },
  }),
  bars3: o => ({ params: [N('a', o.a, 5), N('b', o.b, 5), N('c', o.c, 5)], draw: (v, s) => {
    const u = Math.min(30, 300 / (v.a + v.b + v.c || 1)), n = v.a + v.b + v.c, L = 200 - n * u / 2;
    const r = (y, g1, g2) => row(L - g1, y, v.a, u, RED) + row(L + v.a * u, y, v.b, u, BLUE) + row(L + (v.a + v.b) * u + g2, y, v.c, u, YEL);
    const t = ease(s), g = 34 * (1 - t); return r(90, 0, g) + r(180, g, 0); } }),
  line: () => ({ params: [N('n', 4, 7)], draw: (v, s) => { const x = i => 40 + i * 40; return line(25, 170, 385, 170) + range(9).map(i => line(x(i), 162, x(i), 178)).join('') + circ(mix(x(v.n), x(v.n + 1), ease(s)), 170 - 60 * Math.sin(ease(s) * Math.PI), 15, RED); } }),
  scales: () => ({ params: [N('a', 3, 5), N('c', 2, 4)], draw: (v, s) => { const u = 26, t = part(s, 0, .8), pan = x => line(x - 75, 210, x + 75, 210, INK, 5) + range(v.a).map(i => block(x - 65 + i * u, 210 - u - 3, u, RED)).join('') + range(v.c).map(i => block(x - 65 + i * u, 210 - 2 * u - 3 - 170 * t, u, YEL)).join(''); return line(105, 240, 295, 240, INK, 5) + line(105, 210, 105, 240) + line(295, 210, 295, 240) + poly([[200, 240], [175, 285], [225, 285]], INK) + pan(105) + pan(295); } }),
  dominoes: o => ({ params: [], draw: (_, s) => { const n = 11; return line(10, 231, 390, 231) + range(n).map(i => { const a = part(s, i * .075, i * .075 + .22), h = 120 - i * 7, w = 13; return group(`translate(${24 + i * 34} 230) rotate(${a * (62 + i * 1.5)} ${w} 0)`, rect(0, -h, w, h, i === 0 ? RED : BLUE)); }).join('') + (o.strong ? range(5).map(i => path(`M${40 + i * 34} 95 Q ${130 + i * 14} ${40 - i * 2} 210 92`, 'none', INK, 2)).join('') : ''); } }),

  area: o => ({
    params: [N('a', o.a, 6), N('b', o.b, o.c ? 5 : 8), ...(o.c ? [N('c', o.c, 5)] : [])],
    draw: (v, s) => {
      const c = o.c ? v.c : 0, u = Math.min(34, 240 / Math.max(v.a + (o.row ? 1 : 0), 1), 340 / Math.max(v.b + c, 1)), t = ease(s), W = (v.b + c) * u, H = v.a * u, x = 200 - W / 2, y = 150 - H / 2, g = o.cut ? 40 * t : 0;
      let out = range(v.a).map(j => row(x - g / 2, y + j * u, v.b, u, RED) + row(x + v.b * u + g / 2, y + j * u, c, u, YEL)).join('');
      if (o.row) out += row(x, y + H + 50 * (1 - t), v.b, u, BLUE);
      if (!v.a || !(v.b + c)) out += v.a ? line(200, y, 200, y + H, INK, 4) : line(x, 150, x + W, 150, INK, 4);
      return o.turn ? group(`rotate(${90 * t} 200 150)`, out) : out;
    },
  }),
  box: o => ({ params: [N('a', o.a, 4, 1), N('b', o.b, 5, 1), N('c', o.c, 5, 1)], draw: (v, s) => {
    const u = 27, t = ease(s) * 16, dx = u * .5, dy = -u * .35, W = v.b * u + v.c * dx, H = v.a * u - v.c * dy, x0 = 200 - W / 2, y0 = 150 + H / 2; let out = '';
    for (let k = v.c - 1; k >= 0; k--) { const g = k * t, X = x0 + k * dx + g, Y = y0 + k * dy - g * .7;
      for (let i = 0; i < v.a; i++) for (let j = 0; j < v.b; j++) { const x = X + j * u, y = Y - (i + 1) * u; const st = 'stroke="var(--paper)" stroke-width="1.5"'; if (i === v.a - 1) out += poly([[x, y], [x + dx, y + dy], [x + u + dx, y + dy], [x + u, y]], YEL, st); if (j === v.b - 1) out += poly([[x + u, y], [x + u + dx, y + dy], [x + u + dx, y + u + dy], [x + u, y + u]], BLUE, st); out += rect(x, y, u, u, RED, st); } }
    return out; } }),
  square: o => ({ params: [N('a', o.a, 7, 1), N('b', o.b, 5, 1)], draw: (v, s) => { const u = 220 / (v.a + v.b), A = v.a * u, B = v.b * u, g = 26 * ease(s), x = 200 - (A + B + g) / 2, y = 150 - (A + B + g) / 2; return rect(x, y, A, A, RED) + rect(x + A + g, y, B, A, YEL) + rect(x, y + A + g, A, B, YEL) + rect(x + A + g, y + A + g, B, B, BLUE); } }),

  stairs: o => ({ params: [N('n', o.n, 8, 1)], draw: (v, s) => { const n = v.n, u = Math.min(30, 230 / (n + 1)), t = ease(s), x = 200 - (n + 1) * u / 2, y = 150 + n * u / 2; const st = c => range(n).map(i => range(i + 1).map(j => block(x + i * u, y - (j + 1) * u, u, c)).join('')).join(''); const cx = x + (n + 1) * u / 2, cy = y - n * u / 2; return group(`translate(${mix(46, u, t)} 0)`, st(RED)) + group(`translate(${mix(-46, 0, t)} ${mix(0, 0, t)}) rotate(${mix(0, 180, t)} ${cx} ${cy}) translate(${t * u} 0)`, st(BLUE)); } }),
  corners: o => ({ params: [N('n', o.n, 8, 1)], draw: (v, s) => { const u = Math.min(34, 250 / v.n), x = 200 - v.n * u / 2, y = 150 + v.n * u / 2; return range(v.n).map(k => { const t = part(s === 0 ? 1 : s, k / (v.n + 1), (k + 1.6) / (v.n + 1)), g = (1 - t) * 60; return `<g opacity="${t > 0 ? 1 : 0}">` + range(2 * k + 1).map(i => { const c = i <= k ? [k, i] : [2 * k - i, k]; return block(x + c[0] * u + g, y - (c[1] + 1) * u - g, u, COLS[k % 3]); }).join('') + '</g>'; }).join(''); } }),
  doubling: o => ({ params: [N('n', o.n, 7, 1)], draw: (v, s) => { const w = 340, t = ease(s); let x = 30, out = ''; const total = 2 ** v.n; out += rect(30, 180, w, 60, INK); range(v.n).forEach(k => { const W = w * 2 ** k / total; out += rect(x, mix(80, 110, t), W - 1, 60, COLS[k % 3]); x += W; }); return out + rect(x, mix(80, 110, t), w / total, 60, PAPER, 'stroke="var(--ink)" stroke-width="2"'); } }),
  cubes: o => ({ params: [N('n', o.n, 5, 1)], draw: (v, s) => { const T = v.n * (v.n + 1) / 2, u = 260 / T, x = 200 - 130, y = 280; let base = 0, out = ''; range(v.n).forEach(k0 => { const k = k0 + 1, t = part(s === 0 ? 1 : s, k0 / (v.n + 1), (k0 + 1.6) / (v.n + 1)), g = (1 - t) * 40; for (let i = 0; i < base + k; i++) for (let j = 0; j < base + k; j++) if (i >= base || j >= base) out += t > 0 ? rect(x + i * u + g + .7, y - (j + 1) * u - g + .7, u - 1.4, u - 1.4, COLS[k0 % 3]) : ''; base += k; }); return out; } }),

  lamps: o => ({ params: [], toggles: ['P', 'Q'].filter(x => o.f.includes(x)), draw: (v, s, o2) => { const xs = o2.toggles, w = 400 / xs.length; const on = evalF(o.f, v); return xs.map((p, i) => group(`translate(${w * (i + .5)} 100)`, `<g data-toggle="${p}">` + circ(0, 0, 46, v[p] ? COLS[i] : PAPER, hollow) + text(0, 1, p, `fill="${v[p] ? '#fff' : INK}"`, 38) + '</g>')).join('') + line(200, 160, 200, 200) + rect(130, 200, 140, 70, on ? INK : PAPER, hollow) + text(200, 236, on ? 'true' : 'false', `fill="${on ? PAPER : INK}"`, 28); } }),
  liar: () => ({ params: [], draw: (_, s) => { const k = Math.floor(s * 7.99) % 2; return rect(120, 70, 160, 160, k ? RED : PAPER, `${hollow} stroke-width="6"`) + text(200, 152, k ? 'true' : 'false', `fill="${k ? '#fff' : INK}"`, 46) + path('M300 110 C360 110 360 190 300 190', 'none', INK, 5) + poly([[300, 178], [282, 190], [300, 202]], INK) + path('M100 190 C40 190 40 110 100 110', 'none', INK, 5) + poly([[100, 98], [118, 110], [100, 122]], INK); } }),

  crowd: o => ({ params: [], toggles: range(7).map(i => `p${i}`), init: Object.fromEntries(range(7).map(i => [`p${i}`, i !== 3])), draw: (v) => { const all = range(7).every(i => v[`p${i}`]), any = range(7).some(i => v[`p${i}`]); return range(7).map(i => group(`translate(${50 + i * 50} ${150 + (i % 2) * 34})`, `<g data-toggle="p${i}">` + rect(-24, -60, 48, 130, 'transparent') + circ(0, -30, 15, v[`p${i}`] ? RED : PAPER, hollow) + path('M-19 40 V8 A19 19 0 0 1 19 8 V40 Z', v[`p${i}`] ? RED : PAPER) + '</g>')).join('') + text(110, 50, '∀', `fill="${all ? INK : '#bbb'}"`, 60) + text(290, 50, '∃', `fill="${any ? INK : '#bbb'}"`, 60); } }),
  love: () => ({ params: [], toggles: range(4).flatMap(i => range(4).map(j => `${i}${j}`)), init: Object.fromEntries(range(4).map(i => [`${i}${(i + 1) % 4}`, true])), draw: v => { const u = 50, x = 100, y = 50, hit = range(4).find(j => range(4).every(i => v[`${i}${j}`])); return range(4).map(i => circ(x - 26, y + i * u + 25, 14, BLUE) + circ(x + i * u + 25, y - 22, 14, hit === i ? RED : PAPER, hollow)).join('') + range(16).map(k => { const i = k >> 2, j = k % 4, on = v[`${i}${j}`]; return `<g data-toggle="${i}${j}">` + rect(x + j * u + 2, y + i * u + 2, u - 4, u - 4, on ? (hit === j ? RED : YEL) : PAPER, 'stroke="var(--ink)" stroke-width="2"') + '</g>'; }).join('') + text(350, 110, '∃∀', `fill="${hit === undefined ? '#bbb' : INK}"`, 42) + text(350, 180, '∀∃', `fill="${range(4).every(i => range(4).some(j => v[`${i}${j}`])) ? INK : '#bbb'}"`, 42); } }),
  barber: () => ({ params: [], draw: (_, s) => { const k = Math.floor(s * 7.99) % 2; return circ(200, 95, 38, PAPER, `${hollow} stroke-width="5"`) + path('M140 270 V205 A60 60 0 0 1 260 205 V270 Z', RED) + (k ? path('M170 105 Q200 160 230 105 Q200 122 170 105', INK) : '') + group(`translate(${k ? 285 : 245} ${k ? 60 : 110}) rotate(${k ? 30 : -20})`, rect(-6, 0, 12, 60, BLUE) + rect(-20, -16, 40, 18, INK)); } }),

  pairs: o => ({ params: [N('a', o.a, 11), ...(o.b !== undefined ? [N('b', o.b, 9)] : [])], draw: (v, s) => { const b = v.b ?? 0, u = Math.min(38, 360 / (Math.ceil(v.a / 2) + Math.ceil(b / 2) + 1)), t = ease(s), y = 150 - u, g = (1 - t) * 40; const ra = Math.ceil(v.a / 2), rb = Math.ceil(b / 2), W = (ra + rb) * u, x = 200 - W / 2; let out = range(v.a).map(i => block(x - g / 2 + (i >> 1) * u, y + (i % 2) * u, u, RED)).join(''); const odd = v.a % 2; out += range(b).map(i => { let j = i; if (odd && b % 2) { const top = 1 - (i % 2); return block(x + ra * u + g / 2 + (((i + 1) >> 1) - t) * u + (i % 2 ? 0 : 0), y + top * u, u, i === 0 ? YEL : BLUE); } return block(x + ra * u + g / 2 + (j >> 1) * u, y + (j % 2) * u, u, BLUE); }).join(''); return out + (o.b === undefined ? text(200, 250, v.a % 2 ? 'odd' : 'even', `fill="${INK}"`, 30) : ''); } }),
  oddarea: o => ({ params: [N('a', o.a, 7, 1), N('b', o.b, 7, 1)], draw: (v, s) => { const u = Math.min(36, 230 / Math.max(v.a, v.b)), x = 200 - v.b * u / 2, y = 150 - v.a * u / 2, g = 7 * ease(s), n = v.a * v.b; return range(n).map(k => { const i = Math.floor(k / v.b), j0 = k % v.b; const last = n % 2 && k === n - 1; return block(x + j0 * u, y + i * u + (last ? g * 4 : 0), u, last ? YEL : (Math.floor(j0 / 2) + i) % 2 && j0 !== v.b - (v.b % 2) ? BLUE : RED); }).join(''); } }),
  walk: () => ({ params: [N('a', 2, 4), N('b', 5, 6), N('c', 8, 9)], draw: (v, s) => { const a = v.a, b = Math.max(a, v.b), c = Math.max(b, v.c), x = i => 30 + i * 37, t = ease(s), hop = (p, q, col, y) => range(q - p).map(i => path(`M${x(p + i)} 180 Q ${x(p + i + .5)} ${y} ${x(p + i + 1)} 180`, 'none', col, 5)).join(''); const e = mix(a, c, t); return line(20, 180, 385, 180) + range(10).map(i => circ(x(i), 180, 4, INK)).join('') + hop(a, b, RED, 120) + hop(b, c, BLUE, 120) + circ(x(a), 210, 13, RED) + circ(x(b), 210, 13, BLUE) + circ(x(c), 210, 13, YEL) + circ(x(e), 180, 10, INK); } }),
  race: () => ({ params: [N('a', 5, 9), N('b', 3, 9)], draw: v => { const u = 34, m = Math.min(v.a, v.b); return range(v.a).map(i => block(40 + i * u, 90, u, i < m ? RED : YEL)).join('') + range(v.b).map(i => block(40 + i * u, 160, u, i < m ? BLUE : YEL)).join('') + line(38, 70, 38, 215) + line(41 + m * u, 78, 41 + m * u, 206, INK, 2, 'stroke-dasharray="5 5"') + text(200, 250, v.a <= v.b ? 'a ≤ b' : 'b < a', `fill="${INK}"`, 30); } }),
  root2: () => ({ params: [], draw: (_, s) => { let out = '', a = 240; const depth = 1 + s * 5; let ps = [[80, 270], [80, 30], [320, 270]]; for (let i = 0; i < 7; i++) { if (i < depth) out += poly(ps, COLS[i % 3], `opacity="${Math.min(1, depth - i)}"`); const [A, B, C] = ps, h = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2]; ps = [h, A, B]; a /= Math.SQRT2; } return out; } }),

  rect: o => ({ params: [N('n', o.n, 24, 1), N('d', o.d, 12, 1)], draw: (v, s) => { const d = v.d, r = Math.ceil(v.n / d), u = Math.min(30, 340 / d, 240 / r), x = 200 - d * u / 2, y = 150 - r * u / 2, ok = v.n % d === 0; return rect(x, y, d * u, r * u, PAPER, `${hollow} ${ok ? '' : 'stroke-dasharray="6 6"'}`) + range(v.n).map(i => block(x + (i % d) * u, y + Math.floor(i / d) * u, u, ok ? RED : Math.floor(i / d) === r - 1 ? YEL : BLUE)).join(''); } }),
  rect2: o => ({ params: [N('d', o.d, 7, 1), N('a', o.a, 4, 1), N('b', o.b, 4, 1)], draw: (v, s) => { const u = Math.min(32, 230 / (v.a + v.b)), g = 46 * (1 - ease(s)), x = 200 - v.d * u / 2, y = 150 - (v.a + v.b) * u / 2; return range(v.a).map(j => row(x, y + j * u - g / 2, v.d, u, RED)).join('') + range(v.b).map(j => row(x, y + (v.a + j) * u + g / 2, v.d, u, BLUE)).join(''); } }),
  factorial: o => ({ params: [N('n', o.n, 5, 1), N('d', 3, 5, 1)], draw: (v, s) => { let f = 1; range(v.n).forEach(i => { f *= i + 1; }); const d = Math.min(v.d, v.n), r = f / d, cols = d === 1 ? Math.min(f, 12) : d * Math.max(1, Math.min(Math.floor(24 / d), Math.ceil(Math.sqrt(f * 1.4) / d))), u = Math.min(30, 340 / cols, 230 / Math.ceil(f / cols)), x = 200 - cols * u / 2, y = 145 - Math.ceil(f / cols) * u / 2; void r; void s; return range(f).map(i => rect(x + (i % cols) * u + .7, y + Math.floor(i / cols) * u + .7, u - 1.4, u - 1.4, COLS[Math.floor((i % cols) / d) % 2 ? 0 : 1])).join('') + text(200, 284, `${v.n}! = ${f}`, `fill="${INK}"`, 24); } }),
  neighbours: o => ({ params: [N('n', o.n, 23, 1)], draw: v => { const n = v.n, d = k => range(k).map(i => i + 1).filter(i => k % i === 0), u = 14, dot = (k, y, c) => d(k).map(i => circ(30 + (i - 1) * 15, y, i === 1 ? 8 : 6.5, i === 1 ? YEL : c)).join(''); void u; return text(200, 56, String(n), `fill="${RED}"`, 36) + dot(n, 105, RED) + line(22, 150, 385, 150, INK, 2) + dot(n + 1, 195, BLUE) + text(200, 246, String(n + 1), `fill="${BLUE}"`, 36); } }),
  tree: o => ({ params: [N('n', o.n, 99, 2)], draw: v => { let out = '', x = 0; const f = n => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return 0; }; const node = (n, dep) => { const d = f(n); if (!d) { const X = 40 + x++ * 55; out += circ(X, 60 + dep * 44, 19, RED) + text(X, 61 + dep * 44, n, 'fill="#fff"', 19); return X; } const Y = 60 + dep * 44, l = node(d, dep + 1), i = out.length; void i; const r = node(n / d, dep + 1), X = (l + r) / 2; out = line(X, Y, l, Y + 44, INK, 2) + line(X, Y, r, Y + 44, INK, 2) + out + circ(X, Y, 19, PAPER, hollow) + text(X, Y + 1, n, `fill="${INK}"`, 18); return X; }; node(v.n, 0); return group(`translate(${200 - (40 + (x - 1) * 27.5)} -20)`, out); } }),
  euclid: o => ({ params: [N('n', o.n, 6, 1)], draw: (v, s) => { let f = 1; range(v.n).forEach(i => { f *= i + 1; }); const k = f + 1; let p = 2; while (k % p) p++; const u = 26; return range(v.n).map(i => block(200 - v.n * u / 2 + i * u, 40, u, BLUE)).join('') + text(200, 105, `${v.n}! + 1 = ${k}`, `fill="${INK}"`, 32) + line(200, 130, 200, mix(130, 168, ease(s || 1)), INK, 4) + circ(200, 215, 42, RED) + text(200, 217, p, 'fill="#fff"', p > 99 ? 30 : 40) + text(300, 217, `> ${v.n}`, `fill="${INK}"`, 30); } }),

  sym: o => ({ params: [], buttons: [['turn', '↻'], ['flip', '⇋']], init: { m: [1, 0, 0, 1] }, draw: v => { const m = v.m; const tri = a => [Math.sin(a) * 105, -Math.cos(a) * 105]; const c = [RED, BLUE, YEL], P = [0, 1, 2].map(i => tri(i * 2 * Math.PI / 3)); return group(`translate(200 165) matrix(${m[0]} ${m[1]} ${m[2]} ${m[3]} 0 0)`, [0, 1, 2].map(i => { const [a, b] = [P[i], P[(i + 1) % 3]]; return poly([[0, 0], a, b], c[i]); }).join('') + [0, 1, 2].map(i => circ(P[i][0], P[i][1], 13, INK)).join('')); void o; } }),
  slope: o => ({ params: [N('x', 5, 10)], draw: (v, s) => { const f = { flat: () => 1.6, line: x => x, sum: x => .12 * x * x + .35 * x, powers: x => x ** 3 / 27 }[o.f], X = x => 50 + x * 60, Y = y => 260 - y * 45, x = v.x / 2, h = mix(1.4, .02, ease(s || 1)); const m = (f(x + h) - f(x)) / h; const c = fn => 'M' + range(51).map(i => `${X(i / 10)} ${Y(fn(i / 10))}`).join(' L'); return line(40, 260, 380, 260) + line(50, 20, 50, 270) + (o.f === 'sum' ? path(c(x => .12 * x * x), 'none', BLUE, 4) + path(c(x => .35 * x), 'none', YEL, 5) : '') + path(c(f), 'none', INK, 5) + line(X(x - 2), Y(f(x) - 2 * m), X(x + 2), Y(f(x) + 2 * m), RED, 5) + circ(X(x), Y(f(x)), 9, RED); } }),
  grow: o => ({ params: [N('x', 7, 9, 3), N('d', 2, 4)], draw: (v, s) => { const A = v.x * 20, B = o.two ? v.x * 15 : A, d = v.d * 9, g = 10 * ease(s), x = 200 - (A + d) / 2, y = 150 - (B + d) / 2; return rect(x, y, A, B, RED) + rect(x + A + g, y, d, B, BLUE) + rect(x, y + B + g, A, d, BLUE) + rect(x + A + g, y + B + g, d, d, PAPER, 'stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 3"'); } }),
  gears: () => ({ params: [], draw: (_, s) => { const g = (x, y, n, c, a) => { const r = n * 5.2; return group(`translate(${x} ${y}) rotate(${a})`, range(n).map(i => group(`rotate(${i * 360 / n})`, rect(-5, -r - 9, 10, 14, c))).join('') + circ(0, 0, r, c) + rect(-3, -r + 6, 6, r - 6, PAPER)); }; const t = ease(s) * 180; return g(105, 150, 14, RED, t) + g(226, 150, 7, BLUE, -t * 2 + 25) + g(318, 150, 8, YEL, t * 1.75); } }),

  venn: o => ({ params: [], toggles: [], draw: (_, s) => venn2(o, s) }),
  venn3: o => ({ params: [], draw: () => venn2(o) }),
  nest: () => ({ params: [], draw: (_, s) => { const t = ease(s); return rect(20, 20, 360, 260, t > .5 ? BLUE : PAPER, hollow) + circ(200, 150, 110, t > .5 ? PAPER : BLUE, hollow) + circ(200, 160, 55, t > .5 ? YEL : RED, hollow) + (t > .5 ? '' : ''); } }),
  arrows: o => ({ params: [], draw: (_, s) => { const A = 4, y = i => 50 + i * 66, m1 = [1, 0, 3, 2], m2 = o.one ? [2, 0, 1, 3] : [0, 2, 1, 3], t = ease(s || 1); return range(A).map(i => line(65, y(i), mix(65, 200, Math.min(1, t * 2)), mix(y(i), y(m1[i]), Math.min(1, t * 2)), INK, 3)).join('') + range(A).map(i => line(200, y(i), mix(200, 335, Math.max(0, t * 2 - 1)), mix(y(i), y(m2[i]), Math.max(0, t * 2 - 1)), INK, 3)).join('') + range(A).map(i => circ(65, y(i), 17, RED) + circ(200, y(i), 17, BLUE) + circ(335, y(i), 17, YEL)).join(''); } }),
  diagonal: () => ({ params: [], toggles: range(36).map(i => `c${i}`), init: Object.fromEntries(range(36).map(i => [`c${i}`, (i * 7 + (i >> 2) * 3) % 5 < 2])), draw: (v, s) => { const u = 34, x = 98, y = 14, t = part(s || 1, .1, .9); return range(36).map(k => { const i = Math.floor(k / 6), j = k % 6, on = v[`c${k}`]; return `<g data-toggle="c${k}">` + rect(x + j * u + 1.5, y + i * u + 1.5, u - 3, u - 3, on ? (i === j ? RED : BLUE) : PAPER, `stroke="${i === j ? 'var(--red)' : 'var(--ink)'}" stroke-width="${i === j ? 4 : 1.5}"`) + '</g>'; }).join('') + range(6).map(j => (j < t * 6 ? rect(x + j * u + 1.5, 244, u - 3, u - 3, v[`c${j * 7}`] ? PAPER : YEL, hollow) : '')).join('') + range(6).map(i => circ(x - 20, y + i * u + 17, 6, INK)).join(''); } }),
  blob: o => ({ params: [], draw: (_, s) => { const t = ease(s), b = (cx, cy, r, k, f, w) => 'M' + range(60).map(i => { const a = i / 60 * 2 * Math.PI, R = r * (1 + k * Math.sin(3 * a + 1) + k * .7 * Math.cos(2 * a)); return `${cx + R * Math.cos(a) * (1 + t * .2)} ${cy + R * Math.sin(a) * (1 - t * .25)}`; }).join(' L') + 'Z'; return path(b(190, 150, 100, .28 * t + .04), BLUE, INK, 4) + (o.piece ? '' : path(b(185 + 30 * t, 140, 40, .3 * t), YEL, INK, 3, 'stroke-dasharray="7 5"')); } }),
  program: () => ({ params: [], draw: (_, s) => { const k = Math.floor(s * 7.99) % 2; return rect(40, 90, 130, 120, PAPER, `${hollow} stroke-width="5"`) + text(105, 150, k ? 'stops' : 'runs', `fill="${INK}"`, 32) + rect(230, 90, 130, 120, k ? RED : BLUE) + group('translate(295 150)', k ? group(`rotate(${s * 900})`, path('M34 0 A34 34 0 1 1 0 -34', 'none', '#fff', 10)) : rect(-26, -26, 52, 52, '#fff')) + path('M172 120 H226', 'none', INK, 5) + path('M228 180 H176', 'none', INK, 5) + poly([[216, 108], [232, 120], [216, 132]], INK) + poly([[184, 168], [168, 180], [184, 192]], INK); } }),
  mirror: () => ({ params: [], draw: (_, s) => { let out = ''; const n = 2 + ease(s || 1) * 6; for (let i = 0; i < n; i++) { const k = .72 ** i; out += group(`translate(${200 + 12 * i * k} ${150}) scale(${k}) rotate(${i * 4})`, rect(-170, -130, 340, 260, COLS[i % 4], 'stroke="var(--paper)" stroke-width="6"')); } return out; } }),
};

function venn2(o) {
  const inA = (x, y) => (x - 0) ** 2 + (y - 0) ** 2 < 1, has = {
    A: (x, y) => Math.hypot(x + .5, y - (o.k === 'venn3' ? .35 : 0)) < 1, B: (x, y) => Math.hypot(x - .5, y - (o.k === 'venn3' ? .35 : 0)) < 1, C: (x, y) => Math.hypot(x, y + .5) < 1 };
  void inA;
  const f = (e, p) => { const js = e.replace(/\(([^()]*(?:\([^()]*\))?[^()]*)\)ᶜ/g, '!($1)').replace(/([ABC])ᶜ/g, '!$1').replace(/∪/g, '||').replace(/∩/g, '&&'); return ev(js, p); };
  const S = o.k === 'venn3' ? 46 : 52;
  const one = (cx, e, c) => { let out = rect(cx - 92, 58, 184, 184, PAPER, hollow); for (let j = 0; j < 30; j++) for (let i = 0; i < 30; i++) { const x = (i + .5 - 15) * 6.1, y = (j + .5 - 15) * 6.1, p = { A: has.A(x / S, -y / S), B: has.B(x / S, -y / S), C: has.C(x / S, -y / S) }; if (f(e, p)) out += rect(cx + x - 2.3, 150 + y - 2.3, 4.6, 4.6, c); } const cs = o.k === 'venn3' ? [[-.5, -.35], [.5, -.35], [0, .5]] : [[-.5, 0], [.5, 0]]; return out + cs.map(([x, y]) => circ(cx + x * S, 150 + y * S, S, 'none', 'stroke="var(--ink)" stroke-width="2.5"')).join(''); };
  return one(102, o.l, RED) + one(298, o.r, BLUE);
}
// a tiny reader for the set and lamp formulas above: ! && || → ↔ and brackets
function ev(s, p) {
  const t = s.match(/&&|\|\||[!()¬∧∨→↔A-Z]/g); let i = 0;
  const atom = () => { const c = t[i++]; if (c === '!' || c === '¬') return !atom(); if (c === '(') { const v = iff(); i++; return v; } return !!p[c]; };
  const and = () => { let v = atom(); while (t[i] === '&&' || t[i] === '∧') { i++; const w = atom(); v = v && w; } return v; };
  const or = () => { let v = and(); while (t[i] === '||' || t[i] === '∨') { i++; const w = and(); v = v || w; } return v; };
  const imp = () => { const v = or(); if (t[i] === '→') { i++; const w = imp(); return !v || w; } return v; };
  const iff = () => { let v = imp(); while (t[i] === '↔') { i++; v = v === imp(); } return v; };
  return iff();
}
const evalF = ev;

// ── the frame around a picture ──
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function picture(spec, { still = false, colour } = {}) {
  const box = document.createElement('div'); box.className = 'pic';
  const make = pics[spec.k] ?? pics.hand, p = make(spec), vals = { ...(p.init ?? {}) };
  for (const x of p.params) vals[x.name] = x.val;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 400 300'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', spec.alt ?? 'A picture of the statement');
  let s = 0, raf = 0, dir = 1;
  const draw = () => { svg.innerHTML = p.draw(vals, s, p); };
  const run = () => {
    cancelAnimationFrame(raf);
    if (reduce()) { s = dir > 0 ? 1 : 0; dir = -dir; return draw(); }
    const from = s, to = dir > 0 ? 1 : 0, t0 = performance.now(), D = 1500; dir = -dir;
    const step = t => { const k = Math.min(1, (t - t0) / D); s = from + (to - from) * k; draw(); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  draw(); box.append(svg);
  if (still) { s = spec.at ?? 0; draw(); return { el: box, run, stop() {} }; }
  svg.addEventListener('click', e => { const t = e.target.closest('[data-toggle]')?.dataset.toggle; if (t) { vals[t] = !vals[t]; draw(); } else run(); });
  if (p.buttons) {
    const bar = document.createElement('div'); bar.className = 'sliders';
    for (const [k, sign] of p.buttons) { const b = document.createElement('button'); b.className = 'round'; b.textContent = sign; b.setAttribute('aria-label', k); b.onclick = () => { const c = Math.cos(2 * Math.PI / 3), n = Math.sin(2 * Math.PI / 3), R = k === 'turn' ? [c, n, -n, c] : [-1, 0, 0, 1], from = vals.m, to = mul(R, from), t0 = performance.now(); cancelAnimationFrame(raf); const step = t => { const q = Math.min(1, (t - t0) / 450), e = ease(q); vals.m = k === 'turn' ? mul(rot(e * 2 * Math.PI / 3), from) : mul([1 - 2 * e, 0, 0, 1], from); if (q === 1) vals.m = to; draw(); if (q < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }; bar.append(b); }
    box.append(bar);
  } else if (p.params.length) {
    const bar = document.createElement('div'); bar.className = 'sliders';
    p.params.forEach((x, i) => {
      const l = document.createElement('label'), r = document.createElement('input'), c = colour?.(x.name) ?? ['red', 'blue', 'yellow'][i];
      l.className = `slider c-${c}`; r.type = 'range'; r.min = x.min; r.max = x.max; r.value = x.val; r.setAttribute('aria-label', x.name);
      const tag = document.createElement('span'); tag.textContent = x.name;
      r.oninput = () => { cancelAnimationFrame(raf); vals[x.name] = +r.value; draw(); };
      l.append(tag, r); bar.append(l);
    });
    box.append(bar);
  }
  return { el: box, run, stop: () => cancelAnimationFrame(raf) };
}
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3]];
const rot = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)];
