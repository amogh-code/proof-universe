import { range, clamp, mix, num, tiles, near, C, poly, ease } from './kit.js';

// a pair of scales. Boxes hide the same weight x; discs weigh 1 each.
function scales(s, x) {
  const top = -34, arm = Math.min(33, s.W * .305), beam = s.g(), tilt = s.val(0, { k: 60, d: 6.5 });
  s.path(`M-9 40L0 ${top}L9 40Z`, { fill: 'ink' }, s.under); s.rect(-20, 39, 40, 2.4, 'ink', {}, s.under);
  const bar = s.line(-arm, top, arm, top, 'ink', 2.2, {}, beam); s.disc(0, top, 2.8, 'ink', { stroke: 'paper', w: .8 }, beam);
  const pans = [-1, 1].map(k => { const g = s.g(); s.path(`M0 0L-15 40M0 0L15 40`, { stroke: 'ink', w: .5 }, g); s.path('M-18 40H18Q14 47 0 47Q-14 47 -18 40Z', { fill: 'ink' }, g); const load = s.g(g); return { k, g, load }; });
  s.frame(() => { const a = tilt.v; bar.set({ x1: -arm * Math.cos(a), y1: top - arm * Math.sin(a), x2: arm * Math.cos(a), y2: top + arm * Math.sin(a) }); pans.forEach(p => p.g.set({ transform: `translate(${p.k * arm * Math.cos(a)} ${top + p.k * arm * Math.sin(a)})` })); });
  const st = { x, L: [0, 0], R: [0, 0] };
  const fill = (g, [b, n], { big } = {}) => {
    g.textContent = ''; const per = 5, rows = Math.ceil(n / per); let y = 40;
    if (big) { s.rect(-10, 26, 20, 14, 'blue', {}, g); s.text(0, 35.4, big, 7, { fill: 'paper' }, g); y = 26; }
    else { for (let i = 0; i < n; i++) { const r = Math.floor(i / per), c = r === rows - 1 ? n - r * per : per; s.disc((i % per - (c - 1) / 2) * 6.2, 40 - 3 - r * 6.1, 2.95, 'blue', {}, g); } y = 40 - rows * 6.1; }
    for (let i = 0; i < b; i++) { s.rect((i - (b - 1) / 2) * 11.4 - 5.2, y - 10.6, 10.4, 10.4, 'yellow', { stroke: 'ink', w: .6 }, g); s.text((i - (b - 1) / 2) * 11.4, y - 3.2, st.label ?? 'x', 7, {}, g); }
  };
  st.draw = (o = {}) => { fill(pans[0].load, st.L, { big: o.L }); fill(pans[1].load, st.R, { big: o.R }); return st.lean(); };
  st.lean = (x = st.x) => { const d = st.R[0] * x + st.R[1] - st.L[0] * x - st.L[1]; return tilt.to(clamp(d * .05, -.3, .3)); };
  st.set = (L, R) => { st.L = L; st.R = R; return st.draw(); }; st.pans = pans; return st;
}

