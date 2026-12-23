// engine.js — the moves of the game.
//
// A position is a proof with gaps in it. Every move fills one gap with a piece of
// proof that may contain new, smaller gaps. After every move the kernel re-reads the
// whole proof from the top, so a bug in here can block you, but it can't cheat for you.
import {
  Prop, Nat, Fn, V, A, L, B, C, TV, aeq, beta, bind, op, not, or, and, bot, eq, tyEq, inst, ProofError,
} from './kernel.js';
import { pieceAt, replaceAt, depthAt, hasLoose, pieces, freeNames, freshName, termTy, toText, num, isNum } from './syntax.js';
import { match, matchTy, blank, copy, fill, metasIn, loosen, views, build, isMeta } from './match.js';
import { algebra } from './algebra.js';

export class Blocked extends Error {}              // a move that isn't possible, with a reason to show
const stop = why => { throw new Blocked(why); };

const N1 = Fn(Nat, Nat);
export const succ = t => A(C('S', N1), t);
const hyp = h => ({ r: 'hyp', h });
const thm = (name, ty) => (ty ? { r: 'thm', name, ty } : { r: 'thm', name });
const allE = (p, ...ts) => ts.reduce((p, t) => ({ r: 'allE', p, t }), p);
const have = (h, a, p, q) => ({ r: 'impE', p: { r: 'impI', h, a, p: q }, q: p });
// from l = r get r = l
export const flip = (p, ty, l, r) => ({ r: 'subst', f: L(ty, eq(ty, B(0), l), 'z'), p, q: { r: 'refl', t: l } });

export class Position {
  constructor(theory, prop) {
    this.theory = theory;
    this.prop = prop;
    this.proof = { r: 'hole', id: 'g0', goal: prop };
    this.goals = [{ id: 'g0', vars: [], hyps: [], goal: prop }];
    this.serial = 0;
    this.story = { id: 'g0', move: null, next: [] };     // the same proof, as told to a person
    this.moves = [];
    this.steps = 0;
  }
  clone() { return Object.assign(Object.create(Position.prototype), this); }
  get done() { return this.goals.length === 0; }
  goal(id) { return id ? this.goals.find(g => g.id === id) : this.goals[0]; }
}

// ── helpers that look at a goal ─────────────────────────────────────────────────
export const visible = g => g.hyps.filter(h => !h.used);
const findHyp = (g, id) => g.hyps.find(h => h.id === id) ?? stop('That fact isn’t on the table.');
const headOf = t => { while (t.k === 'app') t = t.f; return t.k === 'con' ? t.name : null; };
const unfoldHead = theory => {
  const once = t => {
    let h = t; const args = [];
    while (h.k === 'app') { args.unshift(h.x); h = h.f; }
    if (h.k !== 'con' || !theory.constant(h.name)?.body) return null;
    return beta(A(loosen2(theory.constant(h.name), h.ty), ...args));
  };
  return t => {
    const u = once(t);
    if (!u) return null;
    // x ∈ A ∪ B says what ∪ says. If A is just a name, there is nothing to open.
    if (headOf(t) === '∈') return t.x.k === 'lam' ? u : headOf(t.x) ? tidy(once(u) ?? u) : null;
    return tidy(u);
  };
};
// (g ∘ f) x is g (f x)
const tidy = t => {
  if (t.k === 'lam') return L(t.ty, tidy(t.body), t.hint);
  if (t.k !== 'app') return t;
  if (t.f.k === 'app' && t.f.f.k === 'app' && t.f.f.f.k === 'con' && t.f.f.f.name === '∘') return beta(A(tidy(t.f.f.x), A(tidy(t.f.x), tidy(t.x))));
  return A(tidy(t.f), tidy(t.x));
};
// a word whose meaning is “there is…”, “…and…” or “…or…” gives that up in the same tap
const insideOf = word => (word && (op(word, '∃') || op(word, '∧') || op(word, '∨')) ? word : null);
// a definition, read at the kind of thing it is used for here
function loosen2(c, ty) {
  const m = {};
  const go = (p, t) => { if (p.k === 'tv') m[p.name] = t; else if (p.k === 'fn') { go(p.a, t.a); go(p.b, t.b); } };
  go(c.ty, ty);
  const sub = ty => ty.k === 'fn' ? Fn(sub(ty.a), sub(ty.b)) : ty.k === 'tv' ? m[ty.name] ?? ty : ty;
  const walk = t => t.k === 'app' ? A(walk(t.f), walk(t.x)) : t.k === 'lam' ? L(sub(t.ty), walk(t.body), t.hint) : t.ty ? { ...t, ty: sub(t.ty) } : t;
  return walk(c.body);
}

// names already in use, as the player sees them
const seen = g => {
  const live = new Set();
  for (const h of visible(g)) freeNames(h.prop, live);
  freeNames(g.goal, live);
  return new Set(g.vars.filter(v => live.has(v.name) || v.keep).map(v => v.label));
};
function newVar(pos, g, hint, ty) {
  const fallback = tyEq(ty, Nat) ? 'n' : tyEq(ty, Prop) ? 'P' : ty.k === 'fn' ? 'A' : 'x';
  const want = hint && !/^[_?]/.test(hint) ? hint : fallback;
  const label = freshName(want, seen(g));
  let name = label;
  while (g.vars.some(v => v.name === name)) name = `${label}·${++pos.serial}`;
  return { name, label, ty };
}

// ── the moves ───────────────────────────────────────────────────────────────────
// Each takes (ctx, …) where ctx = { pos, g, theory, hole, id } and returns
// { node, goals, say } : the piece of proof, the gaps it leaves, and how to tell it.
const M = {};

const ext = (g, more) => ({ vars: g.vars, hyps: g.hyps, goal: g.goal, ...more });
const addHyp = (g, id, prop, from) => [...g.hyps, { id, prop, from }];
// what comes out of a fact takes its place on the table
const swapIn = (hyps, id, ...news) => hyps.flatMap(h => (h.id === id ? [{ ...h, used: true }, ...news] : [h]));
const useUp = (hyps, id) => hyps.map(h => (h.id === id ? { ...h, used: true } : h));

