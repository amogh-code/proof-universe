import { range, clamp, mix, num, tiles, numberLine, arrow, frac, fracSvg, near, C, poly } from './kit.js';

// ten-frame: two rows of five
const frame = (s, x, y, u) => range(10, i => { const cx = x + (i % 5) * u, cy = y + Math.floor(i / 5) * u; s.rect(cx - u / 2, cy - u / 2, u, u, 'none', { stroke: 'ink', w: .6 }, s.under); return [cx, cy]; });

const ten = {
  id: 'ten', name: 'Ten', color: 'red', know: 'You can compare any two crowds without counting either.',
  steps: [
    { say: 'More red, or more blue?', after: 'Pair them off. No counting needed.', play(s) {
      const spots = [[-31, -29], [-9, -34], [15, -27], [35, -33], [-23, -9], [3, -11], [27, -7], [-37, 9], [-13, 13], [11, 10], [36, 14], [-28, 31], [-3, 33], [21, 32], [39, 35]];
      const red = [0, 3, 4, 6, 8, 10, 12, 13], ds = spots.map(([x, y], i) => ({ d: s.disc(x, y, 5, red.includes(i) ? 'red' : 'blue'), vx: s.val(x), vy: s.val(y), red: red.includes(i) }));
      s.frame(() => ds.forEach(o => o.d.set({ cx: o.vx.v, cy: o.vy.v })));
      const R = ds.filter(o => o.red), B = ds.filter(o => !o.red);
      s.pick([{ name: 'Red', svg: `<circle cx="24" cy="24" r="15" fill="${C.red}"/>` }, { name: 'Blue', svg: `<circle cx="24" cy="24" r="15" fill="${C.blue}"/>` }], { right: 0, async show() {
        for (let i = 0; i < 8; i++) { const x = -42 + i * 12; R[i].vx.to(x); R[i].vy.to(-8); if (B[i]) { B[i].vx.to(x); B[i].vy.to(8); } s.tock(i); await s.wait(70); }
        await s.wait(420); s.line(42, -1, 42, 13, 'ink', .8, { dash: '1.5 2' }); s.disc(42, 8, 5, 'none', { stroke: 'ink', w: .8, dash: '1.8 1.8' }); await s.wait(250); } });
    } },
    { say: 'Fill the box.', after: '8 + 5 is the same as 10 + 3. That one you can see.', play(s) {
      const u = 14, at = frame(s, -28, -22, u), full = new Set(range(8)); range(8, i => s.disc(...at[i], 5.2, 'red'));
      const total = s.text(0, 14, '8 + 5', 9); let n = 0;
      const loose = range(5, i => { const home = [-28 + i * 14, 34], g = s.g(); s.disc(0, 0, 5.2, 'blue', {}, g); s.disc(0, 0, 8, 'transparent', {}, g);
        return s.hold({ el: g, x: home[0], y: home[1], label: 'Blue dot', step: [7, 7], snap: (x, y, h) => { for (const k of [8, 9]) if (!full.has(k) && Math.hypot(at[k][0] - x, at[k][1] - y) < 11) { full.add(k); h.in = true; return at[k]; } return home; },
          drop(x, y, h) { if (!h.in || h.gone) return; h.gone = true; h.lock(); if (++n === 2) { loose.forEach(o => { if (!o.in) o.lock(); }); total.set({ text: '10 + 3' }); s.done(500); } } }); });
      s.solve = async () => { for (const k of [8, 9]) { const h = loose.find(o => !o.in); if (h && !full.has(k)) await h.glide(...at[k]); } };
    } },
    { say: '7 + 6?', after: 'Six splits into 3 and 3. One 3 finishes the ten.', play(s) {
      const u = 9.4, A = frame(s, -s.W / 2 + (s.W - 2 * 5 * u - 6) / 2 + u / 2, -10, u), B = frame(s, 3 + u / 2, -10, u), all = [...A, ...B];
      const ds = range(13, i => ({ d: s.disc(0, 0, 3.5, i < 7 ? 'red' : 'blue'), x: s.val(i < 7 ? A[i][0] : -24 + (i - 7) * 9.6), y: s.val(i < 7 ? A[i][1] : 26) }));
      const rings = range(20, i => s.disc(...all[i], 4.4, 'none', { stroke: 'yellow', w: 1.5, opacity: 0 }));
      s.frame(() => ds.forEach(o => o.d.set({ cx: o.x.v, cy: o.y.v })));
      s.pad({ right: 13, max: 2, async show(n) { for (let i = 7; i < 13; i++) { ds[i].x.to(all[i][0]); ds[i].y.to(all[i][1]); s.tock(i - 7); await s.wait(80); } rings.forEach((r, i) => r.set({ opacity: i < n ? 1 : 0 })); await s.wait(500); if (n !== 13) s.note(n > 13 ? 'Your rings go past the dots.' : 'Some dots have no ring.'); } });
    } },
    { say: 'Slide to a million.', after: 'Every step is ten of the last one. Six steps and you have a million.', play(s) {
      const g = s.g(), big = s.text(0, s.H / 2 - 6, '1', 11, {}, s.over), v = s.val(0, { k: 120, d: 20 }); let done = false;
      // each level: ten copies side by side, right then down, over and over
      const boxes = range(7, k => { const w = 10 ** Math.ceil(k / 2), h = 10 ** Math.floor(k / 2), e = s.g(g); const r = s.rect(0, 0, w, h, k % 3 === 0 ? 'red' : k % 3 === 1 ? 'blue' : 'yellow', {}, e), n = s.path('', { stroke: 'paper', cap: 'butt' }, e); let d = ''; for (let i = 1; i < 10; i++) d += k % 2 ? `M${i * w / 10} 0V${h}` : `M0 ${i * h / 10}H${w}`; if (k) n.set({ d, w: Math.max(w, h) * .006 }); return { e, w, h }; }).reverse();
      s.frame(() => { const t = v.v, a = Math.floor(t), f = t - a, dim = k => Math.max(10 ** Math.ceil(k / 2), 10 ** Math.floor(k / 2) * 1), size = 10 ** mix(Math.log10(dim(clamp(a, 0, 6))), Math.log10(dim(clamp(a + 1, 0, 6))), f), z = Math.min(s.W * .8, s.H * .7) / (size * mix(3, 1, clamp(t, 0, 1)));
        const cw = 10 ** mix(Math.ceil(a / 2), Math.ceil(Math.min(6, a + 1) / 2), f), ch = 10 ** mix(Math.floor(a / 2), Math.floor(Math.min(6, a + 1) / 2), f);
        g.set({ transform: `scale(${z.toFixed(6)}) translate(${-cw / 2} ${-ch / 2 - .06 * size})` });
        boxes.forEach((b, i) => { const k = 6 - i; b.e.set({ opacity: clamp(t - k + 1, 0, 1), show: t > k - 1 }); }); });
      const sl = s.slider({ min: 0, max: 6, step: 1, label: 'Powers of ten', move(k) { v.to(k); big.set({ text: num(10 ** k) }); if (k === 6 && !done) { done = true; s.done(900); } } });
      s.solve = () => sl.glide(6);
    } },
    { say: 'Swap ten ones for a stick.', after: '47 + 38 = 85. That little “carry the 1” was a stick of ten.', play(s) {
      const u = 4.1, sx = -s.W / 2 + 9, sticks = s.g(), Y = -24, X = i => -40 + i * 7;
      const stick = (i, c, y = Y) => { const g = s.g(sticks); s.rect(0, 0, u, u * 10, c, {}, g); s.path(range(9, j => `M0 ${(j + 1) * u}H${u}`).join(''), { stroke: 'paper', w: .4 }, g); g.set({ transform: `translate(${X(i)} ${y})` }); return g; };
      range(4, i => stick(i, 'red')); range(3, i => stick(i + 4, 'blue'));
      const ones = range(15, i => { const c = i < 7 ? 'red' : 'blue', o = { x: s.val(18 + (i % 3) * 7 + (i > 6 ? 0 : 0)), y: s.val(Y + Math.floor(i / 3) * 7.5) }; o.r = s.rect(0, 0, u, u, c); return o; }); s.frame(() => ones.forEach(o => o.r.set({ x: o.x.v, y: o.y.v })));
      const t = s.text(0, 36, '70 + 15', 10); void sx;
      const gate = s.rect(X(7) - 1.4, Y - 1.4, u + 2.8, u * 10 + 2.8, 'none', { stroke: 'ink', w: .6, dash: '1.6 1.6' });
      const b = s.button('Swap ten', async () => { b.disabled = true; for (let i = 0; i < 10; i++) { ones[i].x.to(X(7)); ones[i].y.to(Y + i * u); s.tock(i); await s.wait(60); } await s.wait(500); ones.slice(0, 10).forEach(o => o.r.set({ show: false })); stick(7, 'yellow'); gate.set({ show: false }); s.thud(); t.set({ text: '80 + 5' }); s.done(400); });
      s.solve = () => b.press();
    } },
  ],
};