const balance = {
  id: 'balance', name: 'The box', color: 'yellow', know: 'A letter in maths is just a box nobody has opened yet.',
  steps: [
    { say: 'It balances. What is in the box?', after: 'Box and 3 weigh the same as 8. So the box is 5.', play(s) {
      const b = scales(s, 5); b.set([1, 3], [0, 8]); const o = [3, 5, 8, 11];
      s.pick(o, { right: 1, async show(i) { b.label = String(o[i]); b.draw(); await Promise.race([b.lean(o[i]), s.wait(1100)]); if (i !== 1) { s.note(o[i] < 5 ? 'Too light.' : 'Too heavy.'); await s.wait(500); } } });
    } },
    { say: 'Leave the box alone on its side.', after: '*x* = 5. Do the same to both sides and it stays level. That is algebra.', play(s) {
      const b = scales(s, 5); b.set([1, 3], [0, 8]); const t = s.text(0, 49.5, '', 0); void t; const lab = s.text(0, -42, 'x + 3 = 8', 8);
      const take = s.button('Take 1 from both', () => { if (b.L[1] < 1) return; b.set([1, b.L[1] - 1], [0, b.R[1] - 1]); s.tock(b.L[1] * 2); lab.set({ text: b.L[1] ? `x + ${b.L[1]} = ${b.R[1]}` : 'x = 5' }); if (!b.L[1]) { take.disabled = true; s.done(500); } });
      s.solve = async () => { while (b.L[1]) { await take.press(); await s.wait(260); } };
    } },
    { say: 'Two boxes now. Get one alone.', after: 'Clear the loose weights, then share. *x* = 4.', play(s) {
      const b = scales(s, 4); b.set([2, 3], [0, 11]); const lab = s.text(0, -42, '2x + 3 = 11', 8);
      const a = s.button('Take 3 from both', () => { if (!b.L[1]) return; b.set([2, 0], [0, 8]); lab.set({ text: '2x = 8' }); a.disabled = true; });
      const c = s.button('Halve both', () => { if (b.L[1]) return s.note('Three weights don’t halve. Clear them first.'); b.set([1, 0], [0, 4]); lab.set({ text: 'x = 4' }); c.disabled = true; s.done(600); });
      s.solve = async () => { if (b.L[1]) await a.press(); await s.wait(600); await c.press(); };
    } },
    { say: 'Boxes on both sides. Same plan.', after: 'You can take away a box without knowing what is in it. *x* = 4.', play(s) {
      const b = scales(s, 4); b.set([3, 2], [1, 10]); const lab = s.text(0, -42, '3x + 2 = x + 10', 8), w = () => { const f = ([p, q]) => [p ? (p > 1 ? p : '') + 'x' : '', q || ''].filter(Boolean).join(' + '); lab.set({ text: `${f(b.L)} = ${f(b.R)}` }); if (b.L[0] === 1 && !b.L[1]) s.done(600); };
      const p = s.button('Take a box from both', () => { if (!b.R[0]) return; b.set([b.L[0] - 1, b.L[1]], [0, b.R[1]]); p.disabled = true; w(); });
      const q = s.button('Take 2 from both', () => { if (!b.L[1]) return; b.set([b.L[0], 0], [b.R[0], b.R[1] - 2]); q.disabled = true; w(); });
      const h = s.button('Halve both', () => { if (b.R[0] || b.L[1]) return s.note('Clear a side first.'); b.set([1, 0], [0, 4]); h.disabled = true; w(); });
      s.solve = async () => { for (const k of [p, q, h]) if (!k.disabled) { await k.press(); await s.wait(600); } };
    } },
    { say: 'Three mangoes and a ₹20 bag cost ₹110. One mango?', after: '3*m* + 20 = 110. Take 20, share by 3: ₹30 each.', play(s) {
      const b = scales(s, 30); b.label = 'm'; const tag = (g, y, t, w) => { s.rect(-w / 2, y - 11, w, 11, 'blue', {}, g); s.text(0, y - 3, t, 7, { fill: 'paper' }, g); };
      const put = m => { const [l, r] = b.pans.map(p => p.load); l.textContent = r.textContent = ''; tag(l, 40, '20', 16); for (let i = 0; i < 3; i++) { const e = s.g(l); e.set({ transform: `translate(${(i - 1) * 11.6} 23.5)` }); s.disc(0, 0, 5.4, 'yellow', { stroke: 'ink', w: .6 }, e); s.path('M0 -5.2Q1 -8 4 -8', { stroke: 'ink', w: .8 }, e); s.text(0, 2.1, m ?? 'm', m > 99 ? 4.4 : 5.6, {}, e); } tag(r, 40, '110', 20); };
      b.L = [3, 20]; b.R = [0, 110]; put(); b.lean(30);
      s.pad({ right: 30, max: 3, async show(n) { put(n); const d = (90 - 3 * n) / 400; void d; await Promise.race([b.lean(30 + (n - 30) / 6), s.wait(1200)]); if (n !== 30) s.note(n > 30 ? 'That costs too much.' : 'That comes to less than 110.'); } });
    } },
  ],
};

