import { range, clamp, mix, num, near, C, poly, pol, wedge, TAU, numberLine } from './kit.js';
const deg = r => r * 180 / Math.PI, rad = d => d * Math.PI / 180, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ang = (p, q) => Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
// the corner at b between a and c, as a filled wedge
const corner = (b, a, c, r) => { let u = ang(b, a), v = ang(b, c), d = ((v - u) % TAU + TAU) % TAU; if (d > Math.PI) { [u, v] = [v, u]; d = TAU - d; } return { d: wedge(b[0], b[1], r, u, u + d), size: d, from: u }; };

const angles = {
  id: 'angles', name: 'Corners', color: 'red', know: 'An angle is a turn. Everything about shapes follows from that.',
  steps: [
    { say: 'Turn the arm to a square corner.', after: 'An angle is how far you turned. A quarter turn is 90°, a full turn 360°.', play(s) {
      const R = 38, a = s.val(rad(24), { k: 500, d: 36 }), f = s.path('', { fill: 'red' }), arm = s.line(0, 10, 0, 10, 'ink', 2), t = s.text(0, 40, '', 11), O = [-8, 12]; s.line(...O, O[0] + R + 8, O[1], 'ink', 2);
      const p = q => [O[0] + R * Math.cos(q), O[1] - R * Math.sin(q)], k = s.hold({ x: p(a.v)[0], y: p(a.v)[1], label: 'Arm', step: [-3, -1], fix(x, y) { let q = Math.atan2(O[1] - y, x - O[0]); if (q < -1) q += TAU; q = clamp(q, rad(3), rad(178)); a.to(q); return p(q); }, snap() { if (near(deg(a.goal), 90, 4)) { a.to(Math.PI / 2); return p(Math.PI / 2); } return null; }, drop() { if (a.goal === Math.PI / 2) s.done(); else s.note(a.goal > Math.PI / 2 ? 'A bit too far.' : 'A bit further.'); } });
      s.frame(() => { const e = p(a.v); arm.set({ x1: O[0], y1: O[1], x2: e[0], y2: e[1] }); f.set({ d: wedge(...O, 20, 0, a.v) }); t.set({ text: `${num(deg(a.v))}°` }); }); s.solve = () => k.glide(...p(Math.PI / 2));
    } },
    { say: 'Tear off the three corners.', after: 'Side by side they make a straight line. Half a turn, 180°.', play(s) {
      const P = [[-34, 8], [34, 8], [-10, -38]], col = ['red', 'blue', 'yellow'], body = s.path(poly(P), { fill: 'paper', stroke: 'ink', w: .9 }), w = range(3, i => corner(P[i], P[(i + 1) % 3], P[(i + 2) % 3], 15)), base = 38; void body; s.line(-26, base, 26, base, 'ink', .7);
      const order = [0, 2, 1]; let acc = 0; const slot = {}; order.forEach(i => { slot[i] = acc; acc += w[i].size; }); let n = 0;
      const gs = range(3, i => { const g = s.g(), x = s.val(P[i][0]), y = s.val(P[i][1]), r = s.val(0, { k: 120, d: 18 }); s.path(wedge(0, 0, 15, w[i].from, w[i].from + w[i].size), { fill: col[i] }, g); s.frame(() => g.set({ transform: `translate(${x.v} ${y.v}) rotate(${r.v})` })); return s.tap(g, () => { if (g.off) return; g.off = true; x.to(0); y.to(base); let q = -deg(slot[i] - w[i].from); q = ((q + 180) % 360 + 360) % 360 - 180; r.to(q); s.thud(); if (++n === 3) s.done(900); }, 'Corner'); });
      s.solve = async () => { for (const i of order) if (!gs[i].off) { await gs[i].press(); await s.wait(350); } };
    } },
    { say: 'Try to break it. Drag the top.', after: 'Fat, thin or lopsided, the three corners always make a straight line.', play(s) {
      const A = [-34, 6], B = [34, 6], T = s.path('', { stroke: 'ink', w: .9 }), W = ['red', 'blue', 'yellow'].map(c => s.path('', { fill: c }, s.under)), D = ['red', 'yellow', 'blue'].map(c => s.path('', { fill: c })), y0 = 40; s.line(-26, y0, 26, y0, 'ink', .7); let far = 0;
      const k = s.hold({ x: -8, y: -32, label: 'Top corner', step: [5, 5], fix: (x, y) => [clamp(x, -s.W / 2 + 6, s.W / 2 - 6), clamp(y, -44, -6)], move(x, y, h) { far += Math.hypot(x - (h.px ?? x), y - (h.py ?? y)); h.px = x; h.py = y; }, drop() { if (far > 38) s.done(150); else s.note('Pull it further.'); } });
      s.frame(() => { const P = [k.vx.v, k.vy.v], a = corner(A, B, P, 11), b = corner(B, P, A, 11), c = corner(P, A, B, 11); T.set({ d: poly([A, B, P]) }); [a, b, c].forEach((q, i) => W[i].set({ d: q.d })); let u = 0;[a, c, b].forEach((q, i) => { D[i].set({ d: wedge(0, y0, 15, u, u + q.size) }); u += q.size; }); });
      s.solve = () => k.glide(28, -36, -30, -16);
    } },
    { say: 'Two corners are 50° and 60°. The third?', after: '180 − 50 − 60 = 70.', play(s) {
      const A = [-32, 8], L = 64, a = rad(50), b = rad(60), h = L * Math.tan(a) * Math.tan(b) / (Math.tan(a) + Math.tan(b)), P = [A[0] + h / Math.tan(a), A[1] - h], B = [32, 8]; s.path(poly([A, B, P]), { stroke: 'ink', w: .9 }); [[A, B, P, 'red', '50°'], [B, P, A, 'blue', '60°']].forEach(([p, q, r, c, t]) => { const w = corner(p, q, r, 13); s.path(w.d, { fill: c }, s.under); const m = pol(8.2, w.from + w.size / 2); s.text(p[0] + m[0], p[1] + m[1] + 1.4, t, 4.4, { fill: 'paper' }); });
      const y0 = 42; s.line(-26, y0, 26, y0, 'ink', .7); s.path(wedge(0, y0, 15, 0, a), { fill: 'red' }); s.path(wedge(0, y0, 15, Math.PI - b, Math.PI), { fill: 'blue' }); const g = s.path('', { fill: 'yellow' }), top = s.path('', { fill: 'yellow' }), v = s.val(0, { k: 110, d: 18 }); s.frame(() => { g.set({ d: wedge(0, y0, 13.4, a, a + Math.max(.001, v.v)) }); top.set({ d: wedge(P[0], P[1], 13, ang(P, A), ang(P, A) + Math.min(v.v, rad(70)) + .001) }); });
      s.pad({ right: 70, max: 3, async show(n) { await Promise.race([v.to(rad(Math.min(n, 200))), s.wait(900)]); if (n !== 70) s.note(n < 70 ? 'There is still a gap.' : 'Too wide to fit.'); } });
    } },
    { say: 'Shrink the shape to a dot.', after: 'All the turns add to one full circle. Walk around any shape and you turn 360°.', play(s) {
      const n = 5, P = [[-26, 22], [24, 26], [36, -8], [4, -34], [-34, -12]], col = ['red', 'blue', 'yellow', 'red', 'blue'], c = [0, -2], body = s.path('', { stroke: 'ink', w: 1 }), ex = range(n, i => ({ e: s.path('', { fill: col[i] }, s.under), l: s.line(0, 0, 0, 0, 'ink', .6, {}, s.under) })), k = s.val(1, { k: 160, d: 24 }); let ok = false;
      s.frame(() => { const Q = P.map(p => [mix(c[0], p[0], k.v), mix(c[1], p[1], k.v)]); body.set({ d: poly(Q) }); ex.forEach((o, i) => { const q = Q[i], a = ang(P[(i + n - 1) % n], P[i]), b = ang(P[i], P[(i + 1) % n]), d = ((b - a) % TAU + TAU) % TAU, e = pol(17, a); o.e.set({ d: wedge(q[0], q[1], 13, a, a + d) }); o.l.set({ x1: q[0], y1: q[1], x2: q[0] + e[0], y2: q[1] + e[1] }); }); });
      const sl = s.slider({ min: 0, max: 1, label: 'Shrink', move(v) { k.to(1 - v); if (v > .97 && !ok) { ok = true; s.done(700); } } }); s.solve = () => sl.glide(1);
    } },
    { say: 'Slide the point round. Watch its corner.', after: 'Always 90°. Any point on a half circle sees the straight side at a square corner.', play(s) {
      const R = 40, O = [0, 18], A = [-R, O[1]], B = [R, O[1]]; s.path(`M${A.join(' ')}A${R} ${R} 0 0 1 ${B.join(' ')}Z`, { stroke: 'ink', w: 1 }, s.under); const t = s.path('', { stroke: 'blue', w: 1.2 }), w = s.path('', { fill: 'yellow' }), l = s.text(0, 36, '', 9), a = s.val(2.2, { k: 500, d: 36 }); let lo = 2.2, hi = 2.2; const p = q => [O[0] + R * Math.cos(q), O[1] - R * Math.sin(q)];
      const k = s.hold({ x: p(2.2)[0], y: p(2.2)[1], label: 'Point on the curve', step: [5, 0], fix(x, y) { let q = Math.atan2(O[1] - y, x - O[0]); if (q < -1.57) q += TAU; q = clamp(q, .16, Math.PI - .16); a.to(q); lo = Math.min(lo, q); hi = Math.max(hi, q); return p(q); }, drop() { if (hi - lo > 1.1) s.done(150); else s.note('Slide it further.'); } });
      s.frame(() => { const P = p(a.v), q = corner(P, A, B, 11); t.set({ d: `M${A.join(' ')}L${P.join(' ')}L${B.join(' ')}` }); w.set({ d: q.d }); l.set({ text: `${num(deg(q.size))}°` }); }); s.solve = () => k.glide(...p(1.2), ...p(.5));
    } },
  ],
};

