// home.js: the first screen, what it is, and the path through every lesson.
import { el, link, button, words } from './dom.js';
import { makeStage, reduced, range, clamp, mix, num } from './stage.js';
import { tiles } from './lessons/kit.js';

const HOME = 'https://amogh-code.github.io/';
const quiet = { done() {}, note() {}, say() {}, touch() {}, pick() {}, pad() {}, slider() {}, button() {}, clear() {} };
const top = right => el('header', 'top', link('#/', 'brand', 'Proof universe'), right);
const minutes = lessons => Math.round(lessons.reduce((a, l) => a + l.steps.length, 0) * 1.1 / 60 * 2) / 2;

export function home({ chapters, lessons, saved, emblem }) {
  const next = lessons.find(l => !saved.done.includes(l.id)) ?? lessons[0], begun = saved.done.length > 0 || saved.last, to = saved.last && !saved.done.includes(saved.last) ? lessons.find(l => l.id === saved.last) ?? next : next;
  const go = () => link(`#/${to.id}`, 'main', begun ? `Carry on: ${to.name}` : 'Start');
  const steps = lessons.reduce((a, l) => a + l.steps.length, 0), hrs = minutes(lessons), stages = [];
  const toy = el('div', 'toy'), h = el('h1', '', 'Pull the corner.'), under = el('p', 'under', 'Maths you do with your hands, from counting to the edge of what anyone knows.');
  const hero = el('section', 'hero', el('div', 'lead', h, under, el('div', 'acts', go(), link('#/path', 'quiet', `All ${lessons.length} lessons`)),
    el('ul', 'facts', el('li', '', el('b', '', lessons.length), ' lessons'), el('li', '', el('b', '', hrs), ' hours, about'), el('li', '', el('b', '', '0'), ' sign-ups'))), toy);

  // a guess, then the answer drawn on the road
  const road = el('div', 'road'), guess = el('div', 'picks'), reply = el('p', 'reply');
  const marks = ['ten', 'pythagoras', 'zoom', 'grids', 'mystery'].map(id => lessons.find(l => l.id === id)), labels = ['Counting', 'School', 'Calculus', 'University', 'Unsolved'];
  road.append(...marks.map((l, i) => { const e = el('div', 'stop'); e.innerHTML = `<i>${emblem(l)}</i>`; e.append(el('span', '', labels[i])); return e; }));
  guess.style.setProperty('--n', 3); let asked = false;
  ['School maths', 'Calculus', 'Unsolved maths'].forEach((t, i) => guess.append(button(t, e => { if (asked) return; asked = true; e.currentTarget.classList.add(i === 2 ? 'yes' : 'on'); [...road.children].forEach((s, k) => setTimeout(() => s.classList.add('lit'), 180 * k)); setTimeout(() => { reply.textContent = i === 2 ? 'All the way. You finish at a question nobody alive can answer.' : 'Further. You finish at a question nobody alive can answer.'; reply.classList.add('in'); }, reduced() ? 0 : 1000); }, 'opt long')));
  const what = el('section', 'what', el('h2', '', 'How far can you get in one afternoon?'), guess, road, reply);

  const take = el('section', 'take', el('h2', '', 'You were never bad at maths. You were shown the symbols before the thing.'), el('p', '', 'So here the thing comes first. You hold it, move it and break it. The symbols come after, when you already know what they mean.'));

  const demo = (t, f) => { const box = el('div', 'mini'); stages.push([box, f]); return el('figure', '', box, el('figcaption', '', t)); };
  const how = el('section', 'how', el('h2', '', 'Three things happen, over and over'), el('div', 'three', demo('You move something, before anyone explains it.', demoMove), demo('You try an answer, and the picture acts it out.', demoTry), demo('It clicks. Then one line gives it a name.', demoName)));

  const fold = (t, ...k) => { const d = el('details', '', el('summary', '', t), ...k); return d; };
  const good = el('section', 'good', el('h2', '', 'Good to know'), el('div', 'folds',
    fold('Do I need to remember any maths?', el('p', '', 'No. The first lesson starts with coloured dots. If you know the early parts, jump in anywhere: nothing is locked.')),
    fold('What if I get stuck?', el('p', '', '“Show me” is on every step and moves the pieces for you. There are no marks, timers, streaks or red crosses.')),
    fold('Will I know all of maths afterwards?', el('p', '', `No, and be wary of anyone who says so. You will have done ${steps} small things with your hands and seen why the big ideas are true. Fluency takes practice this doesn’t give you. The ${hrs} hours is an estimate; nobody has been timed yet.`)),
    fold('Does it work without internet?', el('p', '', 'After the first visit, yes. On a phone, use “Add to Home Screen” and it opens like an app.')),
    fold('Is there a harder version?', el('p', '', 'Yes. The proof table has 91 puzzles where you build the actual proofs, up to Gödel, and two independent checkers verify every move.'), link('proofs/', 'quiet', 'Open the proof table')),
    fold('Where do the ideas come from?', el('p', '', 'Trying a problem before being taught it helps people understand more, in a review of 53 studies by Sinha and Kapur (2021). The look follows Oliver Byrne, who printed Euclid in 1847 with coloured shapes in place of letters.'), link('https://github.com/amogh-code/proof-universe', 'quiet', 'Read the code'))));
  const know = el('now-you-know', 'know', ...['Red and yellow always fill blue. That is Pythagoras.', 'A times table is a rectangle you can cut up.', 'Nobody knows where the primes will land next.'].map(t => el('p', '', t)));
  const root = el('div', 'page', top(link('#/path', 'quiet', 'Lessons')), el('main', '', hero, what, take, how, good, el('section', 'last', know, go())), foot());
  let main = null, minis = [], io = null;
  return { el: root,
    start() {
      main = makeStage(toy, quiet); pythag(main, () => { h.textContent = 'Red and yellow always fill blue.'; under.textContent = 'That is Pythagoras, and you just saw it instead of being told. The rest of maths can feel like this too.'; if (!reduced()) for (const e of [h, under]) e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
      io = new IntersectionObserver(es => es.forEach(e => { const k = stages.findIndex(q => q[0] === e.target); if (e.isIntersecting && !minis[k]) { const s = minis[k] = makeStage(e.target, quiet); stages[k][1](s); } else if (!e.isIntersecting && minis[k]) { minis[k].destroy(); minis[k] = null; } }), { threshold: .25 });
      stages.forEach(([b]) => io.observe(b));
    },
    stop() { main?.destroy(); minis.forEach(s => s?.destroy()); io?.disconnect(); } };
}

// Byrne's cover: the two small squares always fill the big one
function pythag(s, told) {
  const k = Math.min(s.W / 100, s.H / 112), a = s.g(), R = 21 * k, O = [0, -4 * k], A = [-R, O[1]], B = [R, O[1]], sq = ['red', 'yellow', 'blue'].map(c => s.path('', { fill: c }, a)), tri = s.path('', { fill: 'ink' }, a), sh = c => `M${c.map(p => p.map(v => v.toFixed(2)).join(' ')).join('L')}Z`;
  const v = s.val(2.15, { k: 260, d: 15 }), P = q => [O[0] + R * Math.cos(q), O[1] - R * Math.sin(q)], out = (p, q) => { const d = [q[0] - p[0], q[1] - p[1]], n = [d[1], -d[0]]; return sh([p, q, [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]]); };
  const y = O[1] + 2 * R + 7 * k, w = 2 * R * 1.55, h = 4.6 * k, r1 = s.rect(-w / 2, y, 0, h, 'red'), r2 = s.rect(0, y, 0, h, 'yellow'); s.rect(-w / 2, y + h + .8 * k, w, h, 'blue'); let lo = 9, hi = 0, once = false;
  const kn = s.hold({ x: P(2.15)[0], y: P(2.15)[1], r: 4.2 * Math.max(1, k * .9), label: 'Corner of the triangle', step: [4, 0], stiff: 300, fix(x, yy) { let q = Math.atan2(O[1] - yy, x - O[0]); if (q < -Math.PI / 2) q += 2 * Math.PI; q = clamp(q, .3, Math.PI - .3); lo = Math.min(lo, q); hi = Math.max(hi, q); v.to(q); if (hi - lo > .55 && !once) { once = true; told(); } return P(q); } });
  s.frame(() => { const p = P(clamp(v.v, .2, Math.PI - .2)); kn.el.setAttribute('transform', `translate(${p.map(q => q.toFixed(2)).join(' ')})`); sq[0].set({ d: out(A, p) }); sq[1].set({ d: out(p, B) }); sq[2].set({ d: out(B, A) }); tri.set({ d: sh([A, p, B]) }); const L = ((p[0] - A[0]) ** 2 + (p[1] - A[1]) ** 2) / (4 * R * R); r1.set({ width: w * L }); r2.set({ x: -w / 2 + w * L, width: w * (1 - L) }); });
  s.svg.classList.add('alive');
}
const hand = s => { const g = s.g(s.over); s.disc(0, 0, 4.4, 'ink', { stroke: 'paper', w: .8 }, g); s.disc(0, 0, 1.5, 'paper', {}, g); return (x, y) => g.set({ transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})` }); };
async function demoMove(s) { const u = 13, x = -39, y = -32, g = tiles(s, { x, y, u, fill: 'blue' }), t = s.text(0, 42, '', 10), h = hand(s); s.path(range(7, i => `M${x + i * u} ${y}v${5 * u}`).join('') + range(6, j => `M${x} ${y + j * u}h${6 * u}`).join(''), { stroke: 'mist', w: .5 }, s.under); const go = (a, b) => { const c = Math.round(a), d = Math.round(b); g.size(c, d); t.set({ text: `${d} × ${c} = ${c * d}` }); h(x + a * u, y + b * u); }; go(2, 2); for (;;) { await s.wait(900); await s.tween(1300, q => go(mix(2, 5, q), mix(2, 4, q))); await s.wait(1500); await s.tween(900, q => go(mix(5, 2, q), mix(4, 2, q))); if (reduced()) return go(5, 4); } }
async function demoTry(s) {
  const tilt = s.val(0, { k: 60, d: 7 }), arm = 31, top = -30, bar = s.line(-arm, top, arm, top, 'ink', 2.4), pans = [-1, 1].map(() => { const g = s.g(); s.path('M0 0L-14 34M0 0L14 34', { stroke: 'ink', w: .6 }, g); s.path('M-16 34H16Q12 41 0 41T-16 34Z', { fill: 'ink' }, g); return g; }); s.path(`M-7 38L0 ${top}L7 38Z`, { fill: 'ink' }, s.under); s.rect(-9, 21, 18, 12.6, 'yellow', { stroke: 'ink', w: .8 }, pans[0]); const n = s.text(0, 30.4, '?', 9, {}, pans[0]); [[-6, 30.6], [0, 30.6], [6, 30.6], [-3, 24.8], [3, 24.8]].forEach(p => s.disc(...p, 2.9, 'blue', {}, pans[1])); const op = ['3', '5', '8'].map((t, i) => { const g = s.g(); const r = s.rect(-30 + i * 21, 36, 18, 11, 'paper', { stroke: 'ink', w: .9 }, g), x = s.text(-21 + i * 21, 44.4, t, 8, {}, g); return on => { r.set({ fill: on ? 'ink' : 'paper' }); x.set({ fill: on ? 'paper' : 'ink' }); }; });
  s.frame(() => { const a = tilt.v; bar.set({ x1: -arm * Math.cos(a), y1: top - arm * Math.sin(a), x2: arm * Math.cos(a), y2: top + arm * Math.sin(a) }); pans.forEach((p, i) => { const k = i ? 1 : -1; p.set({ transform: `translate(${k * arm * Math.cos(a)} ${top + k * arm * Math.sin(a)})` }); }); }); for (;;) for (const [i, v, d] of [[2, '8', -.2], [0, '3', .16], [1, '5', 0]]) { op.forEach((f, k) => f(k === i)); n.set({ text: v }); tilt.to(d); await s.wait(i === 1 ? 2200 : 1400); if (reduced() && i === 1) return; }
}
async function demoName(s) { const R = 30, c = s.disc(0, -12, R, 'none', { stroke: 'ink', w: 1.2 }), a = s.path('', { stroke: 'blue', w: 2 }), y = s.path('', { fill: 'yellow' }, s.under), h = hand(s), t = s.text(0, 40, 'always 90°', 9, { words: true }), P = q => [R * Math.cos(q), -12 - R * Math.sin(q)]; void c; s.line(-R, -12, R, -12, 'ink', 1.2); const go = q => { const p = P(q), u = [[-R - p[0], -12 - p[1]], [R - p[0], -12 - p[1]]].map(d => { const L = Math.hypot(...d); return [d[0] / L * 8, d[1] / L * 8]; }); a.set({ d: `M${-R} -12L${p.join(' ')}L${R} -12` }); y.set({ d: `M${p.join(' ')}l${u[0].join(' ')}l${u[1].join(' ')}L${p[0] + u[1][0]} ${p[1] + u[1][1]}Z` }); h(...p); }; t.set({ opacity: 0 }); go(2.4); for (;;) { await s.wait(600); await s.tween(1500, q => go(mix(2.4, .8, q))); await s.tween(300, q => t.set({ opacity: q })); if (reduced()) return; await s.wait(2100); await s.tween(300, q => t.set({ opacity: 1 - q })); await s.tween(1200, q => go(mix(.8, 2.4, q))); } }
const foot = () => el('footer', '', link('proofs/', '', 'The proof table'), link('https://github.com/amogh-code/proof-universe', '', 'Code'), link(`${HOME}about/?proof-universe`, '', 'How it was made'));

export function path({ chapters, lessons, saved, emblem }) {
  const done = new Set(saved.done), next = lessons.find(l => l.id === saved.last && !done.has(l.id)) ?? lessons.find(l => !done.has(l.id)), map = el('div', 'map'), line = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), tilesOf = [];
  line.setAttribute('class', 'thread'); line.setAttribute('aria-hidden', 'true'); map.append(line);
  chapters.forEach((c, i) => { const grid = el('div', 'grid'); for (const l of c.lessons) { const a = link(`#/${l.id}`, `tile c-${l.color}${done.has(l.id) ? ' done' : ''}${next?.id === l.id ? ' next' : ''}`), pic = el('div', 'emblem'); pic.innerHTML = emblem(l); a.append(pic, el('span', 'nm', l.name)); if (done.has(l.id)) { a.append(el('i', 'tick')); a.setAttribute('aria-label', `${l.name}, done`); } grid.append(a); tilesOf.push(a); } map.append(el('section', '', el('h2', '', el('span', '', c.name)), grid)); void i; });
  const n = done.size, root = el('div', 'page', top(link('proofs/', 'quiet', 'Proof table')), el('main', 'pathpage', el('div', 'pathtop', el('h1', '', n === 0 ? 'One line, from counting to the unknown.' : n === lessons.length ? 'You walked the whole line.' : `${n} down, ${lessons.length - n} to go.`), next && link(`#/${next.id}`, 'main', n || saved.last ? `Carry on: ${next.name}` : 'Start at the beginning')), map), foot());
  // the thread: one line through every lesson, turning back at each end
  const lay = () => {
    const w = map.clientWidth, cols = w > 860 ? 5 : w > 560 ? 4 : 3; let k = 0, d = '', x0 = 0, y0 = 0, s0 = 1; const box = map.getBoundingClientRect(); let row = 0;
    const side = new Map(); for (const g of map.querySelectorAll('.grid')) { g.style.setProperty('--cols', cols); [...g.children].forEach((t, i) => { const r = Math.floor(i / cols), c = i % cols; t.style.gridRow = r + 1; t.style.gridColumn = (row + r) % 2 ? cols - c : c + 1; side.set(t, (row + r) % 2 ? -1 : 1); }); row += Math.ceil(g.children.length / cols); }
    for (const t of tilesOf) { const r = t.firstChild.getBoundingClientRect(), x = r.left - box.left + r.width / 2, y = r.top - box.top + r.height / 2; if (!k) d = `M${x} ${y}`; else if (Math.abs(y - y0) < 4) d += `L${x} ${y}`; else { const s = s0, e = s > 0 ? w - 3 : 3; d += `L${e - s * 16} ${y0}Q${e} ${y0} ${e} ${y0 + 16}V${y - 16}Q${e} ${y} ${e - s * 16} ${y}L${x} ${y}`; } x0 = x; y0 = y; s0 = side.get(t); k++; }
    line.setAttribute('width', w); line.setAttribute('height', map.scrollHeight); line.innerHTML = `<path d="${d}" fill="none" stroke="#000" stroke-width="3"/>`;
  };
  let ro = null; return { el: root, start() { lay(); ro = new ResizeObserver(lay); ro.observe(map); if (n || saved.last) map.querySelector('.next')?.scrollIntoView({ block: 'center' }); }, stop() { ro?.disconnect(); } };
}
void words; void num;