// a machine with a mouth and a chute
function machine(s, x, y, label, { w = 30, h = 18, fill = 'red' } = {}) {
  const g = s.g(s.over); g.set({ transform: `translate(${x} ${y})` }); s.path(`M${-w / 2 - 4} ${-h / 2 - 5}H${-w / 2 + 6}L${-w / 2 + 6} ${-h / 2}H${w / 2 - 6}V${-h / 2}H${w / 2}V${h / 2}H${-w / 2}V${-h / 2}Z`, { fill: 'none' }, g); s.rect(-w / 2, -h / 2, w, h, fill, {}, g); const t = s.text(0, 3.2, label, 9, { fill: fill === 'yellow' ? 'ink' : 'paper' }, g); g.t = t; return g;
}
const ball = (s, n, x, y, col = 'paper') => { const g = s.g(), t = s.text(0, 2.6, num(n), 7.4), d = s.disc(0, 0, 6.8, col, { stroke: 'ink', w: .9 }, g); g.append(t); void d; const vx = s.val(x, { k: 130, d: 19 }), vy = s.val(y, { k: 130, d: 19 }); s.frame(() => g.set({ transform: `translate(${vx.v} ${vy.v})` })); return { g, vx, vy, set: n => t.set({ text: num(n) }), go: (a, b) => Promise.all([vx.to(a), vy.to(b)]) }; };

