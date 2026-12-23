// play.js — the table where you prove something.
// Solid tiles are facts you have. The hollow tile is what you want.
// Pick up a tile (drag it, or tap it) and everything it can do lights up.
import { el, render, token, Palette } from './term.js';
import { picture } from './pics.js';
import { play, visible, targets, isOpenable, Blocked } from '../engine.js';
import { start, runScript, lines, labels, parseHere } from '../script.js';
import { road, nextMove } from '../hints.js';
import { counterexample } from '../model.js';
import { Nat, Prop, tyEq, op } from '../kernel.js';
import { toText } from '../syntax.js';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOOL = {
  algebra: ['Algebra', '='], contra: ['Suppose not', '¬'], split: ['True or false', '?'], induction: ['Dominoes', '▮▮▮'], strong: ['Strong dominoes', '▮▮▮'],
  rework: ['Rewrite as', '≡'], claim: ['Side step', '+'],
};
// the tools a level puts in reach: what its own solution uses, and what it names
export function reach(level) {
  const tools = new Set(), shelf = new Set(level.tools ?? []);
  for (const l of lines(level.script)) {
    const [w, a] = l.replace('<- ', '').split(/\s+/), last = l.match(/ to (\w+)$/)?.[1];
    if (w === 'induct') tools.add('induction'); else if (TOOL[w]) tools.add(w);
    if (['use', 'rw', 'special', 'feed'].includes(w) && a[0] !== '$') shelf.add(a);
    if (w === 'feed' && last) shelf.add(last);
  }
  for (const t of [...shelf]) if (TOOL[t] || t === 'induction_next' || t === 'strong_induction' || t === 'induction') { shelf.delete(t); if (TOOL[t] && t !== 'induction') tools.add(t); }
  return { tools: [...tools], shelf: [...shelf] };
}