// open the goal: break it into what it is made of
M.open = (c, { side, with: t } = {}) => {
  const { g } = c, whole = g.goal, word = unfoldHead(c.theory)(whole), inside = insideOf(word), s = inside ?? whole;
  const node = n => (inside ? { r: 'conv', a: whole, p: n } : n);
  let q;
  if ((q = op(s, '→'))) {
    const h = c.id();
    return { node: { r: 'impI', h, a: q[0], p: c.hole() }, goals: [ext(g, { hyps: addHyp(g, h, q[0], ['goal', 'fx']), goal: q[1], came: ['goal', 'x'] })], say: { k: 'assume', prop: q[0], goal: q[1] } };
  }
  if ((q = op(s, '¬'))) {
    const h = c.id();
    return { node: { r: 'notI', h, a: q[0], p: c.hole() }, goals: [ext(g, { hyps: addHyp(g, h, q[0], ['goal', 'x']), goal: bot })], say: { k: 'suppose', prop: q[0] } };
  }
  if ((q = op(s, '∀'))) {
    const f = q[0], ty = f.k === 'lam' ? f.ty : termTy(f).a, v = newVar(c.pos, g, f.hint, ty);
    return { node: { r: 'allI', x: v.name, ty, hint: f.hint ?? v.label, p: c.hole() }, goals: [ext(g, { vars: [...g.vars, v], goal: beta(A(f, V(v.name, ty))), came: ['goal', 'xb'] })], say: { k: 'let', v } };
  }
  if ((q = op(s, '∧'))) return { node: node({ r: 'andI', p: c.hole(), q: c.hole() }), goals: [ext(g, { goal: q[0], came: ['goal', 'fx'] }), ext(g, { goal: q[1], came: ['goal', 'x'] })], say: { k: 'both', a: q[0], b: q[1] } };
  if ((q = op(s, '↔'))) {
    const h = c.id(), k = c.id();
    return {
      node: { r: 'iffI', p: { r: 'impI', h, a: q[0], p: c.hole() }, q: { r: 'impI', h: k, a: q[1], p: c.hole() } },
      goals: [ext(g, { hyps: addHyp(g, h, q[0], ['goal', 'fx']), goal: q[1], came: ['goal', 'x'] }), ext(g, { hyps: addHyp(g, k, q[1], ['goal', 'x']), goal: q[0], came: ['goal', 'fx'] })],
      say: { k: 'twoWays', a: q[0], b: q[1] },
    };
  }
  if ((q = op(s, '∨'))) {
    if (!side) return { ask: 'side', a: q[0], b: q[1], word: inside && whole };
    const L_ = side === 'L';
    return { node: node(L_ ? { r: 'orL', p: c.hole(), b: q[1] } : { r: 'orR', a: q[0], p: c.hole() }), goals: [ext(g, { goal: q[L_ ? 0 : 1], came: ['goal', L_ ? 'fx' : 'x'] })], say: { k: 'side', prop: q[L_ ? 0 : 1] } };
  }
  if ((q = op(s, '∃'))) {
    const f = lamOf(q[0]);
    if (!t) return { ask: 'term', ty: f.ty, hint: f.hint, body: f, why: 'witness', word: inside && whole };
    return { node: node({ r: 'exI', f, t, p: c.hole() }), goals: [ext(g, { goal: beta(A(f, t)), came: ['goal', 'xb'] })], say: { k: 'take', name: f.hint, t } };
  }
  if (op(s, '⊤') || (s.k === 'con' && s.name === '⊤')) return { node: { r: 'topI' }, goals: [], say: { k: 'trivial' } };
  if ((q = op(s, '='))) {
    const ty = termTy(q[0]);
    if (aeq(q[0], q[1])) return { node: { r: 'refl', t: q[0] }, goals: [], say: { k: 'same' } };
    if (ty.k === 'fn' && tyEq(ty.b, Prop)) {
      // two sets are the same when they have the same members
      const el = C('∈', Fn(ty.a, Fn(ty, Prop))), x = B(0);
      const want = A(C('∀', Fn(Fn(ty.a, Prop), Prop)), L(ty.a, A(C('↔', Fn(Prop, Fn(Prop, Prop))), A(el, x, q[0]), A(el, x, q[1])), 'x'));
      if (!c.theory.has('same_members')) stop('Nothing opens here yet.');
      return { node: { r: 'impE', p: allE(thm('same_members', { U: ty.a }), q[0], q[1]), q: c.hole() }, goals: [ext(g, { goal: want })], say: { k: 'members' } };
    }
    stop('An equation doesn’t open. Change one side until both sides are the same.');
  }
  if (word) return { node: { r: 'conv', a: s, p: c.hole() }, goals: [ext(g, { goal: word })], say: { k: 'means', word: s, prop: word } };
  if (s.k === 'con' && s.name === '⊥') stop('You are looking for a contradiction: two facts that can’t both be true.');
  return stop('There is nothing inside this to open. Look for a fact that gives it to you.');
};
const lamOf = f => (f.k === 'lam' ? f : L(termTy(f).a, A(f, B(0)), null));