const undo = {
  id: 'machines', name: 'Machines', color: 'red', know: 'A function is a machine. Its graph is a photograph of everything it can do.',
  steps: [
    { say: 'Drop numbers in. What does it do?', after: 'Double it, then add 1. One wrong output is enough to rule a guess out.', play(s) {
      machine(s, 0, -6, '?', { w: 34, h: 22 }); const f = n => 2 * n + 1, rows = s.g(); let n = 0, order = 0;
      const ins = [1, 2, 3, 10].map((v, i) => { const b = ball(s, v, -33 + i * 22, -36); s.tap(b.g, async () => { if (b.used) return; b.used = true; const slot = order++; await b.go(0, -36); await b.go(0, -6); b.set(f(v)); s.thud(); n++; await b.go(-33 + slot * 22, 26); s.text(b.vx.goal, 41, v, 6, { fill: 'soft' }, rows); s.path(`M${b.vx.goal} 35.5v-1`, { stroke: 'ink', w: .4 }, rows); if (++shown === 2) offer(); }, `Drop in ${v}`); return b; });
      const g3 = [n => n + 2, n => 2 * n + 1, n => 3 * n]; let on = false, shown = 0;
      const offer = () => { if (on) return; on = true; s.say('So what does it do?'); s.solve = null; const p = s.pick(['+2', '×2, +1', '×3'], { right: 1, async show(i) { if (i !== 1) s.note(`It turned 2 into ${f(2)}. That one gives ${g3[i](2)}.`); await s.wait(250); } }); s.solve = () => p.press(1); };
      s.solve = async () => { await ins[0].g.press(); await s.wait(1500); await ins[1].g.press(); await s.until(() => on); await s.wait(500); await s.solve(); };
    } },
    { say: 'Make 3 come out as 10.', after: 'Add first, then double. Order matters, and that is why brackets exist: (3 + 2) × 2.', play(s) {
      const a = machine(s, 0, 0, '×2', { w: 26, h: 16 }), b = machine(s, 0, 0, '+2', { w: 26, h: 16, fill: 'blue' }), ya = s.val(-12), yb = s.val(14); s.frame(() => { a.set({ transform: `translate(0 ${ya.v})` }); b.set({ transform: `translate(0 ${yb.v})` }); }); s.path('M0 -40V44', { stroke: 'mist', w: 2 }, s.under);
      let up = true, busy = false; const o = ball(s, 3, 0, -40);
      const swap = s.button('Swap them', () => { if (busy) return; up = !up; ya.to(up ? -12 : 14); yb.to(up ? 14 : -12); });
      const run = s.button('Drop the 3', async () => { if (busy) return; busy = true; swap.disabled = run.disabled = true; let v = 3; const f = up ? [x => x * 2, x => x + 2] : [x => x + 2, x => x * 2]; await o.go(0, -12); v = f[0](v); o.set(v); s.tock(3); await o.go(0, 1); await s.wait(200); await o.go(0, 14); v = f[1](v); o.set(v); s.tock(6); await o.go(0, 40); if (v === 10) return s.done(300); s.note(`That gave ${v}.`); await s.wait(700); o.set(3); o.vx.set(0); o.vy.set(-40); swap.disabled = run.disabled = false; busy = false; });
      s.solve = async () => { if (up) await swap.press(); await s.wait(500); await run.press(); };
    } },
    { say: '11 came out. What went in?', after: 'Go back up: 11 − 3 is 8, half of 8 is 4. To undo, reverse the steps and the order.', play(s) {
      machine(s, 0, -14, '×2', { w: 26, h: 16 }); machine(s, 0, 12, '+3', { w: 26, h: 16, fill: 'blue' }); s.path('M0 -40V44', { stroke: 'mist', w: 2 }, s.under); const q = ball(s, 0, 0, -40, 'yellow'); q.g.lastChild.textContent = '?'; const want = ball(s, 11, 0, 40), mine = ball(s, 0, 0, -40, 'yellow'); mine.g.set({ show: false });
      s.pad({ right: 4, max: 2, async show(n) { q.g.set({ show: false }); mine.g.set({ show: true }); mine.set(n); mine.vx.set(0); mine.vy.set(-40); await mine.go(0, -14); mine.set(n * 2); s.tock(2); await mine.go(0, 12); mine.set(n * 2 + 3); s.tock(5); await mine.go(n === 4 ? 0 : 24, 40); if (n !== 4) { s.note(`${n} comes out as ${2 * n + 3}.`); } void want; } });
    } },
    { say: 'Put each dot where the machine sends it.', after: 'Double and add 1 is a straight line. The graph is the whole machine in one picture.', play(s) {
      const G = s.graph({ x: [0, 4], y: [0, 8], box: [-34, -40, 72, 78], grid: 1 }); range(5, i => s.text(G.X(i), 46, i, 5.4, {}, s.under)); [2, 4, 6, 8].forEach(j => s.text(-39, G.Y(j) + 2, j, 5.4, {}, s.under));
      s.text(G.X(1.05), G.Y(7.2), 'y = 2x + 1', 7.5); const L = G.plot(null, { stroke: 'red', w: 1.6 }); const hs = range(4, i => s.hold({ x: G.X(i), y: G.Y(0), step: [0, G.Y(0) - G.Y(1)], label: `Dot at ${i}`, fix: (x, y) => [G.X(i), clamp(y, G.Y(8), G.Y(0))], snap: (x, y) => [G.X(i), G.Y(Math.round(G.y(y)))], drop: check }));
      const stems = hs.map((h, i) => s.line(G.X(i), G.Y(0), G.X(i), G.Y(0), 'red', .8, { dash: '1.4 1.4' })); s.frame(() => hs.forEach((h, i) => stems[i].set({ y2: h.vy.v })));
      function check() { if (hs.every((h, i) => near(G.y(h.y), 2 * i + 1, .1)) && !s.ok) { s.ok = true; s.tween(600, t => L.re(x => 2 * x + 1, 0, .01 + 3.5 * t)).then(() => s.done(100)); } }
      s.solve = async () => { for (let i = 0; i < 4; i++) if (!near(G.y(hs[i].y), 2 * i + 1, .1)) await hs[i].glide(G.X(i), G.Y(2 * i + 1)); };
    } },
  ],
};