const area = {
  id: 'area', name: 'Area', color: 'blue', know: 'Slide, cut and turn all you like. Area never changes.',
  steps: [
    { say: 'Push the top over. Does the area change?', after: 'Still 24. It is a stack of thin slices, and sliding slices adds nothing.', play(s) {
      const u = 8.6, w = 6 * u, h = 4 * u, x = -w / 2, y = 22, n = 16, bars = range(n, i => s.rect(0, y - (i + 1) * h / n, w, h / n + .15, i % 2 ? 'blue' : 'blue', { opacity: i % 2 ? 1 : .86 })), t = s.text(0, 43, 'area 24', 8.5, { words: true }); let far = 0; s.line(x, y + 4, x + w, y + 4, 'ink', .6); s.text(0, y + 10.5, '6', 6); const hl = s.line(0, 0, 0, 0, 'ink', .6), ht = s.text(0, 0, '4', 6); void t;
      const lim = Math.max(18, s.W / 2 - w / 2 - 4), k = s.hold({ x: 0, y: y - h, label: 'Top edge', step: [5, 0], fix: q => [clamp(q, -lim, lim), y - h], move: q => { far = Math.max(far, Math.abs(q)); }, drop() { if (far > 12) s.done(200); } });
      s.frame(() => { const d = k.vx.v; bars.forEach((b, i) => b.set({ x: x + d * (i + .5) / n })); const r = x + Math.min(0, d) - 4; hl.set({ x1: r, x2: r, y1: y, y2: y - h }); ht.set({ x: r - 4, y: y - h / 2 + 2 }); }); s.solve = () => k.glide(lim * .8, y - h);
    } },
    { say: 'Turn the twin to finish the shape.', after: 'Two of the same triangle make a slanted box. So a triangle is half of base × height.', play(s) {
      const A = [-32, 22], B = [18, 22], P = [-10, -18], M = [(B[0] + P[0]) / 2, (B[1] + P[1]) / 2], R = 25, a = s.val(0, { k: 260, d: 24 }); s.path(poly([A, B, P]), { fill: 'blue' }); const g = s.g(s.under), tw = s.path(poly([A, B, P]), { fill: 'yellow' }, g); void tw;
      s.frame(() => g.set({ transform: `rotate(${-deg(a.v)} ${M[0]} ${M[1]})` })); const p = q => [M[0] + R * Math.cos(-.6 + q), M[1] - R * Math.sin(-.6 + q)]; s.path(`M${p(0).join(' ')}A${R} ${R} 0 0 0 ${p(Math.PI).join(' ')}`, { stroke: 'mist', w: 1 }, s.over);
      const k = s.hold({ x: p(0)[0], y: p(0)[1], label: 'Turn', step: [-5, -5], fix(x, y) { let q = Math.atan2(M[1] - y, x - M[0]) + .6; if (q < -.8) q += TAU; q = clamp(q, 0, Math.PI); a.to(q); return p(q); }, snap() { const q = a.goal > 2.5 ? Math.PI : a.goal; a.to(q); return p(q); }, drop() { if (a.goal === Math.PI) s.done(300); else s.note('Keep turning: half a turn.'); } }); s.solve = () => k.glide(...p(1.5), ...p(Math.PI));
    } },
    { say: 'Make a triangle with an area of 6.', after: 'The base is 4, so the height must be 3. Anywhere along that line works.', play(s) {
      const u = 10, X = i => (i - 3.5) * u, Y = j => 34 - j * u; range(8, i => range(7, j => s.disc(X(i), Y(j), .8, 'soft', {}, s.under))); const A = [X(1), Y(0)], B = [X(5), Y(0)], T = s.path('', { fill: 'blue' }, s.under), t = s.text(0, 46, '', 8, { words: true }), row = s.line(X(0), Y(3), X(7), Y(3), 'yellow', 1.6, { opacity: 0 }, s.under); [A, B].forEach(p => s.disc(...p, 2, 'ink')); let j = 1; const lab = () => t.set({ text: `4 × ${j} ÷ 2 = ${2 * j}` }); lab();
      const k = s.hold({ x: X(2), y: Y(1), label: 'Top corner', step: [u, u], fix: (x, y) => [clamp(x, X(0), X(7)), clamp(y, Y(6), Y(1))], move(x, y) { const m = Math.round((34 - y) / u); if (m !== j) { j = m; s.tock(m * 2); lab(); } }, snap: (x, y) => [X(Math.round(x / u + 3.5)), Y(Math.round((34 - y) / u))], drop() { if (j === 3) { row.set({ opacity: 1 }); s.done(300); } } }); s.frame(() => T.set({ d: poly([A, B, [k.vx.v, k.vy.v]]) })); s.solve = () => k.glide(X(5), Y(3));
    } },
    { say: 'Twice as wide, twice as tall. How much bigger?', after: '4 times. In 3D it would be 8, which is why giants would need much thicker legs.', more: 'Double an animal in every direction and it weighs 8 times as much, but its bones are only 4 times as strong, because strength follows the area of a slice. Elephants are not scaled up mice.', play(s) {
      const u = 34, g = s.g(), v = s.val(1), c = s.rect(-u, 34 - u, u, u, 'blue', {}, s.over), out = s.path('', { stroke: 'ink', w: .8, dash: '1.8 1.8' }); s.frame(() => out.set({ d: `M${-u} 34h${u * v.v}v${-u * v.v}h${-u * v.v}z` })); void c; v.to(2);
      const o = [2, 4, 8]; s.pick(o.map(x => `${x} times`), { right: 1, async show(i) { g.textContent = ''; const at = [[0, 0], [0, 1], [1, 1], [1, 0]]; for (let k = 1; k < Math.min(o[i], 4); k++) { s.rect(-u + at[k][1] * u + .4, 34 - u - (at[k][0]) * u + .4, u - .8, u - .8, 'yellow', {}, g); s.tock(k * 3); await s.wait(170); } if (i === 0) s.note('There is still room.'); if (i === 2) { range(4, k => s.rect(u + 4, 34 - (k + 1) * u * .5, u * .3, u * .4, 'red', {}, g)); s.note('Four would be left over.'); } await s.wait(250); } });
    } },
  ],
};