export function table(level, { lib, names, onDone, onLeave, moves, auto }) {
  const root = el('main', 'play'), { tools, shelf } = reach(level);
  let hist = [start(lib, level)], sel = null, lit = [], path = null, asking = null, timer = 0, playing = false, speed = 1, told = false;
  const pos = () => hist.at(-1), palette = new Palette();
  for (const v of pos().goals[0].vars) palette.of(v.label);
  const tint = l => palette.of(l);
  const ways = () => (path ??= road(lib, level));

  // ── fixed parts ──
  const pic = picture(level.pic ?? { k: 'hand' }, { colour: n => (palette.map.has(n) ? tint(n) : null) });
  const say = el('p', 'say', level.say ?? ''), note = el('p', 'note'), board = el('div', 'board'), shelfEl = el('div', 'shelf'), panel = el('div', 'panel');
  note.setAttribute('role', 'status');
  const btn = (t, f, cls = '', label) => { const b = el('button', cls, t); b.type = 'button'; b.onclick = f; if (label) b.setAttribute('aria-label', label); return b; };
  const undo = btn('Undo', () => { halt(); if (hist.length > 1) { hist.pop(); fresh(); } }, 'quiet');
  const hint = btn('Hint', () => { halt(); showHint(); }, 'quiet');
  const show = btn('Show me', () => (playing ? halt() : run()), 'quiet');
  const bar = el('div', 'bar', undo, hint, show);
  root.append(el('section', 'see', el('h1', '', level.name), say, pic.el), el('section', 'do', board, note, panel, shelfEl, bar));

  const opts = g => ({ label: labels(g), palette, full: !!level.parens });
  const tile = (kind, id, term, g) => {
    const t = el('div', `tile ${kind}`, render(term, opts(g)));
    t.dataset.id = id; t.tabIndex = 0; t.setAttribute('role', 'button');
    t.setAttribute('aria-label', `${kind === 'goal' ? 'Wanted' : 'Known'}: ${toText(term, { label: labels(g) })}`);
    return t;
  };

  function draw(from) {
    const p = pos(), g = p.goal();
    board.replaceChildren(); shelfEl.replaceChildren(); panel.replaceChildren(); asking = null;
    undo.disabled = hist.length < 2;
    if (!g) return;
    const facts = el('div', 'facts', ...visible(g).map(h => tile('fact', h.id, h.prop, g)));
    const goal = tile('goal', 'goal', g.goal, g);
    if (!visible(g).length) facts.classList.add('none');
    const rest = p.goals.length - 1;
    board.append(facts, goal);
    if (rest) { const r = el('div', 'rest', ...p.goals.slice(1, 9).map(() => el('i'))); r.title = `${rest} more to prove after this one`; r.setAttribute('aria-label', r.title); board.append(r); }
    for (const t of tools) {
      const b = btn('', () => tool(t), 'tool', TOOL[t][0]); b.append(el('b', '', TOOL[t][1]), TOOL[t][0]); b.dataset.tool = t;
      if (t === 'algebra' && !op(g.goal, '=')) b.disabled = true;
      if ((t === 'induction' || t === 'strong') && !g.vars.some(v => tyEq(v.ty, Nat))) b.disabled = true;
      shelfEl.append(b);
    }
    for (const n of shelf) {
      const f = lib.theory.fact(n); if (!f) continue;
      const c = el('div', 'card', render(strip(f.prop), { palette: new Mono(), full: /assoc|add_swap/.test(n) })); c.dataset.id = n; c.tabIndex = 0; c.setAttribute('role', 'button');
      c.setAttribute('aria-label', `${names.get(n) ?? 'Rule'}: ${toText(f.prop)}`); if (names.get(n)) c.title = names.get(n);
      shelfEl.append(c);
    }
    if (from && !calm()) for (const e of board.querySelectorAll('.tile')) {
      const id = e.dataset.id, h = g.hyps.find(h => h.id === id);
      const old = from.get(id) ?? (h?.from && from.get(h.from[0])) ?? (id === 'goal' ? from.get('goal') : null);
      if (!old) { e.animate([{ transform: 'scale(.6)' }, { transform: 'none' }], { duration: 180 }); continue; }
      const r = e.getBoundingClientRect(), dx = old.left - r.left, dy = old.top - r.top;
      if (Math.abs(dx) + Math.abs(dy) > 2) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    // is there any way to win from here?
    note.replaceChildren();
    const cx = counterexample(g);
    if (cx && hist.length > 1) {
      note.append('No way through from here. ');
      if (cx.length) note.append('Look: ', ...cx.flatMap(v => [token(v.label, v.ty, tint(v.label)), ` ${v.value === true ? 'true' : v.value === false ? 'false' : v.value} `]));
      note.append(btn('Step back', () => undo.click(), 'link'));
    }
  }
  const rects = () => new Map([...board.querySelectorAll('.tile')].map(e => [e.dataset.id, e.getBoundingClientRect()]));
  function fresh(from) { sel = null; lit = []; draw(from); if (pos().done) finish(); }
  function go(move) {
    let r;
    try { r = play(pos(), { goal: pos().goal()?.id, ...move }); } catch (e) {
      if (!(e instanceof Blocked)) throw e;
      nope(e.message.replace(/: §$/, '.')); return false;
    }
    if (r.ask) { ask(r.ask, move); return false; }
    const from = rects(); hist.push(r); fresh(from); return true;
  }
  function nope(why) {
    drop(); note.textContent = why;
    if (!calm()) board.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 220);
  }

  // ── picking up and putting down ──
  function pick(id) {
    drop();
    if (id === 'goal') return go({ m: 'open' });
    sel = id;
    const src = root.querySelector(`[data-id="${CSS.escape(id)}"]`); src?.classList.add('held');
    lit = targets(pos(), id, { shelf, grow: !!level.parens && level.id !== 'add_assoc' && level.id !== 'add_swap' && level.id !== 'mul_assoc' });
    for (const t of lit) mark(t);
    const g = pos().goal(), h = g.hyps.find(h => h.id === id);
    if (h && isOpenable(lib.theory, h.prop) || (h && op(h.prop, '='))) {
      const b = btn(op(h.prop, '=') ? 'Turn round' : 'Open', e => { e.stopPropagation(); go({ m: 'openFact', on: id }); }, 'open');
      src.append(b);
    } else if (!h && src && (level.script.includes(`special ${id} `) || !lit.length) && op(lib.theory.fact(id).prop, '∀')) src.append(btn('Pick one case', e => { e.stopPropagation(); go({ m: 'special', from: id }); }, 'open'));
    if (!lit.length && !src?.querySelector('.open')) note.textContent = 'This one has nothing to do right now.';
  }
  const spot = t => { const box = root.querySelector(`[data-id="${CSS.escape(t.on)}"]`); return t.at === undefined ? box : box?.querySelector(`[data-path="${t.at}"]`); };
  function mark(t) { const e = spot(t); if (e) { e.classList.add('lit'); (e._to ??= []).push(t); } }
  function drop() { sel = null; for (const e of root.querySelectorAll('.lit,.held,.near')) { e.classList.remove('lit', 'held', 'near'); delete e._to; } root.querySelectorAll('.open').forEach(b => b.remove()); lit = []; note.replaceChildren(); }
  const aim = e => { while (e && e !== root) { if (e._to?.length) return e; e = e.parentElement; } return null; };
  function land(e) {
    const t = e._to[0]; drop();
    if (t.ask) return ask(t.ask, t.move);
    return go(t.move);
  }
  let down = null, ghost = null;
  root.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('button,input,.see')) return;
    const t = e.target.closest('[data-id]');
    down = { x: e.clientX, y: e.clientY, id: t?.dataset.id, el: t, over: aim(e.target) };
  });
  const move = e => {
    if (!down || down.id === undefined || down.id === 'goal') return;
    if (!ghost) {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7) return;
      halt(); pick(down.id);
      ghost = down.el.cloneNode(true); ghost.querySelector('.open')?.remove(); ghost.className = `${down.el.className} ghost`; ghost.style.width = `${down.el.offsetWidth}px`; document.body.append(ghost);
      down.dx = down.x - down.el.getBoundingClientRect().left; down.dy = down.y - down.el.getBoundingClientRect().top;
    }
    e.preventDefault();
    ghost.style.transform = `translate(${e.clientX - down.dx}px,${e.clientY - down.dy}px)`;
    root.querySelector('.near')?.classList.remove('near');
    nearest(e.clientX, e.clientY)?.classList.add('near');
  };
  const nearest = (x, y) => {
    const hit = aim(document.elementFromPoint(x, y)); if (hit) return hit;
    let best = null, d = 46;
    for (const e of root.querySelectorAll('.lit')) { const r = e.getBoundingClientRect(), q = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (q < d) { d = q; best = e; } }
    return best;
  };
  const up = e => {
    if (!down) return;
    const d = down; down = null;
    if (ghost) { ghost.remove(); ghost = null; const n = nearest(e.clientX, e.clientY); if (n) land(n); else { drop(); note.textContent = 'Drop it on something that lights up.'; } return; }
    if (e.type === 'pointercancel') return;
    halt();
    if (sel && d.over) return land(d.over);
    if (d.id === undefined) return drop();
    if (sel === d.id) return drop();
    pick(d.id);
  };
  const touch = e => { if (ghost) e.preventDefault(); };
  addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('touchmove', touch, { passive: false });
  const key = e => {
    if (e.target.closest?.('input')) return;
    if (e.key === 'Escape') return drop();
    if ((e.key === 'z' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); return undo.click(); }
    const t = e.target.closest?.('[data-id]');
    if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); halt(); if (sel && t._to?.length) return land(t); if (sel && sel !== t.dataset.id) { const inner = t.querySelector('.lit'); if (inner) return land(inner); } pick(t.dataset.id); board.querySelector('.lit')?.focus?.(); }
  };
  addEventListener('keydown', key);

  // ── tools and questions ──
  function tool(t) {
    halt(); drop();
    const g = pos().goal();
    if (t === 'algebra' || t === 'contra') return go({ m: t });
    if (t === 'induction' || t === 'strong') {
      const by = t === 'strong' ? 'strong_induction' : level.plusOne ? 'induction_next' : 'induction', ns = g.vars.filter(v => tyEq(v.ty, Nat));
      if (ns.length === 1) return go({ m: 'induct', on: ns[0].name, by });
      const n = nextMove(ways(), pos());
      return choose('On which number?', ns.map(v => [token(v.label, v.ty, tint(v.label)), () => go({ m: 'induct', on: v.name, by }), n?.m === 'induct' && n.on === v.name]));
    }
    if (t === 'split' || t === 'claim') return ask({ ty: Prop, why: t }, null, x => go(t === 'split' ? { m: 'split', on: x } : { m: 'claim', prop: x }));
    if (t === 'rework') {
      note.textContent = 'Tap the piece you want to write another way.';
      for (const box of board.querySelectorAll('.tile')) for (const e of box.querySelectorAll('.b')) {
        const to = box.dataset.id, at = e.dataset.path, piece = pieceOf(g, to, at);
        if (piece && e.querySelector('.o')) { e.classList.add('lit'); e._to = [{ move: { m: 'rework', to, at }, ask: { ty: piece, why: 'rework' } }]; }
      }
      sel = 'rework';
    }
  }
  const pieceOf = (g, to, at) => { let t = to === 'goal' ? g.goal : g.hyps.find(h => h.id === to).prop; for (const c of at) t = c === 'f' ? t.f : c === 'x' ? t.x : t.body; const loose = (t, j) => (t.k === 'bv' ? t.i >= j : t.k === 'app' ? loose(t.f, j) || loose(t.x, j) : t.k === 'lam' && loose(t.body, j + 1)); if (loose(t, 0)) return null; let h = t; while (h.k === 'app') h = h.f; return ['+', '*', '^', '+ᴿ', '*ᴿ', '^ᴿ'].includes(h.name) ? (h.name.endsWith('ᴿ') ? { k: 'base', name: 'R' } : Nat) : null; };
  function choose(q, xs) { panel.replaceChildren(el('p', '', q), el('div', 'keys', ...xs.map(([t, f, best]) => btn(t, f, `key${best ? ' offer' : ''}`)))); }
  function ask(a, mv, done) {
    drop();
    const g = pos().goal();
    if (a.ask === 'side') { const n = nextMove(ways(), pos()); return choose('Which one?', [['L', a.a], ['R', a.b]].map(([side, t]) => [render(t, opts(g)), () => go({ ...mv, side }), n?.side === side])); }
    const Q = { witness: 'Which one? Give an example.', instance: 'Use it for which one?', point: 'Look at which point?', unknown: 'With what?', split: 'Which statement?', claim: 'What would help?', rework: 'Write it as…' };
    const input = el('input'); input.type = 'text'; input.autocomplete = 'off'; input.spellcheck = false; input.setAttribute('aria-label', Q[a.why] ?? 'What?');
    const prev = el('span', 'prev'), okb = btn('OK', () => submit(), 'solid');
    const read = () => { try { return parseHere(pos(), g, input.value, a.ty.k === 'tv' && a.ty.name[0] === '?' ? null : a.ty); } catch (e) { return e; } };
    const see = () => { const t = input.value.trim() ? read() : null; okb.disabled = !t || t instanceof Error; prev.replaceChildren(t && !(t instanceof Error) ? render(t, opts(g)) : t ? el('small', '', t.message) : ''); };
    const submit = given => { const t = given ?? read(); if (t instanceof Error) return; if (done) return done(t); if (a.why === 'rework') return go({ ...mv, as: t }); if (a.why === 'unknown') return go({ ...mv, picks: { ...(mv.picks ?? {}), [a.hint ?? '?']: t } }); return go({ ...mv, with: t }); };
    const put = s => { input.setRangeText(s, input.selectionStart ?? input.value.length, input.selectionEnd ?? input.value.length, 'end'); input.focus({ preventScroll: true }); see(); };
    const live = g.vars.filter(v => v.keep || board.textContent.includes(v.label[0]));
    const nums = a.ty.name === 'Nat' || a.ty.name === 'R', keys = [...live.map(v => [token(v.label, v.ty, tint(v.label)), v.label])];
    if (nums) keys.push(...['0', '1', '2'].map(d => [d, d]), ['+', ' + '], ['×', ' × '], ['(', '('], [')', ')']);
    if (a.ty.name === 'Prop') keys.push(...['¬', ' = ', ' ∧ ', ' ∨ ', ' → '].map(o => [o.trim(), o]));
    // the next step on a road that works is offered as one of the choices, so nobody has to type
    const n = nextMove(ways(), pos()), good = n && (a.why === 'rework' ? n.as : a.why === 'split' ? n.m === 'split' && n.on : a.why === 'claim' ? n.prop : a.why === 'unknown' ? Object.values(n.picks ?? {})[0] : n.with);
    const offer = good && good.k ? btn(render(good, opts(g)), () => submit(good), 'key offer', `Try ${toText(good, { label: labels(g) })}`) : null;
    input.oninput = see; input.onkeydown = e => { if (e.key === 'Enter' && !okb.disabled) submit(); if (e.key === 'Escape') draw(); };
    panel.replaceChildren(el('p', '', Q[a.why] ?? 'What?'), el('div', 'keys', ...keys.map(([t, s]) => btn(t, () => put(s), 'key'))), el('div', 'line', input, okb, btn('Cancel', () => draw(), 'quiet')), prev, offer ? el('div', 'keys', el('small', '', 'Try'), offer) : '');
    see(); asking = a; if (matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true });
  }

  // ── help ──
  function showHint() {
    drop();
    const m = nextMove(ways(), pos());
    if (!m) { note.replaceChildren('You’re off the path I know. That can still work. ', btn('Back to the path', () => { while (hist.length > 1 && !nextMove(ways(), pos())) hist.pop(); fresh(); }, 'link')); return; }
    glow(m);
  }
  function glow(m) {
    const id = m.from ?? (m.m === 'openFact' ? m.on : m.m === 'open' ? 'goal' : null);
    if (id) root.querySelector(`[data-id="${CSS.escape(id)}"]`)?.classList.add('held');
    const t = { induct: m.by === 'strong_induction' ? 'strong' : 'induction' }[m.m] ?? m.m;
    root.querySelector(`[data-tool="${t}"]`)?.classList.add('held');
    const to = m.m === 'use' ? 'goal' : m.to; if (!to) return id && m.m === 'openFact' ? 0 : 0;
    const box = root.querySelector(`[data-id="${CSS.escape(to)}"]`);
    (m.at !== undefined ? box?.querySelector(`[data-path="${m.at}"]`) : box)?.classList.add('near');
  }
  function halt() { playing = false; clearTimeout(timer); show.textContent = 'Show me'; }
  function run() {
    told = true; playing = true; show.textContent = 'Pause';
    const tick = () => {
      if (!playing) return;
      let m = nextMove(ways(), pos());
      if (!m) { hist = [hist[0]]; fresh(); m = nextMove(ways(), pos()); }
      drop(); glow(m);
      timer = setTimeout(() => {
        if (!playing) return;
        const from = rects(); hist.push(play(pos(), m)); fresh(from);
        if (pos().done) return;
        timer = setTimeout(tick, 420 / speed);
      }, 780 / speed);
    };
    tick();
  }
  function finish() {
    halt();
    const p = pos();
    root.classList.add('done');
    board.replaceChildren(el('div', 'tile won', render(strip(p.prop), { palette, full: !!level.parens }), el('span', 'qed', '∎')));
    note.replaceChildren(); panel.replaceChildren(); shelfEl.replaceChildren();
    if (!calm()) board.firstChild.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.02)' }, { transform: 'none' }], 380);
    pic.run();
    onDone({ pos: p, told, end: root.querySelector('.do'), bar });
  }

  draw();
  if (moves) { try { for (const m of moves) hist.push(play(pos(), m)); fresh(); } catch { hist = [hist[0]]; draw(); } }
  if (auto) timer = setTimeout(run, 700); else timer = setTimeout(() => pic.run(), 500);
  return { el: root, stop() { halt(); pic.stop(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('touchmove', touch); removeEventListener('keydown', key); ghost?.remove(); onLeave?.(); } };
}
// drop the leading “for every a, b…”: on a card it goes without saying
export function strip(t) {
  let q;
  while ((q = op(t, '∀')) && q[0].k === 'lam') { const l = q[0]; t = open(l.body, { k: 'var', name: l.hint ?? 'x', ty: l.ty }, 0); }
  return t;
}
const open = (t, v, j) => (t.k === 'bv' ? (t.i === j ? v : t.i > j ? { k: 'bv', i: t.i - 1 } : t) : t.k === 'app' ? { ...t, f: open(t.f, v, j), x: open(t.x, v, j) } : t.k === 'lam' ? { ...t, body: open(t.body, v, j + 1) } : t);
class Mono extends Palette { of() { return 'ink'; } }
void runScript;