// from f = g get f t = g t
const sameAt = ([l, r], t) => eq(termTy(l).b, beta(A(l, t)), beta(A(r, t)));
const atPoint = (p, [l, r], t) => {
  const ty = termTy(l);
  return { r: 'subst', f: L(ty, eq(ty.b, A(l, t), A(B(0), t)), 'z'), p, q: { r: 'refl', t: beta(A(l, t)) } };
};
// open a fact: take out what is inside it
M.openFact = (c, { on, with: t }) => {
  const { g } = c, h = findHyp(g, on), whole = h.prop, word = unfoldHead(c.theory)(whole), inside = insideOf(word), s = inside ?? whole;
  const fact = inside ? { r: 'conv', a: inside, p: hyp(on) } : hyp(on), part = k => (inside ? '' : k);
  let q;
  if ((q = op(s, '∧'))) {
    const a = c.id(), b = c.id();
    const hyps = swapIn(g.hyps, on, { id: a, prop: q[0], from: [on, part('fx')] }, { id: b, prop: q[1], from: [on, part('x')] });
    return { node: have(a, q[0], { r: 'andL', p: fact }, have(b, q[1], { r: 'andR', p: fact }, c.hole())), goals: [ext(g, { hyps })], say: { k: 'gives2', from: s, a: q[0], b: q[1] } };
  }
  if ((q = op(s, '∨'))) {
    const a = c.id();
    const side = (i, p) => ext(g, { hyps: swapIn(g.hyps, on, { id: a, prop: q[i], from: [on, part(p)] }) });
    return { node: { r: 'orE', p: fact, h: a, q: c.hole(), s: c.hole() }, goals: [side(0, 'fx'), side(1, 'x')], say: { k: 'cases', a: q[0], b: q[1] } };
  }
  if ((q = op(s, '∃'))) {
    const f = lamOf(q[0]), v = newVar(c.pos, { ...g, hyps: useUp(g.hyps, on) }, f.hint, f.ty), a = c.id(), prop = beta(A(f, V(v.name, f.ty)));
    return { node: { r: 'exE', p: fact, x: v.name, h: a, q: c.hole() }, goals: [ext(g, { vars: [...g.vars, v], hyps: swapIn(g.hyps, on, { id: a, prop, from: [on, part('xb')] }) })], say: { k: 'pick', v, prop, word: inside && whole } };
  }
  if ((q = op(s, '↔'))) {
    const imp = (a, b) => A(C('→', Fn(Prop, Fn(Prop, Prop))), a, b), a = c.id(), b = c.id();
    const hyps = swapIn(g.hyps, on, { id: a, prop: imp(q[0], q[1]), from: [on, ''] }, { id: b, prop: imp(q[1], q[0]), from: [on, ''] });
    return { node: have(a, imp(q[0], q[1]), { r: 'iffL', p: hyp(on) }, have(b, imp(q[1], q[0]), { r: 'iffR', p: hyp(on) }, c.hole())), goals: [ext(g, { hyps })], say: { k: 'twoArrows', prop: s } };
  }
  if ((q = op(s, '∀'))) {
    const f = lamOf(q[0]);
    if (!t) return { ask: 'term', ty: f.ty, hint: f.hint, body: f, why: 'instance' };
    const a = c.id(), prop = beta(A(f, t));
    return { node: have(a, prop, allE(hyp(on), t), c.hole()), goals: [ext(g, { hyps: addHyp(g, a, prop, [on, 'xb']) })], say: { k: 'instance', name: f.hint, t, prop } };
  }
  if ((q = op(s, '→'))) {
    const a = c.id();
    return {
      node: have(a, q[1], { r: 'impE', p: hyp(on), q: c.hole() }, c.hole()),
      goals: [ext(g, { goal: q[0], came: [on, 'fx'] }), ext(g, { hyps: swapIn(g.hyps, on, { id: a, prop: q[1], from: [on, 'x'] }) })],
      say: { k: 'firstShow', a: q[0], b: q[1] },
    };
  }
  if ((q = op(s, '¬'))) {
    const p = { r: 'notE', p: hyp(on), q: c.hole() };
    return { node: aeq(g.goal, bot) ? p : { r: 'botE', p, a: g.goal }, goals: [ext(g, { goal: q[0], came: [on, 'x'] })], say: { k: 'contradictBy', prop: q[0], not: s } };
  }
  if (s.k === 'con' && s.name === '⊥') return { node: { r: 'botE', p: hyp(on), a: g.goal }, goals: [], say: { k: 'absurd' } };
  if ((q = op(s, '=')) && termTy(q[0]).k === 'fn') {
    // two functions are equal: so they agree at any point you like
    const f = lamOf(q[0]);
    if (!t) return { ask: 'term', ty: f.ty, hint: f.hint ?? 'x', body: L(f.ty, sameAt(q, B(0)), f.hint), why: 'point' };
    const a = c.id(), prop = sameAt(q, t);
    return { node: have(a, prop, atPoint(hyp(on), q, t), c.hole()), goals: [ext(g, { hyps: addHyp(g, a, prop, [on, '']) })], say: { k: 'instance', name: f.hint, t, prop } };
  }
  if ((q = op(s, '='))) {
    const ty = termTy(q[0]), a = c.id(), prop = eq(ty, q[1], q[0]);
    return { node: have(a, prop, flip(hyp(on), ty, q[0], q[1]), c.hole()), goals: [ext(g, { hyps: swapIn(g.hyps, on, { id: a, prop, from: [on, ''] }) })], say: { k: 'flip', prop } };
  }
  if (word) {
    const a = c.id();
    return { node: have(a, word, { r: 'conv', a: word, p: hyp(on) }, c.hole()), goals: [ext(g, { hyps: swapIn(g.hyps, on, { id: a, prop: word, from: [on, ''] }) })], say: { k: 'means', word: s, prop: word } };
  }
  return stop('There is nothing inside this fact to open.');
};

// where a fact comes from: something on the table, or something proved earlier
function source(c, id) {
  const h = c.g.hyps.find(h => h.id === id);
  if (h) return { id, prop: h.prop, base: () => hyp(id), hyp: h };
  const f = c.theory.fact(id);
  if (!f) stop('That fact isn’t available.');
  const { prop, ty } = loosen(f.prop);
  return { id, prop, base: m => thm(id, ty && Object.fromEntries(Object.entries(ty).map(([k, v]) => [k, m.ty[v.name] ?? TV(k)]))), name: id, tys: ty };
}
const wide = t => { let h = t; while (h.k === 'app') h = h.f; return isMeta(h); };   // fits anything