const squares = {
  id: 'squares', name: 'Missing corner', color: 'blue', know: 'The quadratic formula is one picture: finish the square.', prove: 'square_sum',
  steps: [
    { say: 'Do two squares fill the big one?', after: 'No. Two rectangles are missing, each *a* × *b*. So (*a* + *b*)^2 = *a*^2 + 2*ab* + *b*^2.', play(s) {
      const a = 44, b = 26, x = -35, y = -40, S = a + b; s.rect(x, y, S, S, 'none', { stroke: 'ink', w: .9 }, s.over); const A = s.rect(x, y, a, a, 'blue'), B = s.rect(x + a, y + a, b, b, 'red'); void A; void B; s.text(x + a / 2, y + a / 2 + 4, 'a^2', 11, { fill: 'paper' }); s.text(x + a + b / 2, y + a + b / 2 + 3, 'b^2', 9, { fill: 'paper' });
      s.text(x + a / 2, y - 3, 'a', 7); s.text(x + a + b / 2, y - 3, 'b', 7); s.text(x - 5, y + a / 2 + 2, 'a', 7); s.text(x - 5, y + a + b / 2 + 2, 'b', 7);
      const p = s.rect(x + a, y, b, a, 'yellow', { opacity: 0 }), q = s.rect(x, y + a, a, b, 'yellow', { opacity: 0 }), l1 = s.text(x + a + b / 2, y + a / 2 + 3, 'ab', 9, { opacity: 0 }), l2 = s.text(x + a / 2, y + a + b / 2 + 3, 'ab', 9, { opacity: 0 });
      s.pick(['Yes', 'No'], { right: 1, async show(i) { await s.tween(350, t => { p.set({ opacity: t }); q.set({ opacity: t }); l1.set({ opacity: t }); l2.set({ opacity: t }); }); s.thud(); if (i === 0) s.note('Look at the yellow gaps.'); await s.wait(400); } });
    } },
    { say: 'A square with a bite out. Make a rectangle.', after: '*a*^2 − *b*^2 = (*a* + *b*)(*a* − *b*). Nothing was added and nothing was lost.', play(s) {
      const a = 46, b = 18, x = -36, y = -30; s.rect(x, y, a - b, a, 'blue'); s.rect(x + a - b, y, b, b, 'none', { stroke: 'ink', w: .5, dash: '1.4 1.4' });
      // the strip under the bite: b wide, a − b tall; lay it on its side beside the block
      const g = s.g(), w = b, h = a - b; s.rect(-w / 2, -h / 2, w, h, 'red', {}, g); const home = [x + a - b / 2, y + b + h / 2], goal = [x + h / 2, y + a + b / 2], turn = s.val(0), ghost = s.rect(x, y + a, h, b, 'none', { stroke: 'ink', w: .6, dash: '1.6 1.6' }); void ghost;
      const k = s.hold({ el: g, x: home[0], y: home[1], rot: turn, label: 'Loose strip', step: [-7, 7], move(px, py) { turn.to(Math.hypot(px - goal[0], py - goal[1]) < 26 ? 90 : 0); }, snap: (px, py) => Math.hypot(px - goal[0], py - goal[1]) < 20 ? goal : home, drop(px) { if (px === goal[0] && !k.ok) { k.ok = true; k.lock(); s.thud(); s.text(x + h / 2, y - 3.5, 'a − b', 6.4); s.line(x - 3, y, x - 3, y + a + b, 'ink', .6); s.text(x - 6, y + (a + b) / 2, 'a + b', 6.4, { transform: `rotate(-90 ${x - 6} ${y + (a + b) / 2})` }); s.done(500); } } });
      s.text(x + (a - b) / 2, y - 3.5, '', 6); s.solve = () => k.glide(...goal);
    } },
    { say: '99 × 101. In your head.', after: 'It is 100^2 − 1^2. Move one strip and you get 10,000 with one tile missing.', play(s) {
      const u = 6, x = -30, y = -34, n = 10, g = s.g(); s.rect(x, y, 99 * .6, 101 * .6 * 0 + 60, 'mist', {}, s.under); void u; void n; const A = s.rect(x, y, 59, 60, 'blue', {}, g), B = s.rect(x, y + 60, 59, 1.4, 'yellow', {}, g), hole = s.rect(x + 59, y + 58.6, 1.4, 1.4, 'red', { opacity: 0 }, g); const t = s.text(0, 40, '99 × 101', 9); void A;
      const o = ['9,999', '9,900', '10,001']; s.pick(o, { right: 0, async show(i) { await s.tween(700, q => { B.set({ x: x + 59 * q, y: y + 60 - (q > .5 ? 60 * (q - .5) * 2 : 0), width: mix(59, 1, clamp(q * 2, 0, 1)), height: mix(1.4, 58.6, clamp(q * 2 - 1, 0, 1)) }); }); hole.set({ opacity: 1 }); t.set({ text: '100 × 100 − 1' }); s.thud(); if (i) s.note('Count the tile that is missing.'); await s.wait(500); } });
    } },
    { say: 'How many small tiles finish the square?', after: '3 rows of 3. So *x*^2 + 6*x* + 9 is exactly (*x* + 3)^2.', play(s) {
      const X = 42, u = 9, x = -36, y = -40; s.rect(x, y, X, X, 'blue'); s.text(x + X / 2, y + X / 2 + 4, 'x^2', 12, { fill: 'paper' }); range(3, i => { s.rect(x + X + i * u, y, u - .5, X, 'yellow'); s.rect(x, y + X + i * u, X, u - .5, 'yellow'); s.text(x + X + i * u + u / 2 - .3, y + X / 2 + 2, 'x', 6.4); s.text(x + X / 2, y + X + i * u + u / 2 + 1.6, 'x', 6.4); });
      s.rect(x + X, y + X, 3 * u, 3 * u, 'none', { stroke: 'ink', w: .6, dash: '1.6 1.6' }); const g = s.g();
      s.pad({ right: 9, max: 2, async show(n) { g.textContent = ''; for (let i = 0; i < Math.min(n, 14); i++) { const over = i >= 9; s.rect(x + X + (over ? 3 : i % 3) * u + .3 + (over ? 2 : 0), y + X + (over ? i - 9 : Math.floor(i / 3)) * u * (over ? .6 : 1) + .3, u - .8, (u - .8) * (over ? .6 : 1), 'red', {}, g); s.tock(i); await s.wait(45); } if (n < 9) s.note('The corner still has a hole.'); if (n > 9) s.note('Some don’t fit.'); await s.wait(250); } });
    } },
    { say: '*x*^2 + 6*x* = 16. Finish the square, find *x*.', after: 'With the corner in, the area is 16 + 9 = 25. So the side is 5, and *x* is 2.', more: 'There is a second answer. (−5) × (−5) is also 25, so *x* + 3 could be −5, and *x* = −8. Quadratics usually come with two answers, and this is where the second one hides.', play(s) {
      const X = 28, u = 14, x = -35, y = -42, S = X + 3 * u; const g = s.g(); s.rect(x, y, X, X, 'blue', {}, g); s.rect(x + X, y, 3 * u, X, 'yellow', {}, g); s.rect(x, y + X, X, 3 * u, 'yellow', {}, g); s.text(x + X / 2, y + X / 2 + 3, 'x^2', 9, { fill: 'paper' }, g); s.text(x + X + 1.5 * u, y + X / 2 + 3, '3x', 9, {}, g); s.text(x + X / 2, y + X + 1.5 * u + 3, '3x', 9, {}, g);
      const c = s.rect(x + X, y + X, 3 * u, 3 * u, 'red', { opacity: 0 }, g), ct = s.text(x + X + 1.5 * u, y + X + 1.5 * u + 3, '9', 10, { fill: 'paper', opacity: 0 }, g), t = s.text(0, 40, 'area 16', 8, { words: true }); s.rect(x, y, S, S, 'none', { stroke: 'ink', w: .8 }, g);
      const b = s.button('Fill the corner', async () => { b.disabled = true; await s.tween(400, q => { c.set({ opacity: q }); ct.set({ opacity: q }); }); s.thud(); t.set({ text: 'area 16 + 9 = 25, side 5' }); await s.wait(700); s.clear(); s.say('The side is *x* + 3, and it is 5. So *x* is?'); s.solve = null; s.pick(['1', '2', '5', '8'], { right: 1, async show(i) { const v = [1, 2, 5, 8][i]; if (i !== 1) s.note(`${v} + 3 is ${v + 3}, not 5.`); await s.wait(200); } }); });
      s.solve = async () => { await b.press(); await s.until(() => s.solve !== me); await s.wait(500); await s.solve(); }; const me = s.solve;
    } },
  ],
};