const pyth = {
  id: 'pythagoras', name: 'Three squares', color: 'yellow', know: '*a*^2 + *b*^2 = *c*^2 is a picture. It fits on a napkin.',
  steps: [
    { say: 'Slide three triangles into the outlines.', after: 'Same box, same four triangles. So the tilted square *c*^2 equals *a*^2 + *b*^2 together.', play(s) {
      const a = 28, b = 48, S = a + b, x = -S / 2, y = -S / 2 - 3, P = (p, q) => [x + p, y + q]; s.rect(x, y, S, S, 'none', { stroke: 'ink', w: 1 }, s.over);
      const c2 = s.path(poly([P(a, 0), P(S, a), P(b, S), P(0, b)]), { fill: 'yellow' }, s.under), ct = s.text(0, y + S / 2 + 4, 'c^2', 13), aa = s.rect(x, y + b, a, a, 'red', { opacity: 0 }, s.under), bb = s.rect(x + a, y, b, b, 'blue', { opacity: 0 }, s.under), at = s.text(x + a / 2, y + b + a / 2 + 3.5, 'a^2', 10, { opacity: 0, fill: 'paper' }), bt = s.text(x + a + b / 2, y + b / 2 + 4, 'b^2', 13, { opacity: 0, fill: 'paper' });
      s.path(poly([P(0, 0), P(a, 0), P(0, b)]), { fill: 'ink' });
      const T = [[[[S, S], [S, a], [b, S]], [-b, -a]], [[[S, 0], [a, 0], [S, a]], [0, b]], [[[0, S], [0, b], [b, S]], [a, 0]]]; let n = 0;
      T.forEach(([pts, m]) => s.path(poly(pts.map(p => P(p[0] + m[0], p[1] + m[1]))), { stroke: 'ink', w: .5, dash: '1.5 1.5' }));
      const hs = T.map(([pts, m], i) => { const c = [(pts[0][0] * 2 + pts[1][0] + pts[2][0]) / 4, (pts[0][1] * 2 + pts[1][1] + pts[2][1]) / 4], h0 = P(...c), g = s.g(); s.path(poly(pts.map(p => [p[0] - c[0], p[1] - c[1]])), { fill: 'ink', stroke: 'paper', w: .5 }, g); const goal = [h0[0] + m[0], h0[1] + m[1]];
        const k = s.hold({ el: g, x: h0[0], y: h0[1], label: `Triangle ${i + 1}`, step: [4, 4], snap: (p, q) => Math.hypot(p - goal[0], q - goal[1]) < 13 ? goal : h0, grab() { if (!n) s.tween(200, t => { ct.set({ opacity: 1 - t }); }); }, drop(p) { if (p === goal[0] && (m[0] || k.y === goal[1]) && !k.ok && k.y === goal[1]) { k.ok = true; k.lock(); s.thud(); if (++n === 3) s.tween(500, t => { c2.set({ opacity: 1 - t }); aa.set({ opacity: t }); bb.set({ opacity: t }); at.set({ opacity: t }); bt.set({ opacity: t }); }).then(() => s.done(300)); } } }); k.goal = goal; return k; });
      s.solve = async () => { for (const k of hs) if (!k.ok) await k.glide(...k.goal); };
    } },
    { say: 'Sides 3 and 4. How long is the slope?', after: '9 tiles and 16 tiles make 25. A square of 25 has side 5.', play(s) {
      const u = 6.3, O = [-5, 6], g = s.g(); const A = [O[0], O[1] - 3 * u], B = [O[0] + 4 * u, O[1]]; const sq = (p, q, n, c, to) => { const dx = (q[0] - p[0]) / n, dy = (q[1] - p[1]) / n; return range(n * n, k => { const i = k % n, j = Math.floor(k / n), f = (a, b) => [p[0] + dx * a + dy * b, p[1] + dy * a - dx * b]; const e = s.path(poly([f(i + .05, j + .05), f(i + .95, j + .05), f(i + .95, j + .95), f(i + .05, j + .95)]), { fill: c }, to); return e; }); };
      const r = sq(O, A, 3, 'red', g), b = sq(B, O, 4, 'blue', g); void r; void b; const h = s.g(); s.path(poly([O, A, B]), { fill: 'ink' });
      const o = [5, 6, 7]; s.pick(o, { right: 0, async show(i) { h.textContent = ''; const n = o[i], L = 5, all = sq(A, B, n, 'yellow', h); void L; all.forEach(e => e.set({ opacity: 0 })); for (let k = 0; k < Math.min(25, all.length); k++) { all[k].set({ opacity: 1 }); s.tock(k % 12); await s.wait(28); } if (n > 5) s.note(`${n} × ${n} is ${n * n}. You only have 9 + 16.`); await s.wait(350); } });
    } },
    { say: 'Walk 8 blocks east, 6 north. Straight home?', after: '64 + 36 = 100, so 10 blocks. This is how a map app measures distance.', play(s) {
      const u = 8.4, x = -4 * u, y = 28; s.path(range(9, i => `M${x + i * u} ${y}v${-7 * u}`).join('') + range(8, j => `M${x} ${y - j * u}h${8 * u}`).join(''), { stroke: 'mist', w: 2 }, s.under); s.line(x, y, x + 8 * u, y, 'blue', 1.8); s.line(x + 8 * u, y, x + 8 * u, y - 6 * u, 'red', 1.8); s.text(0, y + 9, '8', 8); s.text(x + 8 * u + 6, y - 3 * u + 3, '6', 8); s.disc(x + 8 * u, y - 6 * u, 2.4, 'ink'); const h = s.line(x, y, x, y, 'ink', 1.8), v = s.val(0, { k: 70, d: 15 }), t = s.text(-8, -10, '', 9); s.disc(x, y, 2.4, 'ink');
      s.frame(() => h.set({ x2: x + .8 * u * v.v, y2: y - .6 * u * v.v })); s.pad({ right: 10, max: 2, async show(n) { t.set({ text: num(n) }); await Promise.race([v.to(Math.min(n, 13)), s.wait(1000)]); if (n !== 10) s.note(n < 10 ? 'You stop short of home.' : 'You overshoot.'); } });
    } },
    { say: 'Open the hinge until both sides match.', after: 'They match only at a square corner. Builders still check corners this way, with 3,\u00a04,\u00a05.', play(s) {
      const O = [-14, 8], a = 22, b = 28, th = s.val(rad(58), { k: 300, d: 30 }), A = [O[0] + b, O[1]], q1 = s.path('', { fill: 'red' }), q2 = s.path('', { fill: 'blue' }), q3 = s.path('', { fill: 'yellow' }), tr = s.path('', { fill: 'ink' }), bar = s.g(), w = 78, k0 = w / 2600; s.rect(-39, 40, 0, 5, 'red', {}, bar); const b1 = s.rect(-39, 40, a * a * k0, 4.5, 'red', {}, bar), b2 = s.rect(-39 + a * a * k0, 40, b * b * k0, 4.5, 'blue', {}, bar), b3 = s.rect(-39, 45, 0, 4.5, 'yellow', {}, bar); void b1; void b2;
      const sq = (p, q, s1) => { const d = [q[0] - p[0], q[1] - p[1]], n = [d[1] * s1, -d[0] * s1]; return poly([p, q, [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]]); }, p = t => [O[0] + a * Math.cos(t), O[1] - a * Math.sin(t)];
      const k = s.hold({ x: p(th.v)[0], y: p(th.v)[1], label: 'Hinge', step: [-1.5, 0], fix(x, y) { let t = clamp(Math.atan2(O[1] - y, x - O[0]), rad(35), rad(140)); if (Math.atan2(O[1] - y, x - O[0]) < -1.5) t = rad(140); th.to(t); return p(t); }, snap() { if (near(deg(th.goal), 90, 3)) { th.to(Math.PI / 2); return p(Math.PI / 2); } return null; }, drop() { if (th.goal === Math.PI / 2) s.done(300); else s.note(th.goal > Math.PI / 2 ? 'Yellow is too big now.' : 'Yellow is still too small.'); } });
      s.frame(() => { const P = p(th.v), c2 = dist(P, A) ** 2; q1.set({ d: sq(P, O, -1) }); q2.set({ d: sq(O, A, -1) }); q3.set({ d: sq(P, A, 1) }); tr.set({ d: poly([O, A, P]) }); b3.set({ width: c2 * k0 }); }); s.solve = () => k.glide(...p(Math.PI / 2));
    } },
    { say: 'A 2 by 3 by 6 box. Longest stick inside?', after: 'Use it twice: 4 + 9 + 36 = 49, so 7. It keeps working in 4, 5 or 100 dimensions.', play(s) {
      const f = ([x, y, z]) => [-24 + x * 7.2 + y * 5.6, 26 - z * 7.4 - y * 4 + x * 1.4], L = (a, b, c = 'ink', w = .8, d) => s.path(`M${f(a).join(' ')}L${f(b).join(' ')}`, { stroke: c, w, dash: d }), X = 3, Y = 3.2, Z = 6; for (const [a, b, d] of [[[0, 0, 0], [X, 0, 0]], [[X, 0, 0], [X, Y, 0]], [[0, 0, 0], [0, 0, Z]], [[X, 0, 0], [X, 0, Z]], [[X, Y, 0], [X, Y, Z]], [[0, 0, Z], [X, 0, Z]], [[X, 0, Z], [X, Y, Z]], [[0, 0, Z], [0, Y, Z]], [[0, Y, Z], [X, Y, Z]], [[0, 0, 0], [0, Y, 0], 1], [[0, Y, 0], [X, Y, 0], 1], [[0, Y, 0], [0, Y, Z], 1]]) L(a, b, 'ink', .8, d ? '1.4 1.6' : undefined); s.text(-14, 36, '3', 7); s.text(8, 32, '2', 7); s.text(28, -2, '6', 7);
      const A = f([0, 0, 0]), B = f([X, Y, Z]), st = s.line(...A, ...A, 'red', 2.4), fl = s.line(...A, ...A, 'blue', 1.6), v = s.val(0, { k: 60, d: 14 }), F = f([X, Y, 0]); s.frame(() => { st.set({ x2: mix(A[0], B[0], v.v), y2: mix(A[1], B[1], v.v) }); fl.set({ x2: mix(A[0], F[0], Math.min(1, v.v)), y2: mix(A[1], F[1], Math.min(1, v.v)) }); }); const o = [6, 7, 11];
      s.pick(o, { right: 1, async show(i) { await Promise.race([v.to(o[i] === 11 ? 1.35 : o[i] / 7), s.wait(1200)]); if (i !== 1) s.note(i ? 'It pokes out of the box.' : 'It could be longer.'); await s.wait(250); } });
    } },
  ],
};