const times = {
  id: 'times', name: 'Times', color: 'blue', know: 'Every times table is a rectangle waiting to be cut up.', prove: 'mul_comm',
  steps: [
    { say: 'Pull the corner until there are 12 tiles.', after: 'Rows of tiles. That is all “times” ever means.', play(s) {
      const u = 9.6, x = -s.W / 2 + (s.W - 8 * u) / 2, y = -40, g = tiles(s, { x, y, u, fill: 'blue' }), t = s.text(0, 44, '', 10); let w = 2, h = 2;
      s.path(range(9, i => `M${x + i * u} ${y}V${y + 7 * u}`).join('') + range(8, j => `M${x} ${y + j * u}H${x + 8 * u}`).join(''), { stroke: 'mist', w: .4 }, s.under);
      const show = () => { g.size(w, h); t.set({ text: `${h} × ${w} = ${w * h}` }); }; show();
      const k = s.hold({ x: x + w * u, y: y + h * u, step: [u, u], label: 'Corner', fix: (a, b) => [clamp(a, x + u, x + 8 * u), clamp(b, y + u, y + 7 * u)], move(a, b) { const W = Math.round((a - x) / u), H = Math.round((b - y) / u); if (W !== w || H !== h) { w = W; h = H; s.tock(w * h / 4); show(); } }, snap: () => [x + w * u, y + h * u], drop() { if (w * h === 12) s.done(); } });
      s.solve = () => k.glide(x + 4 * u, y + 3 * u);
    } },
    { say: 'Turn it on its side.', after: '3 × 5 and 5 × 3. Same tiles, so the same number.', play(s) {
      const u = 11, g = s.g(), t = tiles(s, { x: -2.5 * u, y: -1.5 * u, u, fill: 'blue', to: g }).size(5, 3), a = s.val(0, { k: 240, d: 20 }), R = Math.hypot(2.5 * u, 1.5 * u), a0 = Math.atan2(1.5, 2.5), lab = s.text(0, 45, '3 × 5', 10); void t;
      s.path(`M${R * Math.cos(a0)} ${-R * Math.sin(a0)}A${R} ${R} 0 0 0 ${R * Math.cos(a0 + Math.PI / 2)} ${-R * Math.sin(a0 + Math.PI / 2)}`, { stroke: 'mist', w: 1 }, s.under);
      s.frame(() => g.set({ transform: `rotate(${-a.v * 180 / Math.PI})` }));
      const pos = q => [R * Math.cos(a0 + q), -R * Math.sin(a0 + q)];
      const k = s.hold({ x: pos(0)[0], y: pos(0)[1], label: 'Corner to turn', step: [-6, 6], fix(x, y) { let q = Math.atan2(-y, x) - a0; if (q < -1.5) q += 2 * Math.PI; q = clamp(q, 0, Math.PI / 2); a.to(q); return pos(q); }, move() { lab.set({ text: a.goal > .8 ? '5 × 3' : '3 × 5' }); }, snap: () => { const q = a.goal > .75 ? Math.PI / 2 : 0; a.to(q); return pos(q); }, drop() { if (a.goal > 1) s.done(); } });
      s.solve = () => k.glide(...pos(.8), ...pos(Math.PI / 2));
    } },
    { say: 'Cut where it gets easy.', after: '7 × 10 is 70, and 7 × 2 is 14. So 7 × 12 is 84.', play(s) {
      const u = 7, x = -42, y = -28, L = tiles(s, { x, y, u, fill: 'blue' }), G = s.g(), R = tiles(s, { x, y, u, fill: 'yellow', to: G }); let c = 5; const gap = s.val(0);
      const a = s.text(0, 34, '', 8, { fill: 'blue' }), b = s.text(0, 34, '', 8), knife = s.line(0, y - 5, 0, y + 7 * u + 5, 'ink', 1);
      const show = () => { L.size(c, 7); R.size(12 - c, 7); a.set({ x: x + c * u / 2 - 1, text: c > 1 ? `7 × ${c}` : '' }); b.set({ x: x + (12 + c) * u / 2 + 1, text: c < 11 ? `7 × ${12 - c}` : '' }); };
      const k = s.hold({ x: x + c * u, y: y + 7 * u + 7.5 + 6, step: [u, 0], label: 'Knife', fix: px => [clamp(px, x + u, x + 11 * u), y + 7 * u + 13.5], move(px) { const n = Math.round((px - x) / u); if (n !== c) { c = n; s.tock(c); show(); } }, snap: () => [x + c * u, y + 7 * u + 13.5], drop() { gap.to(c === 10 ? 1 : 0); if (c === 10) { a.set({ text: '70' }); b.set({ text: '14' }); s.done(600); } else s.note('A times table you know by heart?'); } });
      a.set({ y: y - 6 }); b.set({ y: y - 6 }); show();
      s.frame(() => { G.set({ transform: `translate(${c * u + gap.v * 1.6} 0)` }); knife.set({ x1: k.vx.v, x2: k.vx.v }); });
      s.solve = () => k.glide(x + 10 * u, k.y);
    } },
    { say: '6 × 13?', after: '60 and 18 make 78.', play(s) {
      const u = 6.4, x = -6.5 * u, y = -26, g = tiles(s, { x, y, u, fill: 'mist', to: s.under }).size(13, 6), f = s.path('', { fill: 'blue' }), net = tiles(s, { x, y, u, fill: 'none' }).size(13, 6); void g; void net;
      s.line(x + 10 * u, y - 3, x + 10 * u, y + 6 * u + 3, 'ink', .8, { dash: '1.6 1.6' }); s.text(x + 5 * u, y - 5, '10', 6); s.text(x + 11.5 * u, y - 5, '3', 6); s.text(x - 5, y + 3 * u + 2, '6', 6); const cnt = s.text(0, 26, '', 9);
      const cell = i => i < 60 ? [i % 10, Math.floor(i / 10)] : [10 + (i - 60) % 3, Math.floor((i - 60) / 3)];
      s.pad({ right: 78, max: 3, async show(n) { await s.tween(700, t => { const m = Math.round(Math.min(n, 78) * t); let d = ''; for (let i = 0; i < m; i++) { const [a, b] = cell(i); d += `M${x + a * u} ${y + b * u}h${u}v${u}h${-u}z`; } f.set({ d }); cnt.set({ text: num(m) }); }); if (n < 78) s.note(`${n} leaves some tiles empty.`); if (n > 78) s.note(`${n} is more tiles than there are.`); } });
    } },
    { say: 'Make a square with 36 tiles.', after: 'Side 6. That is what √36 asks: which square has this many tiles?', play(s) {
      const u = 8.8, x = -4 * u, y = -42, g = tiles(s, { x, y, u, fill: 'red' }), t = s.text(0, 44, '', 10); let n = 2; const show = () => { g.size(n, n); t.set({ text: `${n}^2 = ${n * n}` }); }; show();
      const k = s.hold({ x: x + n * u, y: y + n * u, step: [u, 0], label: 'Corner', fix: (a, b) => { const q = clamp((a - x + b - y) / 2, u, 8 * u); return [x + q, y + q]; }, move(a) { const m = Math.round((a - x) / u); if (m !== n) { n = m; s.tock(n * 2); show(); } }, snap: () => [x + n * u, y + n * u], drop() { if (n === 6) s.done(); } });
      s.solve = () => k.glide(x + 6 * u, y + 6 * u);
    } },
    { say: 'Now a square with an area of 50.', after: 'About 7.07. The digits of √50 never end and never settle into a pattern.', more: 'Numbers like √50 can’t be written as one whole number over another. They are called irrational, and there are far more of them than of the tidy kind.', play(s) {
      const u = 9.4, x = -4 * u, y = -43, r = s.rect(x, y, 0, 0, 'red'), t = s.text(0, 44, '', 9); s.path(range(9, i => `M${x + i * u} ${y}V${y + 8 * u}M${x} ${y + i * u}H${x + 8 * u}`).join(''), { stroke: 'mist', w: .4 }, s.under); let q = 6;
      const net = s.path(range(7, i => `M${x + (i + 1) * u} ${y}V${y + 8 * u}M${x} ${y + (i + 1) * u}H${x + 8 * u}`).join(''), { stroke: 'paper', w: .35, opacity: .7 }); void net;
      const show = () => t.set({ text: `${num(q, 2)} × ${num(q, 2)} = ${num(q * q, 1)}` }); show();
      const k = s.hold({ x: x + q * u, y: y + q * u, step: [u * .05, 0], label: 'Corner', fix: (a, b) => { const v = clamp((a - x + b - y) / 2, u, 8 * u); return [x + v, y + v]; }, move(a) { q = (a - x) / u; show(); }, snap: () => near(q * q, 50, 1.6) ? [x + Math.sqrt(50) * u, y + Math.sqrt(50) * u] : null, drop() { if (near(q * q, 50, .1)) s.done(); else s.note(q * q > 50 ? 'A little smaller.' : 'A little bigger.'); } });
      s.frame(() => r.set({ width: k.vx.v - x, height: k.vx.v - x })); s.solve = () => k.glide(x + Math.sqrt(50) * u, y + Math.sqrt(50) * u);
    } },
  ],
};