// meet the conditions of a view: from the table if we can, otherwise as new goals
function settle(c, src, view, m, given = {}, picks = {}) {
  const { g } = c;
  const prems = [...view.prems];
  for (const [name, t] of Object.entries(picks)) if (!m.tm[name]) m.tm[name] = t;
  // a condition with unknowns in it may be pinned down by the only fact that fits
  for (let again = true; again;) {
    again = false;
    prems.forEach((p, i) => {
      if (given[i] !== undefined) return;
      const want = fill(p, m);
      if (!metasIn(want).size) {
        const h = g.hyps.find(h => aeq(h.prop, want));
        if (h) { given[i] = { p: hyp(h.id), h: h.id }; again = true; } else if (aeq(want, C('⊤', Prop))) given[i] = { p: { r: 'topI' } };
        return;
      }
      if (wide(p)) return;
      const fits = [];
      for (const h of g.hyps) { if (h.used) continue; const n = copy(m); if (match(want, h.prop, n)) fits.push([h, n]); }
      if (fits.length === 1) { Object.assign(m, fits[0][1]); given[i] = { p: hyp(fits[0][0].id), h: fits[0][0].id }; again = true; }
    });
  }
  const open = new Map();
  for (const s of view.ops) if (s.o === 'all' && !m.tm[s.m.name]) open.set(s.m.name, s.m);
  return { prems, given, open };
}
const askFor = (view, m, open, prop) => {
  const [name, meta] = [...open][0];
  const ty = m.ty && meta.ty.k === 'tv' ? m.ty[meta.ty.name] ?? meta.ty : fillTy(meta.ty, m);
  return { ask: 'term', ty, hint: meta.hint, meta: name, why: 'unknown', about: fill(prop, m) };
};
const fillTy = (ty, m) => ty.k === 'fn' ? Fn(fillTy(ty.a, m), fillTy(ty.b, m)) : ty.k === 'tv' ? m.ty[ty.name] ?? ty : ty;

// put a fact on the goal
M.use = (c, { from, picks }) => {
  const { g } = c, src = source(c, from), all = [...views(src.prop, unfoldHead(c.theory))];
  // x ∈ A ∪ B asks for the same thing as “x ∈ A or x ∈ B”
  const inside = insideOf(unfoldHead(c.theory)(g.goal)), aim = inside ?? g.goal, over = p => (inside ? { r: 'conv', a: g.goal, p } : p);
  const finish = (view, m, wrap = p => p, rest = [], say = {}) => {
    const asked = resolvePicks(view, picks);
    const { prems, given, open } = settle(c, src, view, m, {}, asked);
    if (open.size) return askFor(view, m, open, src.prop);
    const goals = [], prem = prems.map((p, i) => {
      if (given[i]) return given[i].p;
      goals.push(ext(g, { goal: fill(p, m) }));
      return c.hole();
    });
    const node = wrap(build(view, m, src.base(m), prem));
    return { node, goals: [...goals, ...rest], say: { k: goals.length ? 'enough' : 'exactly', src: from, prop: fill(src.prop, m), goals: goals.map(x => x.goal), ...say }, link: linkOf(view, m) };
  };
  const tryViews = (list, goal) => {
    for (const v of list) {
      if (wide(v.prop) && !src.hyp) continue;
      const m = blank();
      if (match(v.prop, goal, m)) return [v, m];
    }
    return null;
  };
  const free = all.filter(v => !v.prems.length), loaded = all.filter(v => v.prems.length);
  let r = tryViews(free, g.goal);
  if (r) return finish(...r);
  // the fact is one part of what the goal asks for
  let q;
  if ((q = op(aim, '∨'))) {
    for (const i of [0, 1]) if ((r = tryViews(free, q[i]))) return finish(...r, p => over(i ? { r: 'orR', a: q[0], p } : { r: 'orL', p, b: q[1] }));
  }
  if ((q = op(aim, '∃'))) {
    const f = lamOf(q[0]);
    for (const v of free) {
      if (metasIn(v.prop).size || wide(v.prop)) continue;
      const x = { ...V('?w', f.ty) }, m = blank();
      if (match(beta(A(f, x)), v.prop, m) && m.tm['?w']) return finish(v, blank(), p => over({ r: 'exI', f, t: m.tm['?w'], p }), [], { took: { name: f.hint, t: m.tm['?w'] } });
    }
  }
  if ((q = op(aim, '∧'))) {
    for (const i of [0, 1]) if ((r = tryViews(free, q[i]))) {
      const rest = [ext(g, { goal: q[1 - i], came: ['goal', i ? 'fx' : 'x'] })];
      let other;
      const out = finish(...r, p => { other = c.hole(); return over(i ? { r: 'andI', p: other, q: p } : { r: 'andI', p, q: other }); }, rest, { half: true });
      return out;
    }
  }
  r = tryViews(loaded, g.goal);
  if (r) return finish(...r);
  if ((q = op(aim, '∨'))) {
    for (const i of [0, 1]) if ((r = tryViews(loaded, q[i]))) {
      const out = finish(...r, p => over(i ? { r: 'orR', a: q[0], p } : { r: 'orL', p, b: q[1] }));
      if (!out.ask) return out;
    }
  }
  // an equation fits either way round
  if ((q = op(g.goal, '='))) {
    const ty = termTy(q[0]);
    if ((r = tryViews(all, eq(ty, q[1], q[0])))) return finish(...r, p => flip(p, ty, q[1], q[0]));
  }
  // the same thing in other words
  const plain = c.theory.unfold(g.goal);
  for (const v of free) if (!metasIn(v.prop).size && aeq(c.theory.unfold(v.prop), plain)) return finish(v, blank(), p => ({ r: 'conv', a: g.goal, p }));
  // a fact that contradicts something on the table finishes any goal
  for (const v of all) {
    if (!(v.prop.k === 'con' && v.prop.name === '⊥')) continue;
    const m = blank(), s = settle(c, src, v, m, {}, {});
    if (!s.open.size && v.prems.every((_, i) => s.given[i])) {
      return { node: { r: 'botE', p: build(v, m, src.base(m), v.prems.map((_, i) => s.given[i].p)), a: g.goal }, goals: [], say: { k: 'clash', src: from, prop: src.prop } };
    }
  }
  return stop(misfit(g.goal, src.prop));
};
const resolvePicks = (view, picks) => {
  if (!picks) return {};
  // picks are given in order of the unknowns that were asked about, by their display names
  const out = {};
  for (const s of view.ops) if (s.o === 'all' && Object.hasOwn(picks, s.m.hint ?? '?')) out[s.m.name] = picks[s.m.hint ?? '?'];
  return out;
};
const linkOf = (view, m) => ({ prop: view.prop, m });
const misfit = (goal, prop) => {
  if (op(prop, '→')) return 'What this leads to isn’t what you need here.';
  if (op(prop, '=')) return 'Drop an equation on the piece you want to change, not on the whole goal.';
  return 'That isn’t the same as the goal.';
};