const patterns = {
  id: 'patterns', name: 'Adding forever', color: 'red', know: 'Endlessly many numbers can add up to something small.', prove: 'odd_squares',
  steps: [
    { say: 'Keep adding the next odd number.', after: '1 + 3 + 5 + 7 + 9 = 25. Each odd number wraps the last square into a bigger one.', play(s) {
      const u = 11, x = -33, y = -42, t = s.text(0, 42, '1 = 1^2', 9); let n = 0; const cols = ['red', 'blue', 'yellow'];
      const add = async () => { const k = n++, c = cols[k % 3]; for (let i = 0; i <= k; i++) for (const [a, b] of i === k ? [[k, k]] : [[k, i], [i, k]]) { const r = s.rect(x + a * u + .3, y + b * u + .3, u - .6, u - .6, c, { opacity: 0 }); s.tween(240, q => r.set({ opacity: q, width: (u - .6) * q, height: (u - .6) * q })); } s.tock(k * 3); t.set({ text: `${range(n, i => 2 * i + 1).join(' + ')} = ${n}^2` }); if (n > 4) t.set({ size: 7 }); }; add();
      const b = s.button('Add 3', async () => { if (n >= 6) return; await add(); b.textContent = `Add ${2 * n + 1}`; if (n === 5) { b.disabled = true; s.done(700); } }); s.solve = async () => { while (n < 5) { await b.press(); await s.wait(350); } };
    } },
    { say: '1 + 2 + 3 … + 10. Fit the twin on top.', after: 'Two staircases make a 10 by 11 rectangle: 110. Half of that is 55.', play(s) {
      const u = 5.9, x = -5.5 * u, y = -32, stair = (g, c) => s.path(range(10, i => `M0 ${i * u}h${(i + 1) * u - .5}v${u - .5}h${-(i + 1) * u + .5}z`).join('') + '', { fill: c }, g), A = s.g(); A.set({ transform: `translate(${x} ${y})` }); stair(A, 'blue');
      const g = s.g(), inner = s.g(g); s.rect(-5.5 * u, -5 * u, 11 * u, 10 * u, 'transparent', {}, g); stair(inner, 'yellow'); inner.set({ transform: `rotate(180) translate(${-5.5 * u} ${-5 * u})` }); const goal = [x + 5.5 * u, y + 5 * u], home = [goal[0] + 14, goal[1] - 9], t = s.text(0, 42, '1 + 2 + … + 10', 8);
      const k = s.hold({ el: g, x: home[0], y: home[1], label: 'The twin staircase', step: [-6, 3], snap: (a, b) => Math.hypot(a - goal[0], b - goal[1]) < 13 ? goal : null, drop(a) { if (a === goal[0] && !k.ok) { k.ok = true; k.lock(); s.thud(); t.set({ text: '10 × 11 ÷ 2 = 55' }); s.done(600); } } }); s.solve = () => k.glide(...goal);
    } },
    { say: 'So 1 + 2 + 3 … + 100?', after: '100 × 101 ÷ 2 = 5,050. The story goes that Gauss saw this at school.', play(s) {
      const w = 60, x = -30, y = -34, A = s.path(`M${x} ${y}V${y + w}H${x + w}Z`, { fill: 'blue' }), B = s.g(), v = s.val(1, { k: 90, d: 17 }); s.path(`M${x} ${y}H${x + w}V${y + w}Z`, { fill: 'yellow' }, B); void A; B.set({ opacity: 0 }); s.frame(() => B.set({ transform: `translate(${v.v * 26} ${-v.v * 12})`, opacity: 1 - v.v })); s.text(x - 6, y + w / 2 + 2, '100', 6); s.text(0, y + w + 8, '101', 6); const t = s.text(0, 45, '', 7.4);
      s.pick(['5,050', '10,100', '1,000'], { right: 0, async show(i) { await v.to(0); t.set({ text: '100 × 101 ÷ 2' }); s.thud(); if (i === 1) s.note('That is both staircases. You want one.'); if (i === 2) s.note('Much bigger than that.'); await s.wait(400); } });
    } },
    { say: 'Six people. Everyone shakes hands once. How many?', after: '5 + 4 + 3 + 2 + 1 = 15. The staircase again, in disguise.', play(s) {
      const P = range(6, i => [32 * Math.sin(i * Math.PI / 3), -4 - 32 * Math.cos(i * Math.PI / 3)]), g = s.g(s.under); P.forEach(p => s.disc(...p, 5, 'ink')); const E = []; range(6, i => range(5 - i, j => E.push([i, i + j + 1]))); const t = s.text(0, 46, '', 8); const col = ['red', 'blue', 'yellow', 'red', 'blue'];
      s.pad({ right: 15, max: 2, async show(n) { g.textContent = ''; for (let k = 0; k < Math.min(n, 15); k++) { const [a, b] = E[k]; s.line(...P[a], ...P[b], col[a], 1.3, {}, g); t.set({ text: k + 1 }); s.tock(k); await s.wait(55); } if (n > 15) s.note('There aren’t that many pairs.'); if (n < 15) s.note('Someone still hasn’t met.'); await s.wait(250); } });
    } },
    { say: 'Fill half of what is left. Again. And again.', after: '½ + ¼ + ⅛ + … never passes 1, and gets as near as you like. We say it adds up to 1.', play(s) {
      const S = 70, x = -35, y = -43; s.rect(x, y, S, S, 'none', { stroke: 'ink', w: .9 }, s.over); let r = [x, y, S, S], n = 0; const t = s.text(0, 42, '0', 9), cols = ['red', 'blue', 'yellow'];
      const b = s.button('Fill half', async () => { const [a, c, w, h] = r, side = n % 2 === 0; const e = s.rect(a, c, 0, 0, cols[n % 3]); if (side) { s.tween(300, q => e.set({ width: w / 2 * q, height: h })); r = [a + w / 2, c, w / 2, h]; } else { s.tween(300, q => e.set({ width: w, height: h / 2 * q })); r = [a, c + h / 2, w, h / 2]; } n++; s.tock(n * 2); t.set({ text: `${num(2 ** n - 1)} / ${num(2 ** n)}` }); if (n === 8) { b.disabled = true; s.done(500); } });
      s.solve = async () => { while (n < 8) { await b.press(); await s.wait(120); } };
    } },
  ],
};

export default { name: 'Balance', lessons: [balance, undo, squares, patterns] };
void tiles; void poly; void ease; void C;