const circle = {
  id: 'circle', name: 'Round', color: 'red', know: 'π is how many times a circle’s width fits around it.',
  steps: [
    { say: 'Roll the wheel once. How many widths?', after: 'Three and a bit, for every circle there is. That number is π, about 3.14159.', play(s) {
      const D = Math.min(23, (s.W - 10) / 4.35), R = D / 2, x0 = -Math.PI * D / 2, y = 16, g = s.g(), roll = s.val(0, { k: 140, d: 20 }); s.line(-s.W / 2, y, s.W / 2, y, 'mist', .8, {}, s.under); s.disc(0, 0, R, 'yellow', { stroke: 'ink', w: 1 }, g); s.line(0, 0, 0, R, 'ink', 1, {}, g); s.disc(0, R, 1.4, 'red', {}, g); const tr = s.line(x0, y, x0, y, 'red', 1.8), marks = range(3, i => { const m = s.g(); s.rect(x0 + i * D, y + 5, D - .6, 5, 'blue', {}, m); s.text(x0 + (i + .5) * D, y + 18, i + 1, 7, {}, m); return m; }), rest = s.rect(x0 + 3 * D, y + 5, .1416 * D, 5, 'red'), rt = s.text(x0 + 3.07 * D, y + 18, '.14', 5.4); let ok = false;
      s.frame(() => { const q = roll.v, x = x0 + q * Math.PI * D; g.set({ transform: `translate(${x} ${y - R}) rotate(${q * 360})` }); tr.set({ x2: x }); marks.forEach((m, i) => m.set({ show: q * Math.PI >= i + .98 })); rest.set({ show: q > .995 }); rt.set({ show: q > .995 }); });
      const sl = s.slider({ min: 0, max: 1, label: 'Roll', move(v) { roll.to(v); if (v > .985 && !ok) { ok = true; roll.to(1); s.done(700); } } }); s.solve = () => sl.glide(1);
    } },
    { say: 'Cut more slices, then open it out.', after: 'It becomes a box: *r* tall and half the edge wide, π*r*. So the area is π*r*^2.', play(s) {
      const R = Math.min(23, s.W * .23), n = s.val(6, { k: 400, d: 40 }), o = s.val(0, { k: 90, d: 17 }), g = s.g(); let N = 6, parts = []; const make = m => { g.textContent = ''; N = m; parts = range(m, i => s.path(wedge(0, 0, R, -Math.PI / 2 - Math.PI / m, -Math.PI / 2 + Math.PI / m), { fill: i % 2 ? 'red' : 'yellow' }, g)); lay(); }, lay = () => { const w = 2 * R * Math.sin(Math.PI / N), q = o.v; parts.forEach((p, i) => { const a = i / N * TAU, up = i % 2, tx = (i - (N - 1) / 2) * w / 2, ty = up ? R / 2 : -R / 2, r = up ? 180 : 0; const a2 = ((deg(a) + 180) % 360) - 180; p.setAttribute('transform', `translate(${(tx * q).toFixed(2)} ${(ty * q - 4).toFixed(2)}) rotate(${(mix(a2, r > 90 && a2 < 0 ? -180 : r, q)).toFixed(2)})`); }); }; void n;
      make(6); s.frame(lay); const t = s.text(0, 40, '6 slices', 8, { words: true }), rl = s.text(0, 0, 'r', 7, { opacity: 0 }), wl = s.text(0, 0, 'πr', 7, { opacity: 0 }); let open = false;
      const b = s.button('Open it out', () => { open = !open; b.textContent = open ? 'Close it' : 'Open it out'; o.to(open ? 1 : 0); check(); }), check = () => { if (open && N >= 24 && !s.ok) { s.ok = true; const w = N * R * Math.sin(Math.PI / N); s.wait(900).then(() => { rl.set({ x: -w / 2 - 5, y: -2, opacity: 1 }); wl.set({ x: 0, y: -R / 2 - 8, opacity: 1 }); s.done(200); }); } else if (open) s.note('Bumpy. Try more slices.'); };
      const sl = s.slider({ min: 6, max: 60, step: 6, label: 'Slices', move(v) { make(v); t.set({ text: `${v} slices` }); }, drop: check }); s.solve = async () => { await sl.glide(48); if (!open) await b.press(); };
    } },
    { say: 'Same price. One 12-inch pizza, or two 8-inch?', after: 'The one. 6 × 6 = 36 beats 4 × 4 twice, 32. Width gets squared.', play(s) {
      const pz = (x, y, r, to) => { const g = s.g(to); g.set({ transform: `translate(${x} ${y})` }); s.disc(0, 0, r, 'yellow', { stroke: 'red', w: r * .13 }, g); [[-.4, -.3], [.35, -.4], [0, .1], [-.35, .42], [.45, .3]].forEach(([a, b]) => s.disc(a * r, b * r, r * .13, 'red', {}, g)); return g; }, k = Math.min(3.5, s.W / 32); pz(-7.6 * k, -10, 6 * k); pz(6.2 * k, -10 - 4.4 * k, 4 * k); pz(6.2 * k, -10 + 4.4 * k, 4 * k); const g = s.g();
      s.pick(['The one', 'The two', 'Same'], { right: 0, async show(i) { g.textContent = ''; const a = s.rect(-36, 24, 0, 7, 'red', {}, g), b = s.rect(-36, 34, 0, 7, 'blue', {}, g); await s.tween(700, t => { a.set({ width: 72 * t }); b.set({ width: 64 * t }); }); s.text(-41, 30, '1', 6, {}, g); s.text(-41, 40, '2', 6, {}, g); if (i) s.note('Compare the bars: pizza you actually eat.'); await s.wait(350); } });
    } },
    { say: 'A belt hugs the Earth. Add 1 metre. The gap?', after: '16 cm, enough for a cat. Around a football you get the same 16 cm. The size cancels out.', more: 'The length is 2π × radius. Adding 1 metre of length adds 1 ÷ 2π metres to the radius, about 0.16 m, and the original radius never enters into it.', play(s) {
      s.disc(0, -4, 30, 'blue'); s.path('M-20 -20Q-8 -30 4 -22T-4 -6T-18 -8ZM6 6Q18 -4 22 8T10 20ZM-14 10Q-6 6 -4 14T-12 16Z', { fill: 'paper', opacity: .9 }); const r = s.val(30.9, { k: 60, d: 10 }), b = s.disc(0, -4, 30.9, 'none', { stroke: 'yellow', w: 1.4 }); s.frame(() => b.set({ r: r.v })); const cat = s.g(); s.path('M0 0c0-3 2-4 5-4s5 1 5 4zM9 -3l1.5-3 1 1.6 1.6-1.6.6 3.4c0 1.6-3 1.9-4.7 0M0 -.4Q-4 -1 -3.4 -4.6', { fill: 'ink', stroke: 'ink', w: .5 }, cat); cat.set({ opacity: 0, transform: 'translate(-5 -34)' });
      s.pick(['A hair', '16 cm', '1 metre'], { right: 1, async show(i) { await Promise.race([r.to([30.9, 38, 46][i]), s.wait(900)]); if (i === 1) await s.tween(300, t => cat.set({ opacity: t })); else { s.note(i ? 'Less. The metre is shared all the way round.' : 'More than that. Really.'); await s.wait(400); r.to(30.9); } } });
    } },
  ],
};