// give one fact to another: A, and A → B, make B
M.feed = (c, { from, to, at }) => {
  const { g } = c, src = source(c, from), dst = source(c, to);
  if (metasIn(src.prop).size) stop('Put this one straight onto what you want to change.');
  let near = null;
  for (const v of views(dst.prop, unfoldHead(c.theory))) {
    const last = v.ops.at(-1);
    if (!last || (last.o !== 'imp' && last.o !== 'not')) continue;
    if (at !== undefined && at !== last.i) continue;
    if (wide(v.prems[last.i])) continue;
    const m = blank();
    if (!match(v.prems[last.i], src.prop, m)) {
      const same = !metasIn(v.prems[last.i]).size && aeq(c.theory.unfold(v.prems[last.i]), c.theory.unfold(src.prop));
      if (!same) { near ??= v.prems[last.i]; continue; }
    }
    const want = fill(v.prems[last.i], m);
    const given = { [last.i]: { p: aeq(want, src.prop) ? src.base(m) : { r: 'conv', a: want, p: src.base(m) } } };
    // other conditions: take them from the table when they are there word for word
    v.prems.forEach((p, i) => {
      if (given[i]) return;
      const w = fill(p, m), h = !metasIn(w).size && g.hyps.find(h => aeq(h.prop, w));
      if (h) given[i] = { p: hyp(h.id) };
    });
    // go past conditions that follow and are already known
    let view = v;
    for (const longer of views(dst.prop, unfoldHead(c.theory))) {
      if (longer.ops.length <= view.ops.length || !longer.ops.slice(0, v.ops.length).every((o, i) => o.o === v.ops[i].o)) continue;
      const extra = longer.ops.slice(view.ops.length);
      if (extra.length !== 1 || (extra[0].o !== 'imp' && extra[0].o !== 'not')) continue;
      const w = fill(renameMetas(longer, v, longer.prems[extra[0].i]), m);
      const h = !metasIn(w).size && g.hyps.find(h => aeq(h.prop, w));
      if (!h) break;
      given[extra[0].i] = { p: hyp(h.id) };
      view = { prop: renameMetas(longer, v, longer.prop), prems: longer.prems.map(p => renameMetas(longer, v, p)), ops: longer.ops.map((o, i) => (i < v.ops.length ? v.ops[i] : o)) };
    }
    return conclude(c, dst, view, m, given, { k: 'together', a: src.prop, b: dst.prop, src: from, dst: to });
  }
  return stop(near ? 'It needs something else: ' + '§' : 'These two don’t fit together.', near);
};
const renameMetas = (from, to, t) => {
  const m = blank();
  from.ops.forEach((o, i) => { if (o.o === 'all' && to.ops[i]?.o === 'all') m.tm[o.m.name] = to.ops[i].m; });
  return Object.keys(m.tm).length ? fill(t, m) : t;
};

// make a new fact out of a view, keeping any unknowns general and any unmet conditions as conditions
function conclude(c, dst, view, m, given, say) {
  const { g } = c;
  const open = view.ops.filter(s => s.o === 'all' && !m.tm[s.m.name]);
  const news = open.map(s => { const v = newVar(c.pos, g, s.m.hint, fillTy(s.m.ty, m)); m.tm[s.m.name] = V(v.name, v.ty); return v; });
  const names = {}, prem = view.prems.map((p, i) => given[i]?.p ?? hyp((names[i] = c.id())));
  let p = build(view, m, dst.base(m), prem), prop = fill(view.prop, m);
  for (const i of Object.keys(names).reverse()) { const a = fill(view.prems[i], m); p = { r: 'impI', h: names[i], a, p }; prop = A(C('→', Fn(Prop, Fn(Prop, Prop))), a, prop); }
  for (const v of [...news].reverse()) { p = { r: 'allI', x: v.name, ty: v.ty, hint: v.label, p }; prop = A(C('∀', Fn(Fn(v.ty, Prop), Prop)), L(v.ty, bind(prop, v.name), v.label)); }
  if (prop.k === 'con' && prop.name === '⊥') return { node: aeq(g.goal, bot) ? p : { r: 'botE', p, a: g.goal }, goals: [], say: { ...say, k: 'clash', prop: dst.prop } };
  if (g.hyps.some(h => !h.used && aeq(h.prop, prop))) stop('You already know that.');
  const id = c.id();
  // P → Q has done its work once Q is on the table; a general rule can be used again
  const spent = dst.hyp && !view.ops.some(s => s.o === 'all');
  const fresh = { id, prop, from: [dst.id, ''] }, hyps = spent ? swapIn(g.hyps, dst.id, fresh) : [...g.hyps, fresh];
  return { node: have(id, prop, p, c.hole()), goals: [ext(g, { hyps })], say: { ...say, prop } };
}

