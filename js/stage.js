// stage.js: the picture you play with. Every lesson step draws on one of these.
// Units: the shorter side is always 100, the middle is (0, 0), y goes down.
import { knock, chime, thud } from './sound.js';
const NS = 'http://www.w3.org/2000/svg';
export const C = { red: '#d8311f', blue: '#0e638e', yellow: '#fac22b', ink: '#000', paper: '#fff', mist: '#e4e4e0', soft: '#77756f' };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => calm.matches;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const range = (n, f = i => i) => Array.from({ length: n }, (_, i) => f(i));
export const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
export const num = (x, d = 0) => { const s = (Object.is(+x.toFixed(d), -0) ? 0 : +x.toFixed(d)).toLocaleString('en', { maximumFractionDigits: d }); return s.replace('-', '−'); };
const PRE = { w: 'stroke-width', ls: 'letter-spacing', cap: 'stroke-linecap', join: 'stroke-linejoin', dash: 'stroke-dasharray', off: 'stroke-dashoffset', size: 'font-size', anchor: 'text-anchor', rule: 'fill-rule' };

export function draw(tag, attrs = {}, to) {
  const e = document.createElementNS(NS, tag), last = {};
  e.set = a => {
    for (const k in a) {
      let v = a[k]; if (v === undefined || last[k] === v) continue; last[k] = v;
      if (k === 'text') { rich(e, v); continue; }
      if (k === 'show') { e.style.visibility = v ? 'visible' : 'hidden'; continue; }
      if (typeof v === 'number') v = +v.toFixed(3);
      if ((k === 'fill' || k === 'stroke') && C[v]) v = C[v];
      if (k === 'opacity' || k === 'class' || !PRE[k]) e.setAttribute(k, v); else e.setAttribute(PRE[k], v);
    }
    return e;
  };
  e.set(attrs); to?.append(e); return e;
}
// maths text: letters lean, ^ lifts, _ drops
function rich(e, v) {
  v = String(v); e.textContent = '';
  if (e.getAttribute('class')?.includes('words')) { e.textContent = v; return; }
  let back = 0;
  for (const m of v.matchAll(/([\^_])(\{[^}]*\}|.)|([a-zπθφλ]+)|([^\^_a-zπθφλ]+)/g)) {
    const t = document.createElementNS(NS, 'tspan');
    if (back) { t.setAttribute('dy', `${back}em`); back = 0; }
    if (m[1]) { const up = m[1] === '^', body = m[2].replace(/[{}]/g, ''); t.setAttribute('font-size', '65%'); t.setAttribute('dy', up ? '-.55em' : '.3em'); t.textContent = body; if (/[a-zπθφλ]/.test(body)) t.setAttribute('class', 'it'); back = up ? .36 : -.195; }
    else { t.textContent = m[0]; if (m[3] && m[3].length < 3 && !['of', 'to', 'up', 'km', 'cm', 'mm', 'in', 'is', 'at', 'by'].includes(m[3])) t.setAttribute('class', 'it'); }
    e.append(t);
  }
}