const waves = {
  id: 'waves', name: 'Waves', color: 'blue', know: 'Every wave, from sound to tides, is something going round, seen from the side.',
  steps: [
    { say: 'Take the point once around.', after: 'Its height draws a wave. That height is called the sine of the angle.', play(s) {
      const R = Math.min(20, s.W * .19), O = [-s.W / 2 + R + 5, -4], x0 = O[0] + R + 6, w = s.W / 2 - 4 - x0; s.disc(...O, R, 'none', { stroke: 'ink', w: .9 }); s.line(x0, O[1], x0 + w, O[1], 'mist', .6, {}, s.under); let t = 0, max = 0, wv = 0; const v = s.val(0, { k: 700, d: 46 }), arm = s.line(...O, ...O, 'ink', .8), tr = s.path('', { stroke: 'blue', w: 1.6 }), link = s.line(0, 0, 0, 0, 'red', .7, { dash: '1.4 1.4' }), h = s.line(0, 0, 0, 0, 'red', 1.6), dot = s.disc(0, 0, 1.8, 'blue');
      const p = q => [O[0] + R * Math.cos(q), O[1] - R * Math.sin(q)], k = s.hold({ x: p(0)[0], y: p(0)[1], label: 'Point on the circle', step: [-4, -4], fix(x, y) { const q = Math.atan2(O[1] - y, x - O[0]); let d = q - (t % TAU); d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; t = clamp(t + d, 0, TAU); v.to(t); max = Math.max(max, t); return p(t); }, drop() { if (max > TAU - .35) { t = TAU; v.to(TAU); s.done(350); } else s.note('Go all the way round.'); } }); void wv;
      s.frame(() => { const q = v.v, e = p(q), X = a => x0 + a / TAU * w; arm.set({ x2: e[0], y2: e[1] }); h.set({ x1: e[0], x2: e[0], y1: O[1], y2: e[1] }); let d = ''; for (let i = 0; i <= 60; i++) { const a = q * i / 60; d += `${i ? 'L' : 'M'}${X(a).toFixed(2)} ${(O[1] - R * Math.sin(a)).toFixed(2)}`; } tr.set({ d }); link.set({ x1: e[0], y1: e[1], x2: X(q), y2: e[1] }); dot.set({ cx: X(q), cy: e[1] }); });
      s.solve = () => k.glide(...range(17, i => p((i + 1) / 17 * (TAU - .1))).flat());
    } },
    { say: 'Stop when the height is exactly half.', after: 'At 30°. Not 45°. The point climbs fast at first, then slows down near the top.', play(s) {
      const R = 34, O = [-4, 16], a = s.val(rad(8), { k: 500, d: 38 }), f = s.path('', { fill: 'yellow' }, s.under); s.path(`M${O[0] + R} ${O[1]}A${R} ${R} 0 0 0 ${O[0]} ${O[1] - R}`, { stroke: 'ink', w: 1 }); s.line(O[0], O[1], O[0] + R, O[1], 'ink', .8); s.line(O[0], O[1], O[0], O[1] - R, 'ink', .8); s.line(O[0] - 3, O[1] - R / 2, O[0] + R + 4, O[1] - R / 2, 'red', .6, { dash: '1.5 1.5' }); s.text(O[0] - 8, O[1] - R / 2 + 3, '½', 8); s.text(O[0] - 7, O[1] - R + 3, '1', 8); const arm = s.line(...O, ...O, 'ink', 1.2), h = s.line(0, 0, 0, 0, 'red', 2), t = s.text(0, 38, '', 10), p = q => [O[0] + R * Math.cos(q), O[1] - R * Math.sin(q)];
      const k = s.hold({ x: p(a.v)[0], y: p(a.v)[1], label: 'Point', step: [0, 1], fix(x, y) { const q = clamp(Math.atan2(O[1] - y, x - O[0]), .02, Math.PI / 2); a.to(q); return p(q); }, snap() { if (near(deg(a.goal), 30, 2.2)) { a.to(rad(30)); return p(rad(30)); } return null; }, drop() { if (near(deg(a.goal), 30, .1)) s.done(250); else s.note(deg(a.goal) > 30 ? 'Too high.' : 'Higher.'); } }); s.frame(() => { const e = p(a.v); arm.set({ x2: e[0], y2: e[1] }); h.set({ x1: e[0], x2: e[0], y1: O[1], y2: e[1] }); f.set({ d: wedge(...O, 14, 0, a.v) }); t.set({ text: `${num(deg(a.v))}°` }); }); s.solve = () => k.glide(...p(rad(30)));
    } },
    { say: 'The stick just hides the tree. How tall is it?', after: 'Same angle, so same shape. 10 times as far means 10 times as tall: 6 m.', play(s) {
      const E = [-42, 22], x1 = -28, x2 = 38, g = 80; void g; s.line(-s.W / 2, 22, s.W / 2, 22, 'ink', .8); s.disc(...E, 2.2, 'ink'); const hT = (x1 - E[0]) * .5, HT = (x2 - E[0]) * .5; s.rect(x1 - 1.5, 22 - hT, 3, hT, 'red'); const T = s.g(), v = s.val(0, { k: 80, d: 15 }), trunk = s.rect(x2 - 1.4, 0, 2.8, 0, 'ink', {}, T), crown = s.path('', { fill: 'blue' }, T), ray = s.line(...E, x2, 22 - HT, 'yellow', 1); void ray; s.frame(() => { const h = v.v; trunk.set({ y: 22 - h * .5, height: h * .5 }); crown.set({ d: `M${x2} ${22 - h}L${x2 + h * .3} ${22 - h * .3}H${x2 - h * .3}Z` }); }); v.set(HT); s.text(x1, 30, '60 cm', 4.6, { words: true }); s.text((E[0] + x1) / 2 + 2, 40, '1 m', 5.4, { words: true }); s.line(E[0], 34, x1, 34, 'red', .8); s.line(E[0], 44, x2, 44, 'blue', .8); s.text(0, 49.5, '10 m', 5.4, { words: true });
      const o = [3, 6, 10]; s.pick(o.map(x => `${x} m`), { right: 1, async show(i) { await Promise.race([v.to(HT * o[i] / 6), s.wait(900)]); if (i !== 1) { s.note(i ? 'It would show above the stick.' : 'The stick would hide far more than that.'); await s.wait(300); } } });
    } },
    { say: 'Match the dotted wave.', after: 'Height is loudness. Speed is pitch. You just tuned a pure note.', play(s) {
      const G = s.graph({ x: [0, 4 * Math.PI], y: [-3.4, 3.4], box: [-s.W / 2 + 4, -34, s.W - 8, 64], to: s.under }), A = 2.5, F = 2; G.plot(x => A * Math.sin(F * x), { stroke: 'ink', w: 1.4, dash: '.1 2.6' }); const a = s.val(1, { k: 400, d: 36 }), f = s.val(1, { k: 400, d: 36 }), L = G.plot(null, { stroke: 'blue', w: 1.6 }); s.frame(() => L.re(x => a.v * Math.sin(f.v * x)));
      const ck = () => { if (near(a.goal, A, .01) && near(f.goal, F, .01) && !s.ok) { s.ok = true; s.done(400); } }, s1 = s.slider({ min: .5, max: 3, step: .25, value: 1, label: 'Height', move: v => a.to(v), drop: ck }), s2 = s.slider({ min: .5, max: 3, step: .25, value: 1, label: 'Speed', move: v => f.to(v), drop: ck }); s1.el.insertAdjacentHTML('afterbegin', '<span>Height</span>'); s2.el.insertAdjacentHTML('afterbegin', '<span>Speed</span>'); s.solve = async () => { await s1.glide(A); await s2.glide(F); };
    } },
    { say: 'Slide the second wave onto the first.', after: 'A quarter turn apart, and otherwise the same wave. Sine is the height, cosine is the sideways.', play(s) {
      const u = (s.W - 8) / (3 * Math.PI), X = x => -s.W / 2 + 4 + x * u, A = 17, y0 = -4, cv = (f, a, b) => range(121, i => { const x = a + (b - a) * i / 120; return `${i ? 'L' : 'M'}${X(x).toFixed(2)} ${(y0 - A * f(x)).toFixed(2)}`; }).join(''); s.line(-s.W / 2, y0, s.W / 2, y0, 'mist', .7, {}, s.under); s.path(cv(Math.sin, -1, 11), { stroke: 'blue', w: 2.6 }); const g = s.g(); s.path(cv(Math.cos, -6, 14), { stroke: 'red', w: 1.5 }, g); s.text(X(Math.PI / 2), y0 - A - 5, 'sin', 7, { fill: 'blue' }); const cl = s.text(X(0) + 3, y0 + A + 12, 'cos', 7, { fill: 'red' }, g); void cl; const q = Math.PI / 2 * u;
      const k = s.hold({ x: X(0), y: y0 - A, label: 'Second wave', step: [q / 8, 0], fix: x => [clamp(x, X(0) - q, X(0) + 3 * q), y0 - A], snap: x => near(x, X(0) + q, 4) ? [X(0) + q, y0 - A] : null, drop(x) { if (near(x, X(0) + q, .01)) s.done(300); } }); s.frame(() => g.set({ transform: `translate(${k.vx.v - X(0)} 0)` })); s.solve = () => k.glide(X(0) + q, y0 - A);
    } },
  ],
};

export default { name: 'Shape', lessons: [angles, area, pyth, circle, waves] };
void numberLine; void C;