// use an equation (or “exactly when”) to change one piece of a statement
M.rewrite = (c, { from, to, at, back, picks }) => {
  const { g } = c, src = source(c, from);
  const target = to === 'goal' ? g.goal : findHyp(g, to).prop;
  const piece = pieceAt(target, at);
  if (hasLoose(piece)) stop('That piece depends on a name that only lives inside this statement.');
  for (const v of views(src.prop, unfoldHead(c.theory))) {
    const e = op(v.prop, '=') ?? (op(v.prop, '↔'));
    if (!e) continue;
    const isIff = !op(v.prop, '=');
    for (const dir of back === undefined ? [0, 1] : [back ? 1 : 0]) {
      const l = e[dir], r = e[1 - dir];
      if (wide(l) && back === undefined) continue;
      const m = blank();
      if (!match(l, piece, m)) continue;
      const { prems, given, open } = settle(c, src, v, m, {}, resolvePicks(v, picks));
      if (open.size) return askFor(v, m, open, src.prop);
      const goals = [], prem = prems.map((p, i) => { if (given[i]) return given[i].p; goals.push(ext(g, { goal: fill(p, m) })); return c.hole(); });
      let p = build(v, m, src.base(m), prem);
      const L0 = fill(l, m), R0 = fill(r, m), ty = isIff ? Prop : termTy(L0);
      if (isIff) p = { r: 'impE', p: allE(thm('same_statement'), fill(e[0], m), fill(e[1], m)), q: p };
      const lr = dir ? flip(p, ty, R0, L0) : p, rl = dir ? p : flip(p, ty, L0, R0);
      // a name on its own (n = 2 × k) is replaced everywhere in the statement; anything else, just here
      const spots = L0.k === 'var' ? [...pieces(target)].filter(([, t]) => aeq(t, L0)).map(([path]) => path) : [at];
      const put = fn => spots.reduce((t, path) => replaceAt(t, path, fn(path)), target);
      const f = L(ty, put(path => B(depthAt(path))), 'z'), next = beta(put(() => R0));
      if (aeq(next, target)) stop('That would change nothing.');
      const say = { k: 'swap', src: from, prop: fill(v.prop, m), l: L0, r: R0, next, on: to };
      const link = { l, r, m, at, to };
      if (to === 'goal') {
        const main = ext(g, { goal: next, came: ['rewrite', at] });
        return { node: { r: 'subst', f, p: rl, q: c.hole() }, goals: [...goals, main], say, link };
      }
      const id = c.id();
      return {
        node: have(id, next, { r: 'subst', f, p: lr, q: hyp(to) }, c.hole()),
        goals: [...goals, ext(g, { hyps: swapIn(g.hyps, to, { id, prop: next, from: [to, ''] }) })], say, link,
      };
    }
  }
  return stop('This doesn’t match that piece.');
};

// prove something for every number: for 0, and from each number to the next
M.induct = (c, { on, by = 'induction' }) => {
  const { g } = c, v = g.vars.find(v => v.name === on);
  if (!v || !tyEq(v.ty, Nat)) stop('Induction works on a number.');
  // facts that mention the number have to come along
  const along = g.hyps.filter(h => !h.used && freeNames(h.prop).has(on));
  const whole = along.reduceRight((s, h) => A(C('→', Fn(Prop, Fn(Prop, Prop))), h.prop, s), g.goal);
  const P = L(Nat, bind(whole, on), v.label), at = t => beta(A(P, t));
  const principle = c.theory.fact(by).prop;
  // read the principle: ∀P. (conditions) → ∀n. P n
  let s = beta(A(op(principle, '∀')[0], P)), node = allE(thm(by), P);
  const goals = [];
  const base = { ...g, hyps: g.hyps.map(h => (along.includes(h) ? { ...h, used: true } : h)) };
  let plan = op(principle, '∀')[0].body;       // the principle itself, to see which conditions are about “every n”
  for (let q; (q = op(s, '→')); s = q[1], plan = op(plan, '→')[1]) {
    // each condition is opened up straight away: a name, what we may assume, what to show
    let here = ext(base, { goal: q[0] });
    const hole = c.hole(), wraps = [];
    const f = op(op(plan, '→')[0], '∀') && op(here.goal, '∀')[0];
    if (f) {
      let name = v.label;
      while (g.vars.some(x => x.name === name)) name = `${v.label}·${++c.pos.serial}`;
      const w = { name, label: v.label, ty: Nat };
      wraps.push(p => ({ r: 'allI', x: name, ty: Nat, hint: v.label, p }));
      here = { ...here, vars: [...here.vars, w], goal: beta(A(f, V(name, Nat))) };
    }
    for (let i = f ? -1 : 0; i < along.length; i++) {
      const [a, rest] = op(here.goal, '→'), h = c.id();
      wraps.push(p => ({ r: 'impI', h, a, p }));
      here = { ...here, hyps: [...here.hyps, { id: h, prop: a, from: i < 0 ? ['induct', ''] : [along[i].id, ''], ih: i < 0 }], goal: rest };
    }
    goals.push(here);
    node = { r: 'impE', p: node, q: wraps.reduceRight((p, w) => w(p), hole) };
  }
  node = allE(node, V(on, Nat));
  for (const h of along) node = { r: 'impE', p: node, q: hyp(h.id) };
  return { node, goals, say: { k: by === 'strong_induction' ? 'strong' : 'induct', v, goal: g.goal, base: at(num(0)), next: goals.at(-1) } };
};