// a bar cut in n, filled to v
const bar = (s, y, h, fill, w = 84) => { const g = s.g(), x = -w / 2; s.rect(x, y, w, h, 'paper', {}, g); const f = s.rect(x, y, 0, h, fill, {}, g), cuts = s.path('', { stroke: 'ink', w: .5, cap: 'butt' }, g); s.rect(x, y, w, h, 'none', { stroke: 'ink', w: .8 }, g); g.cut = n => { cuts.set({ d: range(Math.max(0, n - 1), i => `M${x + (i + 1) * w / n} ${y}v${h}`).join('') }); return g; }; g.fill = (v, from = 0) => { f.set({ x: x + from * w, width: v * w }); return g; }; g.X = v => x + v * w; g.v = p => (p - x) / w; return g; };

const pieces = {
  id: 'pieces', name: 'Pieces', color: 'yellow', know: 'To add fractions, first find a piece that fits them all.',
  steps: [
    { say: 'Fill three quarters.', after: 'Four equal pieces. Take three.', play(s) {
      const b = bar(s, -14, 28, 'yellow').cut(4), v = s.val(0, { k: 500, d: 40 }), f = frac(s, 0, 32, 0, 4, 10);
      const k = s.hold({ x: b.X(0), y: 0, step: [21, 0], label: 'Edge', fix: x => [clamp(x, b.X(0), b.X(1)), 0], move(x) { v.to(b.v(x)); f.write(Math.round(b.v(x) * 4), 4); }, snap: x => [b.X(Math.round(b.v(x) * 4) / 4), 0], drop(x) { if (near(b.v(x), .75, .01)) s.done(); } });
      s.frame(() => b.fill(k.vx.v / 84 + .5)); s.solve = () => k.glide(b.X(.75), 0);
    } },
    { say: 'Match it with the small pieces.', after: 'Four eighths is one half. Same amount, cut finer.', play(s) {
      const a = bar(s, -34, 22, 'red').cut(2).fill(.5), b = bar(s, -4, 22, 'yellow').cut(8); void a; frac(s, 0, 32, 1, 2, 9); const f = s.g(); f.set({ transform: 'translate(16 32)' }); s.text(-7.5, 3, '=', 9, {}, f); const q = frac(s, 9, 0, 0, 8, 9, 'ink', f); s.main.append(f);
      const k = s.hold({ x: b.X(0), y: 7, step: [10.5, 0], label: 'Edge', fix: x => [clamp(x, b.X(0), b.X(1)), 7], move(x) { q.write(Math.round(b.v(x) * 8), 8); }, snap: x => [b.X(Math.round(b.v(x) * 8) / 8), 7], drop(x) { if (near(b.v(x), .5, .01)) s.done(); } });
      s.frame(() => b.fill(k.vx.v / 84 + .5)); s.solve = () => k.glide(b.X(.5), 7);
    } },
    { say: 'Find a cut that fits both halves and thirds.', after: 'Sixths. One half is three of them, one third is two. Together: five sixths.', play(s) {
      bar(s, -38, 16, 'red').cut(2).fill(.5); bar(s, -16, 16, 'blue').cut(3).fill(1 / 3); const c = bar(s, 6, 16, 'yellow').cut(1), marks = s.path(`M0 -40V26M-14 -18V26`, { stroke: 'ink', w: .6, dash: '1.5 1.6' }), t = s.text(0, 38, '1', 10); let ok = false; void marks;
      const l1 = s.disc(0, 14, 2.6, 'paper', { stroke: 'ink', w: .9 }), l2 = s.disc(-14, 14, 2.6, 'paper', { stroke: 'ink', w: .9 });
      const sl = s.slider({ min: 1, max: 12, step: 1, label: 'How many pieces', move(n) { c.cut(n); t.set({ text: n }); l1.set({ fill: n % 2 ? 'paper' : 'ink' }); l2.set({ fill: n % 3 ? 'paper' : 'ink' }); }, drop(n) { if (n % 6 === 0 && !ok) { ok = true; c.fill(5 / 6); if (n === 12) s.note('Twelfths work too.'); s.done(500); } } });
      s.solve = () => sl.glide(6);
    } },
    { say: 'What is ¼ + ⅔?', after: 'Three twelfths and eight twelfths. Adding tops and bottoms gives 3/7, and that is less than ⅔ alone.', play(s) {
      const w = 84, y = -30; s.rect(-42, y, w * .25, 16, 'red'); s.rect(-42 + w * .25, y, w * 2 / 3, 16, 'blue'); s.rect(-42, y, w, 16, 'none', { stroke: 'ink', w: .8 }); frac(s, -42 + w * .125, y - 9.5, 1, 4, 6); frac(s, -42 + w * (.25 + 1 / 3), y - 9.5, 2, 3, 6);
      const b = bar(s, 2, 16, 'yellow'), v = s.val(0, { k: 120, d: 18 }), l = s.line(-42 + w * 11 / 12, y + 16, -42 + w * 11 / 12, 24, 'ink', .7, { dash: '1.5 1.6' }); void l; s.frame(() => b.fill(v.v));
      const o = [[3, 7], [11, 12], [3, 12]]; s.pick(o.map(([p, q]) => ({ name: `${p}/${q}`, svg: fracSvg(p, q) })), { right: 1, async show(i) { b.cut(o[i][1]); v.set(0); await v.to(o[i][0] / o[i][1]); if (i !== 1) s.note('That comes up short.'); await s.wait(200); } });
    } },
    { say: 'Take half of a third.', after: 'One sixth of the whole. “Of” is just times.', play(s) {
      const a = 72, x = -36, y = -44; s.rect(x, y, a, a, 'none', { stroke: 'ink', w: .8 }, s.over); s.path(`M${x + a / 3} ${y}v${a}M${x + 2 * a / 3} ${y}v${a}M${x} ${y + a / 2}h${a}`, { stroke: 'ink', w: .5 }, s.over); const V = s.rect(x, y, 0, a, 'blue', { opacity: .28 }), Hh = s.rect(x, y, a, 0, 'red', { opacity: .28 }), Z = s.rect(x, y, 0, 0, 'yellow'); const t = s.text(0, 42, '', 9);
      let u = 1, v = 1; const ready = () => { t.set({ text: `${['0', '½', '1'][Math.round(v * 2)]} of ${['0', '⅓', '⅔', '1'][Math.round(u * 3)]}` }); if (near(u, 1 / 3, .01) && near(v, .5, .01)) s.done(); };
      const kx = s.hold({ x: x + a, y: y + a + 1, step: [a / 3, 0], label: 'Width', fix: p => [clamp(p, x, x + a), y + a + 1], move: p => { u = (p - x) / a; }, snap: p => [x + Math.round((p - x) / a * 3) / 3 * a, y + a + 1], drop: ready });
      const ky = s.hold({ x: x - 1, y: y + a, step: [0, a / 2], label: 'Height', fix: (p, q) => [x - 1, clamp(q, y, y + a)], move: (p, q) => { v = (q - y) / a; }, snap: (p, q) => [x - 1, y + Math.round((q - y) / a * 2) / 2 * a], drop: ready });
      s.frame(() => { const w = kx.vx.v - x, h = ky.vy.v - y; V.set({ width: Math.max(0, w) }); Hh.set({ height: Math.max(0, h) }); Z.set({ width: Math.max(0, w), height: Math.max(0, h) }); }); t.set({ text: '1 of 1' });
      s.solve = async () => { await kx.glide(x + a / 3, kx.y); await ky.glide(ky.x, y + a / 2); };
    } },
    { say: 'How many quarters fit in 3?', after: '12. Dividing by a small piece gives a big number.', play(s) {
      const bs = range(3, i => bar(s, -40 + i * 22, 17, 'yellow').cut(4)), one = s.g(), v = s.val(0, { k: 90, d: 18 }); s.rect(-10.5, 30, 21, 13, 'yellow', { stroke: 'ink', w: .8 }, one);
      s.frame(() => bs.forEach((b, i) => b.fill(clamp(v.v / 4 - i, 0, 1))));
      s.pad({ right: 12, max: 2, async show(n) { v.set(0); await v.to(Math.min(n, 12)); s.note(n < 12 ? 'Still room for more.' : n > 12 ? 'They don’t all fit.' : '3 ÷ ¼ = 12'); } });
    } },
  ],
};