export function makeStage(host, ui) {
  const box = host.getBoundingClientRect(), short = Math.min(box.width, box.height) || 1;
  const W = 100 * box.width / short, H = 100 * box.height / short;
  const svg = draw('svg', { viewBox: `${-W / 2} ${-H / 2} ${W} ${H}`, class: 'picture', role: 'group' });
  host.replaceChildren(svg);
  const under = draw('g', {}, svg), main = draw('g', {}, svg), over = draw('g', {}, svg);
  let alive = true, raf = 0, last = 0, dirty = true, finished = false, touched = false, busy = false;
  const springs = new Set(), tweens = new Set(), frames = [], loops = new Set();

  function tick(now) {
    raf = 0; if (!alive) return;
    const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
    for (const s of springs) {
      const n = Math.ceil(dt / .004), h = dt / n;
      for (let i = 0; i < n; i++) { s.vel += (s.k * (s.goal - s.v) - s.d * s.vel) * h; s.v += s.vel * h; }
      if (Math.abs(s.goal - s.v) < s.eps && Math.abs(s.vel) < s.eps * 12) { s.v = s.goal; s.vel = 0; springs.delete(s); const w = s.wait; s.wait = []; w.forEach(f => f()); }
      dirty = true;
    }
    for (const t of tweens) { t.at ??= now; const p = clamp((now - t.at) / t.ms, 0, 1); t.f(t.e(p), p); dirty = true; if (p === 1) { tweens.delete(t); t.end(); } }
    for (const f of loops) { f(dt, now); dirty = true; }
    if (dirty) { dirty = false; for (const f of frames) f(); }
    if (springs.size || tweens.size || loops.size) wake();
  }
  const wake = () => { if (!raf && alive) { if (!springs.size && !tweens.size && !loops.size) last = performance.now(); raf = requestAnimationFrame(tick); } };
  const s = {
    W, H, svg, under, main, over, C,
    get done_() { return finished; },
    // things drawn
    add: (tag, a, to = main) => draw(tag, a, to),
    g: (to = main) => draw('g', {}, to),
    rect: (x, y, w, h, fill, a = {}, to) => s.add('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h), fill, ...a }, to),
    disc: (cx, cy, r, fill, a = {}, to) => s.add('circle', { cx, cy, r, fill, ...a }, to),
    line: (x1, y1, x2, y2, stroke = 'ink', w = .7, a = {}, to) => s.add('line', { x1, y1, x2, y2, stroke, w, cap: 'round', ...a }, to),
    path: (d, a = {}, to) => s.add('path', { d, fill: 'none', join: 'round', cap: 'round', ...a }, to),
    text(x, y, text, size = 6, a = {}, to) {
      const e = s.add('text', { x, y, size, class: a.words ? 'words' : 'maths', fill: 'ink', anchor: 'middle', ...a, words: undefined, text }, to);
      if (a.words) { const set = e.set, fit = () => { e.setAttribute('font-size', size); const w = e.getComputedTextLength(), room = W - 6 - 2 * Math.abs(x); if (w > room) e.setAttribute('font-size', size * room / w); }; e.set = q => { set(q); if ('text' in q) fit(); return e; }; fit(); }
      return e;
    },
    // motion
    val(v = 0, { k = 190, d = 21, eps = .002 } = {}) {
      const o = { v, goal: v, vel: 0, k, d, eps, wait: [],
        to(x) { o.goal = x; if (reduced()) return o.set(x); springs.add(o); wake(); return new Promise(r => o.wait.push(r)); },
        set(x) { o.v = o.goal = x; o.vel = 0; springs.delete(o); const w = o.wait; o.wait = []; w.forEach(f => f()); s.redraw(); return Promise.resolve(); } };
      return o;
    },
    frame(f) { frames.push(f); s.redraw(); return f; },
    redraw() { dirty = true; wake(); },
    loop(f) { loops.add(f); wake(); return () => loops.delete(f); },
    tween: (ms, f, e = ease) => new Promise(end => { if (reduced()) ms = 1; tweens.add({ ms, f, e, end }); wake(); }),
    wait: ms => new Promise(r => setTimeout(() => alive && r(), globalThis.__hand ? Math.min(ms, 60) : ms)),
    async until(f, max = 9000) { for (let i = 0; i < max / 80 && !f(); i++) await new Promise(r => setTimeout(() => alive && r(), 80)); },
    // telling the lesson what happened
    async done(delay = 350) { if (finished) return; finished = true; svg.classList.add('won'); await s.wait(delay); chime(); ui.done(); },
    note: t => ui.note(t),
    say: t => ui.say(t),
    tock: (p = 0) => knock(p), thud,
    touch() { if (!touched) { touched = true; svg.classList.add('touched'); } ui.touch(); },
    solve: null,
    pick: (options, o) => ui.pick(options, o), pad: o => ui.pad(o), slider: o => ui.slider(o), button: (l, f) => ui.button(l, f),
    clear: () => ui.clear(),
    destroy() { alive = false; cancelAnimationFrame(raf); },
    point(e) { const m = svg.getScreenCTM(); return [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d]; },
    client(x, y) { const m = svg.getScreenCTM(); return [x * m.a + m.e, y * m.d + m.f]; },
  };

  // something you can hold. With no `el` it is a knob: a black disc with a white eye.
  s.hold = o => {
    const { r = 4.4, fix = (x, y) => [x, y], snap, move, drop, grab, step = [2, 2], label = 'Move this', stiff = 900 } = o;
    const g = o.el ?? draw('g', { class: 'knob' }, o.to ?? over);
    if (!o.el) { draw('circle', { r: Math.max(9, r * 2), fill: 'transparent' }, g); const k = draw('g', { class: 'eye' }, g); draw('circle', { r, fill: o.fill ?? 'ink', stroke: 'paper', w: .8 }, k); draw('circle', { r: r * .34, fill: 'paper' }, k); }
    g.classList.add('hold'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', label);
    const vx = s.val(o.x, { k: stiff, d: 46 }), vy = s.val(o.y, { k: stiff, d: 46 }), up = s.val(1, { k: 420, d: 24 });
    let ox = 0, oy = 0, id = null, timer = 0;
    const h = {
      el: g, x: o.x, y: o.y, vx, vy, rot: o.rot ?? 0, on: true, held: false,
      go(x, y) { h.x = x; h.y = y; vx.to(x); return vy.to(y); },
      put(x, y) { h.x = x; h.y = y; vx.set(x); vy.set(y); },
      lock() { h.on = false; g.classList.remove('hold'); g.removeAttribute('tabindex'); }, free() { h.on = true; g.classList.add('hold'); g.setAttribute('tabindex', '0'); },
      drag(x, y) { [x, y] = fix(x, y, h); const same = x === h.x && y === h.y; h.x = x; h.y = y; vx.to(x); vy.to(y); if (!same) move?.(x, y, h); s.redraw(); },
      let() { h.held = false; up.to(1); g.classList.remove('held'); if (snap) { const p = snap(h.x, h.y, h); if (p && (p[0] !== h.x || p[1] !== h.y)) { h.x = p[0]; h.y = p[1]; vx.to(h.x); vy.to(h.y); move?.(h.x, h.y, h); knock(0); } } drop?.(h.x, h.y, h); s.redraw(); },
      // show how it is done: a hand takes it there
      async glide(...to) {
        if (globalThis.__hand) return globalThis.__hand(s, h, to);
        h.held = true; up.to(1.08);
        for (let i = 0; i < to.length; i += 2) { const [a, b] = [h.x, h.y], tx = to[i] ?? a, ty = to[i + 1] ?? b; await s.tween(clamp(Math.hypot(tx - a, ty - b) * 16, 320, 900), t => h.drag(mix(a, tx, t), mix(b, ty, t))); }
        h.let(); await s.wait(260);
      },
    };
    g.addEventListener('pointerdown', e => {
      if (!h.on || e.button) return; e.preventDefault(); e.stopPropagation(); s.touch();
      id = e.pointerId; try { svg.setPointerCapture(id); } catch { /* gone */ }
      const [px, py] = s.point(e); ox = h.x - px; oy = h.y - py; h.held = true; up.to(o.el ? 1.05 : 1.18); g.classList.add('held'); if (o.el && o.lift !== false) g.parentNode.append(g);
      grab?.(h); knock(-1);
    });
    svg.addEventListener('pointermove', e => { if (e.pointerId !== id || !h.held) return; const list = e.getCoalescedEvents?.() ?? [], [px, py] = s.point(list.at(-1) ?? e); h.drag(px + ox, py + oy); });
    const end = e => { if (e.pointerId !== id) return; id = null; if (h.held) h.let(); };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    g.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (d && h.on) { e.preventDefault(); e.stopPropagation(); s.touch(); h.drag(h.x + d[0] * step[0], h.y + d[1] * step[1]); clearTimeout(timer); timer = setTimeout(() => alive && h.let(), 450); }
    });
    if (o.auto !== false) s.frame(() => g.setAttribute('transform', `translate(${vx.v.toFixed(3)} ${vy.v.toFixed(3)})${h.rot ? ` rotate(${h.rot.v ?? h.rot})` : ''} scale(${up.v.toFixed(3)})`));
    return h;
  };
  // something you tap
  s.tap = (el, f, label = 'Tap') => {
    el.classList.add('tap'); el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); el.setAttribute('aria-label', label);
    let from = null; const go = () => { s.touch(); f(el); };
    el.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', e => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 14) go(); from = null; });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); go(); } });
    el.press = async () => { if (globalThis.__tap) return globalThis.__tap(el); el.classList.add('pressed'); await s.wait(130); el.classList.remove('pressed'); f(el); await s.wait(330); };
    return el;
  };
  // axes and curves
  s.graph = ({ x: [x0, x1], y: [y0, y1], box: [l, t, w, h], axes = true, grid = 0, gridY = grid, to = under }) => {
    const X = x => l + (x - x0) / (x1 - x0) * w, Y = y => t + h - (y - y0) / (y1 - y0) * h, clip = `c${Math.random().toString(36).slice(2, 8)}`;
    draw('rect', { x: l - .5, y: t - .5, width: w + 1, height: h + 1 }, draw('clipPath', { id: clip }, draw('defs', {}, svg)));
    if (grid) { for (let i = Math.ceil(x0 / grid) * grid; i <= x1 + 1e-9; i += grid) s.line(X(i), t, X(i), t + h, 'mist', .35, {}, to); for (let j = Math.ceil(y0 / gridY) * gridY; j <= y1 + 1e-9; j += gridY) s.line(l, Y(j), l + w, Y(j), 'mist', .35, {}, to); }
    if (axes) { const ax = clamp(0, x0, x1), ay = clamp(0, y0, y1); s.line(l, Y(ay), l + w, Y(ay), 'ink', .55, {}, to); s.line(X(ax), t, X(ax), t + h, 'ink', .55, {}, to); }
    const pathOf = (f, a = x0, b = x1, n = 140) => { let d = '', pen = false; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = f(x); if (!isFinite(y)) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${X(x).toFixed(2)} ${clamp(Y(y), t - 400, t + h + 400).toFixed(2)}`; pen = true; } return d; };
    return { X, Y, x: px => x0 + (px - l) / w * (x1 - x0), y: py => y0 + (t + h - py) / h * (y1 - y0), clip,
      plot(f, a = {}, layer = main) { const e = s.path(f ? pathOf(f, a.from, a.to, a.n) : '', { stroke: 'ink', w: 1.1, 'clip-path': `url(#${clip})`, ...a, from: undefined, to: undefined, n: undefined }, layer); e.re = (g, p, q, n) => e.setAttribute('d', pathOf(g, p, q, n)); return e; },
      area(f, a, b, fill, layer = main) { const e = s.path('', { fill, 'clip-path': `url(#${clip})` }, layer); e.re = (g, p, q) => e.setAttribute('d', q - p > 1e-6 || p - q > 1e-6 ? `M${X(p)} ${Y(0)}${pathOf(g, p, q).replace('M', 'L')}L${X(q)} ${Y(0)}Z` : ''); if (f) e.re(f, a, b); return e; } };
  };
  return s;
}