// suppose it is false, and look for a contradiction
M.contra = c => {
  const { g } = c, h = c.id();
  if (aeq(g.goal, bot)) stop('You are already looking for a contradiction.');
  const k = c.id();
  return {
    node: { r: 'orE', p: allE(thm('either_or'), g.goal), h, q: hyp(h), s: { r: 'botE', p: c.hole(), a: g.goal } },
    goals: [ext(g, { hyps: addHyp(g, h, not(g.goal), ['goal', '']), goal: bot })], say: { k: 'contra', prop: not(g.goal) },
  };
};
// every statement is either true or false: look at both
M.split = (c, { on: P }) => {
  const { g } = c, h = c.id();
  return {
    node: { r: 'orE', p: allE(thm('either_or'), P), h, q: c.hole(), s: c.hole() },
    goals: [ext(g, { hyps: addHyp(g, h, P) }), ext(g, { hyps: addHyp(g, h, not(P)) })], say: { k: 'cases', a: P, b: not(P) },
  };
};
// rearrange: both sides are the same once multiplied out
M.algebra = c => {
  const q = op(c.g.goal, '=');
  if (!q) stop('Algebra settles equations. This isn’t one yet.');
  const r = algebra(c.theory, q[0], q[1]);
  if (!r.proof) stop(r.why);
  return { node: r.proof, goals: [], say: { k: 'algebra' } };
};
// write a piece in another way that algebra can confirm
M.rework = (c, { to, at, as }) => {
  const { g } = c, target = to === 'goal' ? g.goal : findHyp(g, to).prop, piece = pieceAt(target, at);
  if (hasLoose(piece)) stop('That piece depends on a name that only lives inside this statement.');
  const r = algebra(c.theory, piece, as);
  if (!r.proof) stop(r.why);
  const ty = termTy(piece), f = L(ty, replaceAt(target, at, B(depthAt(at))), 'z'), next = beta(replaceAt(target, at, as));
  if (aeq(next, target)) stop('That is already how it is written.');
  const say = { k: 'rework', l: piece, r: as, next, on: to };
  if (to === 'goal') return { node: { r: 'subst', f, p: flip(r.proof, ty, piece, as), q: c.hole() }, goals: [ext(g, { goal: next })], say };
  const id = c.id();
  return { node: have(id, next, { r: 'subst', f, p: r.proof, q: hyp(to) }, c.hole()), goals: [ext(g, { hyps: swapIn(g.hyps, to, { id, prop: next, from: [to, ''] }) })], say };
};
// bring a general fact down to one case
M.special = (c, { from, with: t }) => {
  const { g } = c, src = source(c, from);
  const q = op(src.prop, '∀');
  if (!q && src.hyp && op(src.prop, '=')) return M.openFact(c, { on: from, with: t });
  if (!q) stop('This fact isn’t about “every” something.');
  const f = lamOf(q[0]);
  if (!t) return { ask: 'term', ty: f.ty, hint: f.hint, body: f, why: 'instance' };
  const m = blank();
  const tt = termTy(t);
  if (!matchTy(f.ty, tt, m)) stop('That is the wrong kind of thing.');
  const id = c.id(), prop = fill(beta(A(f, V('?here', tt))), { ...m, tm: { '?here': t } });
  return { node: have(id, prop, allE(src.base(m), t), c.hole()), goals: [ext(g, { hyps: addHyp(g, id, prop, [from, 'xb']) })], say: { k: 'instance', name: f.hint, t, prop, src: from } };
};
// bring an earlier result onto the table as it is
M.recall = (c, { from }) => {
  const { g } = c, f = c.theory.fact(from);
  if (!f) stop('That fact isn’t available.');
  const id = c.id();
  return { node: have(id, f.prop, thm(from), c.hole()), goals: [ext(g, { hyps: addHyp(g, id, f.prop, [from, '']) })], say: { k: 'recall', src: from, prop: f.prop } };
};
// make a claim: prove it, then use it
M.claim = (c, { prop }) => {
  const { g } = c, id = c.id();
  return { node: have(id, prop, c.hole(), c.hole()), goals: [ext(g, { hyps: addHyp(g, id, prop), }), ext(g, { goal: prop })], order: [1, 0], say: { k: 'claim', prop } };
};
// a choice of term for a goal that says “there is”
M.take = (c, { with: t }) => M.open(c, { with: t });
// open a word in the middle of a statement
M.unfold = (c, { to, at }) => {
  const { g } = c, target = to === 'goal' ? g.goal : findHyp(g, to).prop, u = unfoldHead(c.theory)(pieceAt(target, at));
  if (!u) stop('This word has no definition to open.');
  const next = beta(replaceAt(target, at, u)), say = { k: 'means', word: pieceAt(target, at), prop: next };
  if (to === 'goal') return { node: { r: 'conv', a: target, p: c.hole() }, goals: [ext(g, { goal: next })], say };
  const id = c.id();
  return { node: have(id, next, { r: 'conv', a: next, p: hyp(to) }, c.hole()), goals: [ext(g, { hyps: swapIn(g.hyps, to, { id, prop: next, from: [to, ''] }) })], say };
};