const chip = (s, x, y, plus, to) => { const g = s.g(to); s.disc(0, 0, 6, plus ? 'blue' : 'red', {}, g); s.line(-2.6, 0, 2.6, 0, 'paper', 1.2, {}, g); if (plus) s.line(0, -2.6, 0, 2.6, 'paper', 1.2, {}, g); g.set({ transform: `translate(${x} ${y})` }); return g; };
const below = {
  id: 'below', name: 'Below zero', color: 'red', know: 'Minus is not a kind of number. It is a turn.', prove: 'double_neg',
  steps: [
    { say: 'You are at 3. Go back 5.', after: '3 − 5 = −2. Zero was never the floor.', play(s) {
      const L = numberLine(s, { from: -5, to: 5, y: 6 }), a = arrow(s, 'red', 1.8), t = s.text(0, -28, '3', 13); s.disc(L.X(3), 6, 1.8, 'ink'); let v = 3;
      const k = s.hold({ x: L.X(3), y: 6, step: [L.unit, 0], label: 'You', fix: x => [clamp(x, L.X(-5), L.X(5)), 6], move(x) { const n = Math.round(L.x(x)); if (n !== v) { v = n; s.tock(n); } t.set({ text: num(n) }); }, snap: x => [L.X(Math.round(L.x(x))), 6], drop() { if (v === -2) s.done(); else s.note(`That is ${Math.abs(3 - v)} back.`); } });
      s.frame(() => a.aim(L.X(3), -6, k.vx.v, -6)); s.solve = () => k.glide(L.X(-2), 6);
    } },
    { say: 'Put the opposites together.', after: '+1 and −1 make nothing. Two minuses are left, so 3 − 5 = −2.', play(s) {
      const pos = range(3, i => ({ x: -24 + i * 24, y: -22 })), neg = range(5, i => ({ x: -36 + i * 18, y: 18 })), t = s.text(0, 44, '3 − 5', 9); let gone = 0;
      const N = neg.map(p => ({ ...p, g: chip(s, p.x, p.y, false), on: true }));
      const P = pos.map(p => { const g = chip(s, 0, 0, true); return s.hold({ el: g, x: p.x, y: p.y, label: 'Plus one', step: [6, 8], snap(x, y, h) { const n = N.find(o => o.on && Math.hypot(o.x - x, o.y - y) < 10); if (!n) return [p.x, p.y]; n.on = false; h.hit = n; return [n.x, n.y]; }, drop(x, y, h) { if (!h.hit || h.dead) return; h.dead = true; h.lock(); s.thud(); s.tween(260, q => { g.set({ opacity: 1 - q }); h.hit.g.set({ opacity: 1 - q }); }); if (++gone === 3) { t.set({ text: '−2' }); s.done(450); } } }); });
      s.solve = async () => { for (const h of P) if (!h.dead) { const n = N.find(o => o.on); await h.glide(n.x, n.y); } };
    } },
    { say: 'This is worth 1. Take the two minuses away.', after: '1 − (−2) = 3. Losing a debt leaves you richer.', play(s) {
      const t = s.text(0, 40, '1', 15); let n = 0; range(3, i => chip(s, -24 + i * 24, -24, true));
      const m = range(2, i => { const g = chip(s, -12 + i * 24, 4, false); return s.tap(g, () => { if (g.gone) return; g.gone = true; s.thud(); s.tween(300, q => g.set({ transform: `translate(${-12 + i * 24} ${4 + q * 30})`, opacity: 1 - q })); t.set({ text: ++n + 1 }); if (n === 2) s.done(500); }, 'Minus one'); });
      s.solve = async () => { for (const g of m) if (!g.gone) await g.press(); };
    } },
    { say: 'Multiply 3 by −1: turn the arrow round.', after: '× −1 is a half turn. That is its whole job.', play(s) {
      const L = numberLine(s, { from: -4, to: 4, y: 0 }), R = L.unit * 3, a = arrow(s, 'blue', 2.4); s.path(`M${R} 0A${R} ${R} 0 0 0 ${-R} 0`, { stroke: 'mist', w: .9 }, s.under); const ang = s.val(0, { k: 400, d: 30 });
      s.frame(() => a.aim(0, 0, R * Math.cos(ang.v), -R * Math.sin(ang.v)));
      const p = q => [R * Math.cos(q), -R * Math.sin(q)], k = s.hold({ x: R, y: 0, label: 'Arrow tip', step: [-6, 0], fix(x, y) { let q = Math.atan2(-y, x); if (q < 0) q = x < 0 ? Math.PI : 0; ang.to(q); return p(q); }, snap: () => { const q = ang.goal > 1.9 ? Math.PI : ang.goal < .5 ? 0 : ang.goal; ang.to(q); return p(q); }, drop() { if (ang.goal === Math.PI) s.done(); } });
      s.solve = () => k.glide(0, -R, -R, 0);
    } },
    { say: '−2 × −3?', after: 'Two half turns and you face forward again. So minus times minus is plus.', play(s) {
      const L = numberLine(s, { from: -7, to: 7, y: 0, labels: 2, size: 5 }), a = arrow(s, 'blue', 2.2), len = s.val(1), ang = s.val(0, { k: 60, d: 13 }), t = s.text(0, 38, '1', 10); s.frame(() => { const r = L.unit * len.v; a.aim(0, 0, r * Math.cos(ang.v), -r * Math.sin(ang.v)); });
      let first = true; s.pick(['−6', '−5', '6'], { right: 2, async show(i) { if (first) { len.set(1); ang.set(0); await len.to(3); await ang.to(Math.PI); t.set({ text: '−3' }); await s.wait(350); await len.to(6); t.set({ text: '2 × −3 = −6' }); await s.wait(350); await ang.to(2 * Math.PI); t.set({ text: '−2 × −3 = 6' }); first = false; } if (i < 2) s.note('Watch where it lands.'); await s.wait(250); } });
    } },
  ],
};