// ── playing a move ──────────────────────────────────────────────────────────────
// Returns a new position, or { ask } if the move needs a choice from the player.
export function play(pos, move) {
  const g = pos.goal(move.goal);
  if (!g) stop('Nothing left to prove.');
  const next = pos.clone();
  const holes = [];
  const c = {
    pos: next, g, theory: pos.theory,
    hole: () => { const h = { r: 'hole', id: `g${++next.serial}`, goal: null }; holes.push(h); return h; },
    id: () => `h${++next.serial}`,
  };
  const fn = M[move.m] ?? stop('That isn’t a move.');
  const r = fn(c, move);
  if (r.ask) return { ask: r };
  // pair up the gaps in the piece of proof with the goals they stand for
  const order = r.order ?? r.goals.map((_, i) => i);
  if (holes.length !== r.goals.length) throw new Error(`engine: ${holes.length} gaps but ${r.goals.length} goals`);
  let goals = pairUp(holes, r, order).map((goal, i) => { holes[i].goal = goal.goal; return { ...goal, id: holes[i].id }; });
  const story = { id: g.id, move, say: r.say, g, next: goals.map(x => ({ id: x.id, move: null, next: [] })) };
  next.story = graft(pos.story, g.id, story);
  next.proof = plug(pos.proof, g.id, r.node);
  // goals that finish themselves (both sides equal, or already on the table as a side condition)
  const live = [];
  for (const x of goals) {
    const auto = selfEvident(x);
    if (auto) { next.proof = plug(next.proof, x.id, auto.node); next.story = graft(next.story, x.id, { id: x.id, say: auto.say, g: x, next: [], auto: true }); } else live.push(x);
  }
  const at = pos.goals.indexOf(g);
  next.goals = [...pos.goals.slice(0, at), ...live, ...pos.goals.slice(at + 1)];
  next.moves = [...pos.moves, move];
  next.last = { move, say: r.say, link: r.link, from: g, to: live.map(x => x.id) };
  verify(next);
  return next;
}
// Holes are numbered in the order they were made, which for some moves is not the
// order in which the goals are listed; r.order says which goal belongs to which hole.
const pairUp = (holes, r, order) => {
  const out = [];
  order.forEach((h, i) => { out[h] = r.goals[i]; });
  return order.length ? holes.map((_, i) => out[i]) : [];
};
function selfEvident(g) {
  const q = op(g.goal, '=');
  if (q && aeq(q[0], q[1])) return { node: { r: 'refl', t: q[0] }, say: { k: 'same' } };
  if (g.goal.k === 'con' && g.goal.name === '⊤') return { node: { r: 'topI' }, say: { k: 'trivial' } };
  const i = op(g.goal, '↔');
  if (i && aeq(i[0], i[1])) {
    const half = { r: 'impI', h: '_', a: i[0], p: hyp('_') };
    return { node: { r: 'iffI', p: half, q: half }, say: { k: 'same' } };
  }
  return null;
}
export function plug(p, id, node) {
  if (p.r === 'hole') return p.id === id ? node : p;
  let out = p;
  for (const k of ['p', 'q', 's']) {
    const v = p[k];
    if (v && v.r) { const w = plug(v, id, node); if (w !== v) { if (out === p) out = { ...p }; out[k] = w; } }
  }
  return out;
}
const graft = (s, id, node) => (s.id === id && !s.say ? node : { ...s, next: s.next.map(x => graft(x, id, node)) });

// Hand the whole proof so far to the kernel, and make sure that what is on the screen
// is what the kernel says is left to do.
export function verify(pos) {
  const out = pos.theory.check(pos.prop, pos.proof);
  const left = new Map(out.holes.map(h => [h.id, h]));
  if (left.size !== pos.goals.length) throw new ProofError('the open goals and the gaps in the proof differ');
  for (const g of pos.goals) {
    const h = left.get(g.id);
    if (!h || !aeq(h.goal, g.goal)) throw new ProofError('the goal on screen is not the gap in the proof');
    for (const f of g.hyps) if (!h.known.has(f.id) || !aeq(h.known.get(f.id), f.prop)) throw new ProofError('a fact on screen is not backed by the proof');
    for (const v of g.vars) if (!h.vars.has(v.name)) throw new ProofError('a name on screen is unknown to the proof');
  }
  pos.steps = out.steps;
  pos.axioms = out.axioms;
  pos.uses = out.uses;
  return out;
}

// begin: introduce the names and facts the level hands you
export function begin(theory, prop, { params = 0, given = 0 } = {}) {
  let pos = new Position(theory, prop);
  for (let i = 0; i < params + given; i++) pos = play(pos, { m: 'open' });
  for (const v of pos.goals[0]?.vars ?? []) v.keep = true;
  pos.moves = [];
  pos.opening = pos.story;
  pos.last = null;
  return pos;
}

// ── what can this piece do here? ────────────────────────────────────────────────
const attempt = (pos, move) => {
  try { const r = play(pos, move); return r.ask ? { move, ask: r.ask } : { move, next: r }; } catch (e) { if (e instanceof Blocked) return null; throw e; }
};
// every place where fact `from` can be dropped. shelf = names of earlier results in reach
export function targets(pos, from, { shelf = [], goal, grow = false } = {}) {
  const g = pos.goal(goal), out = [];
  if (!g) return out;
  const push = (where, move) => { const r = attempt(pos, { ...move, goal: g.id }); if (r) out.push({ ...where, ...r }); };
  const isThm = !g.hyps.some(h => h.id === from);
  push({ on: 'goal' }, { m: 'use', from });
  for (const h of visible(g)) {
    if (h.id === from) continue;
    const before = out.length;
    if (!isThm) push({ on: h.id }, { m: 'feed', from, to: h.id });
    if (out.length === before) push({ on: h.id }, { m: 'feed', from: h.id, to: from });
  }
  if (!isThm) for (const name of shelf) push({ on: name }, { m: 'feed', from, to: name });
  // pieces an equation can change
  const src = isThm ? loosen(pos.theory.fact(from).prop).prop : g.hyps.find(h => h.id === from).prop;
  const pats = [];
  for (const v of views(src, unfoldHead(pos.theory))) {
    const e = op(v.prop, '=') ?? op(v.prop, '↔');
    if (e) e.forEach((l, dir) => { if (!wide(l) || grow) pats.push([l, dir]); });
  }
  if (pats.length) {
    for (const [where, prop] of [['goal', g.goal], ...visible(g).filter(h => h.id !== from).map(h => [h.id, h.prop])]) {
      for (const [path, t] of pieces(prop)) {
        if ((t.k === 'con' && !(grow && termTy(t).k === 'base')) || hasLoose(t)) continue;
        for (const dir of [0, 1]) {
          if (!pats.some(([l, d]) => d === dir && match(l, t, blank()))) continue;
          const before = out.length;
          push({ on: where, at: path, back: !!dir }, { m: 'rewrite', from, to: where, at: path, back: !!dir });
          if (out.length > before) break;
        }
      }
    }
  }
  return out;
}
export const canOpen = (pos, on, goal) => attempt(pos, on === 'goal' ? { m: 'open', goal } : { m: 'openFact', on, goal });
export const isOpenable = (theory, s) => {
  if (['→', '¬', '∀', '∧', '∨', '∃', '↔'].some(o => op(s, o))) return true;
  return !!unfoldHead(theory)(s);
};
export { hyp, thm, allE, have, unfoldHead, lamOf };