// n tiles poured into rows of w
const pour = (s, n, { u = 6, y0 = -34, fill = 'red' } = {}) => { const ds = range(n, () => ({ e: s.rect(0, 0, u * .86, u * .86, fill), x: s.val(0, { k: 260, d: 26 }), y: s.val(0, { k: 260, d: 26 }) })), set = (w, snap) => { const full = Math.floor(n / w) * w; ds.forEach((o, i) => { const x = (i % w - w / 2) * u, y = y0 + Math.floor(i / w) * u, over = i >= full; o.e.set({ fill: over ? 'yellow' : fill }); snap ? (o.x.set(x), o.y.set(y)) : (o.x.to(x), o.y.to(y + (over ? 2 : 0))); }); return n - full; }; s.frame(() => ds.forEach(o => o.e.set({ x: o.x.v, y: o.y.v }))); return { set, ds }; };
const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const primes = {
  id: 'primes', name: 'Primes', color: 'blue', know: 'Primes never run out, and nobody knows a formula for the next one.', prove: 'no_largest_prime',
  steps: [
    { say: 'Stack 12 tiles into a full rectangle.', after: '12 folds up neatly. 2 × 6, 3 × 4, 4 × 3, 6 × 2.', play(s) {
      const p = pour(s, 12, { u: 7.4 }); p.set(12, true); const t = s.text(0, 40, '12 in a row', 8, { words: true }); let ok = false;
      const sl = s.slider({ min: 2, max: 12, step: 1, value: 12, label: 'Tiles in a row', move(w) { const r = p.set(w); t.set({ text: r ? `${r} left over` : `${12 / w} rows of ${w}` }); }, drop(w) { if (12 % w === 0 && w < 12 && !ok) { ok = true; s.done(400); } } });
      s.solve = () => sl.glide(4);
    } },
    { say: 'Now 13. Try a few.', after: 'It never fits. 13 is a prime: it only makes one long line.', play(s) {
      const p = pour(s, 13, { u: 6.6, fill: 'blue' }); p.set(13, true); const t = s.text(0, 40, '13 in a row', 8, { words: true }), seen = new Set(); let b;
      const sl = s.slider({ min: 2, max: 13, step: 1, value: 13, label: 'Tiles in a row', move(w) { const r = p.set(w); if (w < 13) seen.add(w); t.set({ text: r ? `${r} left over` : 'One long row' }); if (seen.size > 3 && !b) b = s.button('It can’t be done', async () => { sl.set(13); p.set(13); s.done(500); }); } });
      s.solve = async () => { await sl.glide(4); b ??= null; if (b) await b.press(); };
    } },
    { say: 'Which one is prime?', after: '21 is 3 × 7, 27 is 3 × 9, 33 is 3 × 11. Only 29 refuses.', play(s) {
      const wait = s.g(); [21, 27, 29, 33].forEach((n, i) => s.path(range(n, k => `M${-41.5 + k * 2.55} ${-30 + i * 14}h1.9v9h-1.9z`).join(''), { fill: 'blue' }, wait));
      let p = null; const ns = [21, 27, 29, 33], t = s.text(0, 42, '', 8, { words: true });
      s.pick(ns.map(String), { right: 2, async show(i) { wait.remove(); p?.ds.forEach(o => o.e.remove()); const n = ns[i]; p = pour(s, n, { u: 6, fill: 'blue', y0: -38 }); p.set(12, true); for (const w of i === 2 ? [2, 3, 5] : [2, 3]) { const r = p.set(w === 2 ? 2 : w); t.set({ text: r ? `Rows of ${w}: ${r} left over` : `Rows of ${w}: fits` }); s.tock(w); await s.wait(620); } if (i === 2) t.set({ text: '2, 3 and 5 all fail, and that is enough' }); await s.wait(300); } });
    } },
    { say: 'Tap 2, 3, 5 and 7. Knock out their multiples.', after: 'What is left standing is every prime up to 60. This sieve is 2,200 years old.', play(s) {
      const cols = s.W > 125 ? 12 : 8, n0 = 2, N = 60, u = Math.min((s.W - 6) / cols, (s.H - 6) / Math.ceil(N / cols)), w = cols * u, h = Math.ceil(N / cols) * u, cells = new Map(), hit = new Set();
      for (let n = 1; n <= N; n++) { const x = -w / 2 + ((n - 1) % cols + .5) * u, y = -h / 2 + (Math.floor((n - 1) / cols) + .5) * u; if (n < n0) continue; const g = s.g(); g.set({ transform: `translate(${x} ${y})` }); const r = s.rect(-u * .46, -u * .46, u * .92, u * .92, 'paper', { stroke: 'ink', w: .4 }, g), t = s.text(0, u * .15, n, u * .42, {}, g); cells.set(n, { g, r, t, on: true, k: s.val(1) }); }
      s.frame(() => cells.forEach(c => c.g.set({ opacity: mix(.13, 1, c.k.v) })));
      const strike = async p => { if (hit.has(p)) return; hit.add(p); cells.get(p).r.set({ fill: 'blue' }); cells.get(p).t.set({ fill: 'paper' }); for (let m = p * 2, i = 0; m <= N; m += p) { const c = cells.get(m); if (c.on) { c.on = false; c.k.to(0); s.tock(i++ % 12); await s.wait(26); } } if (hit.size === 4) { for (const [n, c] of cells) if (c.on) { c.r.set({ fill: 'blue' }); c.t.set({ fill: 'paper' }); void n; } s.done(500); } };
      const tap = {}; for (const [n, c] of cells) { s.tap(c.g, () => { if ([2, 3, 5, 7].includes(n)) strike(n); else s.note(c.on ? `Try 2, 3, 5 or 7.` : `${n} is already out.`); }, String(n)); tap[n] = c.g; }
      s.solve = async () => { for (const n of [2, 3, 5, 7]) if (!hit.has(n)) { await tap[n].press(); await s.wait(500); } };
    } },
    { say: 'Keep breaking 60 until nothing breaks.', after: '2, 2, 3 and 5. Whichever way you break it, you always end with these.', play(s) {
      const layer = s.g(), links = s.g(s.under); let left = 1; const nodes = [];
      const split = n => { const f = range(n - 1, i => i + 2).filter(d => n % d === 0 && d < n), c = f[Math.floor((f.length - 1) / 2)]; return c ? [Math.min(c, n / c), Math.max(c, n / c)] : null; };
      const node = (n, x, y, w, from) => { const g = s.g(layer), p = isPrime(n), vx = s.val(from?.[0] ?? x), vy = s.val(from?.[1] ?? y); if (from) { const l = s.line(from[0], from[1], x, y, 'ink', .7, {}, links); void l; } const ring = s.disc(0, 0, 8, p ? 'blue' : 'paper', { stroke: 'ink', w: .8 }, g), num60 = s.text(0, 2.9, n, 8, { fill: p ? 'paper' : 'ink' }, g); s.frame(() => g.set({ transform: `translate(${vx.v} ${vy.v})` })); vx.to(x); vy.to(y);
        if (!p) { const o = { g, open: true }; nodes.push(o); s.tap(g, () => { if (!o.open) return; o.open = false; s.thud(); num60.set({ fill: 'soft' }); ring.set({ stroke: 'mist' }); const [a, b] = split(n); left += 1; node(a, x - w, y + 22, w * .5, [x, y]); node(b, x + w, y + 22, w * .5, [x, y]); if (!nodes.some(q => q.open)) s.done(600); }, `Break ${n}`); } };
      node(60, 0, -34, 23); s.solve = async () => { for (let o; (o = nodes.find(q => q.open));) await o.g.press(); };
    } },
    { say: 'Suppose 2, 3, 5 and 7 were all the primes. Test 211.', after: '2 × 3 × 5 × 7 + 1 always leaves 1. So any finished list of primes is missing one.', more: 'Do this to any list, however long. Multiply it all, add 1, and nothing on the list divides the result. Euclid wrote this down around 300 BC.', play(s) {
      s.text(0, -30, '2 × 3 × 5 × 7 + 1 = 211', 7.4); const t = s.text(0, 42, '', 8, { words: true }); let n = 0; const row = s.g(); const bars = s.g();
      const taps = [2, 3, 5, 7].map((p, i) => { const g = s.g(row); g.set({ transform: `translate(${-33 + i * 22} -8)` }); s.disc(0, 0, 9, 'blue', {}, g); s.text(0, 3, p, 9, { fill: 'paper' }, g); return s.tap(g, async () => { if (g.off) return; g.off = true; g.set({ opacity: .35 }); bars.textContent = ''; const w = 80, f = s.rect(-42, 14, 0, 9, 'blue', {}, bars), c = s.path('', { stroke: 'paper', w: .3 }, bars), one = s.rect(39.5, 14, 3, 9, 'yellow', { opacity: 0 }, bars); await s.tween(500, q => { f.set({ width: w * q }); }); c.set({ d: range(Math.min(60, Math.floor(210 / p)), k => `M${-42 + (k + 1) * w / Math.min(60, 210 / p)} 14v9`).join('') }); one.set({ opacity: 1 }); s.tock(p); t.set({ text: `${210 / p} groups of ${p}, and 1 left over` }); if (++n === 4) s.done(700); }, `Divide by ${p}`); });
      s.solve = async () => { for (const g of taps) if (!g.off) { await g.press(); await s.wait(500); } };
    } },
  ],
};

export default { name: 'Number', lessons: [ten, times, pieces, below, primes] };
