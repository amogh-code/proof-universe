// syntax.js — reading statements from text, and laying them out for the screen.
import { Prop, Nat, Fn, TV, Base, V, C, B, L, A, bind, showTy, tyEq } from './kernel.js';

// ── How each word is written ────────────────────────────────────────────────────
// p: how tightly it holds (bigger = tighter), a: which side chains, s: symbol on screen
export const INFIX = {
  '↔': { p: 20, a: 'n' }, '→': { p: 25, a: 'r' }, '∨': { p: 30, a: 'r' }, '∧': { p: 35, a: 'r' },
  '=': { p: 50, a: 'n' }, '≤': { p: 50, a: 'n' }, '<': { p: 50, a: 'n' }, '∣': { p: 50, a: 'n' },
  '∈': { p: 50, a: 'n' }, '⊆': { p: 50, a: 'n' },
  '∪': { p: 60, a: 'l' }, '∩': { p: 60, a: 'l' },
  '+': { p: 65, a: 'l' }, '+ᴿ': { p: 65, a: 'l', s: '+' },
  '*': { p: 70, a: 'l', s: '×' }, '*ᴿ': { p: 70, a: 'l', s: '·' }, '*ᴳ': { p: 70, a: 'l', s: '·' },
  '∘': { p: 72, a: 'l' },
};
const POWER = { '^': 1, '^ᴿ': 1 };
const POSTFIX = { S: '⁺', '!': '!', inv: '⁻¹', 'ᶜ': 'ᶜ' };
// words with their own way of being written; numbers are inputs
export const SHAPES = {
  even: [0, ' is even'], odd: [0, ' is odd'], prime: [0, ' is prime'],
  tri: ['1 + 2 + … + ', 0], odds: ['1 + 3 + … + (2·', 0, ' − 1)'], pows: ['1 + 2 + 4 + … + 2^(', 0, ' − 1)'],
  sqs: ['1² + 2² + … + ', 0, '²'], cubes: ['1³ + 2³ + … + ', 0, '³'],
};
const NAMES = { '0ᴿ': '0', '1ᴿ': '1', 'ε': 'ε', e: 'e', '∅': '∅', univ: 'everything', id: 'id' };

// ── Reading ─────────────────────────────────────────────────────────────────────
const TOKEN = /\s*(?:([A-Za-z\u0370-\u03ba\u03bc-\u03ff][A-Za-z0-9_\u2080-\u2089′]*|∅|[01]ᴿ)|([0-9]+)|(⁻¹|[²³⁺ᶜ!]|<->|->|=>|\/\\|\\\/|<=|>=|!=|[∀∃λ(){}|:,→↔∧∨¬⊥⊤=≠≤≥<>∣∈∉⊆∪∩+*×·^∘]))/uy;
const ALIAS = { '<->': '↔', '->': '→', '=>': '→', '/\\': '∧', '\\/': '∨', '<=': '≤', '>=': '≥', '!=': '≠', '×': '*', '·': '*' };
const WORDS = { forall: '∀', exists: '∃', and: '∧', or: '∨', not: '¬', iff: '↔', True: '⊤', False: '⊥', in: '∈', divides: '∣' };

export class SyntaxTrouble extends Error {}
const trouble = m => { throw new SyntaxTrouble(m); };

function tokens(text) {
  const out = [];
  TOKEN.lastIndex = 0;
  while (/\S/.test(text.slice(TOKEN.lastIndex))) {
    const at = TOKEN.lastIndex, m = TOKEN.exec(text);
    if (!m) trouble(`I can’t read “${text.slice(at).trim().slice(0, 12)}”`);
    if (m[1]) out.push(WORDS[m[1]] ? { t: WORDS[m[1]] } : { t: 'id', v: m[1] });
    else if (m[2]) out.push({ t: 'num', v: +m[2] });
    else out.push({ t: ALIAS[m[3]] ?? m[3] });
  }
  return out;
}

export function parseType(s, sorts = {}) {
  const toks = s.replace(/->/g, '→').match(/[A-Za-z]+|→|\(|\)/g) ?? [];
  let i = 0;
  const atom = () => {
    const t = toks[i++];
    if (t === '(') { const r = arrow(); i++; return r; }
    if (t === 'Set') return Fn(atom(), Prop);
    return t === 'Prop' ? Prop : t === 'Nat' ? Nat : sorts[t] ?? (/^[UVWXY]$/.test(t) ? TV(t) : Base(t));
  };
  const arrow = () => { const l = atom(); return toks[i] === '→' ? (i++, Fn(l, arrow())) : l; };
  return arrow();
}

// text → syntax tree
function tree(text) {
  const ts = tokens(text);
  let i = 0;
  const peek = () => ts[i]?.t, take = t => (peek() === t ? ts[i++] : null);
  const want = t => take(t) ?? trouble(ts[i] ? `expected “${t}” before “${ts[i].v ?? ts[i].t}”` : `something is missing at the end: “${t}”`);
  const binary = (next, ops, right) => () => {
    const l = next();
    if (!ops.includes(peek())) return l;
    const o = ts[i++].t;
    return { op: o, xs: [l, right()] };
  };
  const chain = (next, ops) => () => {
    let l = next();
    while (ops.includes(peek())) l = { op: ts[i++].t, xs: [l, next()] };
    return l;
  };
  const formula = () => {
    const l = arrow();
    return take('↔') ? { op: '↔', xs: [l, arrow()] } : l;
  };
  const arrow = () => { const l = or(); return take('→') ? { op: '→', xs: [l, arrow()] } : l; };
  const or = () => { const l = and(); return take('∨') ? { op: '∨', xs: [l, or()] } : l; };
  const and = () => { const l = neg(); return take('∧') ? { op: '∧', xs: [l, and()] } : l; };
  const neg = () => {
    if (take('¬')) return { op: '¬', xs: [neg()] };
    if (peek() === '∀' || peek() === '∃' || peek() === 'λ') {
      const q = ts[i++].t, names = [];
      while (peek() === 'id') names.push(ts[i++].v);
      if (!names.length) trouble(`“${q}” needs a name after it`);
      let ty = null;
      if (take(':')) { const s = []; while (peek() !== ',' && i < ts.length) { s.push(ts[i].v ?? ts[i].t); i++; } ty = s.join(' '); }
      want(',');
      const body = formula();
      return names.reduceRight((b, name) => ({ q, name, ty, body: b }), body);
    }
    return relation();
  };
  const relation = () => {
    const l = sum();
    const r = ['=', '≠', '≤', '≥', '<', '>', '∣', '∈', '∉', '⊆'].find(o => o === peek());
    if (!r) return l;
    i++;
    const right = sum();
    if (r === '≠') return { op: '¬', xs: [{ op: '=', xs: [l, right] }] };
    if (r === '∉') return { op: '¬', xs: [{ op: '∈', xs: [l, right] }] };
    if (r === '≥') return { op: '≤', xs: [right, l] };
    if (r === '>') return { op: '<', xs: [right, l] };
    return { op: r, xs: [l, right] };
  };
  const power = () => {
    const l = post();
    return take('^') ? { op: '^', xs: [l, power()] } : l;
  };
  const product = chain(power, ['*', '∩', '∘']);
  const sum = chain(product, ['+', '∪']);
  const post = () => {
    let l = application();
    for (;;) {
      if (take('⁺')) l = { op: 'S', xs: [l] };
      else if (take('!')) l = { op: '!', xs: [l] };
      else if (take('⁻¹')) l = { op: 'inv', xs: [l] };
      else if (take('ᶜ')) l = { op: 'ᶜ', xs: [l] };
      else if (take('²')) l = { op: '^', xs: [l, { num: 2 }] };
      else if (take('³')) l = { op: '^', xs: [l, { num: 3 }] };
      else return l;
    }
  };
  const starts = t => t === 'id' || t === 'num' || t === '(' || t === '{';
  const application = () => {
    let f = atom();
    while (starts(peek()) && (f.id || f.app)) f = { app: f, x: atom() };
    return f;
  };
  const atom = () => {
    const t = ts[i++];
    if (!t) trouble('something is missing at the end');
    if (t.t === 'id') return { id: t.v };
    if (t.t === 'num') return { num: t.v };
    if (t.t === '⊥' || t.t === '⊤') return { op: t.t, xs: [] };
    if (t.t === '(') { const r = formula(); want(')'); return r; }
    if (t.t === '{') { const name = want('id').v; want('|'); const body = formula(); want('}'); return { q: 'λ', name, ty: null, body }; }
    return trouble(`“${t.v ?? t.t}” can’t go here`);
  };
  const r = formula();
  if (i < ts.length) trouble(`I don’t understand what “${ts[i].v ?? ts[i].t}” is doing here`);
  return r;
}

// syntax tree → term, working out what kind of thing each part is
export function parse(text, { theory, vars = {}, sorts = {}, expect = Prop } = {}) {
  let n = 0;
  const sub = new Map();
  const meta = () => ({ k: 'meta', id: ++n });
  const walk = t => { while (t.k === 'meta' && sub.has(t.id)) t = sub.get(t.id); return t; };
  const full = t => { t = walk(t); return t.k === 'fn' ? Fn(full(t.a), full(t.b)) : t; };
  const unify = (s, t) => {
    s = walk(s); t = walk(t);
    if (s === t || (s.k === 'meta' && t.k === 'meta' && s.id === t.id)) return true;
    if (s.k === 'meta') { sub.set(s.id, t); return true; }
    if (t.k === 'meta') return unify(t, s);
    if (s.k === 'fn' && t.k === 'fn') return unify(s.a, t.a) && unify(s.b, t.b);
    return s.k === t.k && s.name === t.name;
  };
  const instance = ty => {
    const m = {};
    const go = t => t.k === 'fn' ? Fn(go(t.a), go(t.b)) : t.k === 'tv' ? (m[t.name] ??= meta()) : t;
    return go(ty);
  };
  const KIND = { Prop: 'a statement', Nat: 'a number' };
  const kind = t => { t = full(t); return KIND[t.name] ?? (t.k === 'fn' ? 'a property or function' : t.k === 'meta' ? 'something unknown' : `a ${showTy(t)}`); };
  const must = (s, t, what) => unify(s, t) || trouble(`${what} should be ${kind(t)}, not ${kind(s)}`);
  const pick = (op, tys) => {           // + means different things for numbers and for other systems
    const at = tys.map(walk).find(t => t.k === 'base');
    const alt = at && { R: `${op}ᴿ`, G: `${op}ᴳ` }[at.name];
    return alt && theory.constant(alt) ? alt : op;
  };
  const go = (t, env) => {
    if (t.num !== undefined) return { num: t.num, ty: meta() };
    if (t.id) {
      const b = env.findIndex(e => e.name === t.id);
      if (b >= 0) return { tm: B(b), ty: env[b].ty };
      if (Object.hasOwn(vars, t.id)) return { tm: V(t.id, vars[t.id]), ty: vars[t.id] };
      const c = theory.constant(t.id);
      if (!c) trouble(`“${t.id}” is not something I know`);
      const ty = instance(c.ty);
      return { tm: C(t.id, ty), ty };
    }
    if (t.app) {
      const f = go(t.app, env), x = go(t.x, env), r = meta();
      must(f.ty, Fn(x.ty, r), 'the thing in front of the brackets');
      return { tm: A(solid(f), solid(x)), ty: r, parts: [f, x] };
    }
    if (t.q) {
      const ty = t.ty ? parseType(t.ty, sorts) : meta();
      const b = go(t.body, [{ name: t.name, ty }, ...env]);
      if (t.q === 'λ') return { lam: { ty, body: b, hint: t.name }, ty: Fn(ty, b.ty) };
      must(b.ty, Prop, `what follows ${t.q}`);
      return { quant: t.q, lam: { ty, body: b, hint: t.name }, ty: Prop };
    }
    const xs = t.xs.map(x => go(x, env));
    let name = t.op;
    if (['+', '*', '^'].includes(name)) name = pick(name, xs.map(x => x.ty));
    const c = theory.constant(name) ?? trouble(`“${t.op}” has no meaning here`);
    const ty = instance(c.ty);
    let r = ty;
    for (const x of xs) { must(x.ty, r.a, `the thing next to “${t.op}”`); r = r.b; }
    return { con: name, cty: ty, xs, ty: r };
  };
  const solid = e => e;                      // terms are built after all types are known
  const build = e => {
    if (e.num !== undefined) {
      const ty = full(e.ty);
      if (ty.k === 'base' && ty.name === 'R') return ringNumber(e.num);
      if (ty.k !== 'meta') unify(e.ty, Nat) || trouble(`${e.num} is a number, but something else is needed here`);
      return num(e.num);
    }
    if (e.lam) { const l = L(settle(e.lam.ty), build(e.lam.body), e.lam.hint); return e.quant ? A(C(e.quant, Fn(Fn(l.ty, Prop), Prop)), l) : l; }
    if (e.con) return A(C(e.con, settle(e.cty)), ...e.xs.map(build));
    if (e.parts) return A(build(e.parts[0]), build(e.parts[1]));
    return e.tm.k === 'con' ? C(e.tm.name, settle(e.tm.ty)) : e.tm;
  };
  const settle = ty => { const go = t => { t = walk(t); return t.k === 'fn' ? Fn(go(t.a), go(t.b)) : t.k === 'meta' ? Nat : t; }; return go(ty); };
  const e = go(tree(text), []);
  if (expect) must(e.ty, expect, 'this');
  const tm = build(e);
  theory.typeOf(tm, new Map(Object.entries(vars)));
  return tm;
}

const ZERO = C('0', Nat), SUCC = C('S', Fn(Nat, Nat));
export const num = n => { let t = ZERO; while (n-- > 0) t = A(SUCC, t); return t; };
export const isNum = t => { let n = 0; while (t.k === 'app' && t.f.k === 'con' && t.f.name === 'S') { n++; t = t.x; } return t.k === 'con' && t.name === '0' ? n : null; };
const RR = Base('R'), RADD = C('+ᴿ', Fn(RR, Fn(RR, RR)));
const ringNumber = n => (n === 0 ? C('0ᴿ', RR) : n === 1 ? C('1ᴿ', RR) : A(RADD, ringNumber(n - 1), C('1ᴿ', RR)));
export const isRingNum = t => {
  if (t.k === 'con') return t.name === '0ᴿ' ? 0 : t.name === '1ᴿ' ? 1 : null;
  if (t.k === 'app' && t.f.k === 'app' && t.f.f.name === '+ᴿ' && t.x.name === '1ᴿ') { const n = isRingNum(t.f.x); return n >= 1 ? n + 1 : null; }
  return null;
};

// ── Laying out ──────────────────────────────────────────────────────────────────
// layout(term) gives nested boxes: { path, term, items } where items are strings,
// { v: name, ty } for variables, { sup: box }, or more boxes. `path` says where in the
// term the box sits, so the screen can point back at the exact piece.
const DEFAULT_NAMES = ty => (tyEq(ty, Nat) ? ['n', 'm', 'k', 'j'] : tyEq(ty, Prop) ? ['P', 'Q', 'R'] : ty.k === 'fn' ? ['A', 'B', 'C'] : ['x', 'y', 'z', 'w']);

export function freshName(want, taken) {
  if (!taken.has(want)) return want;
  const stem = want.replace(/[₀-₉]+$/, '');
  for (let i = 1; ; i++) { const s = stem + String(i).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]); if (!taken.has(s)) return s; }
}
export function freeNames(t, out = new Set()) {
  if (t.k === 'var') out.add(t.name);
  else if (t.k === 'app') { freeNames(t.f, out); freeNames(t.x, out); } else if (t.k === 'lam') freeNames(t.body, out);
  return out;
}

// full: write every bracket, for levels where brackets are the point
export function layout(term, { label = n => n, full = false } = {}) {
  const taken = new Set([...freeNames(term)].map(label));
  const wrap = (b, need, side) => (b.p < need || (b.p === need && side) ? { ...b, items: ['(', ...b.items, ')'], p: 100 } : b);
  const box = (term, path, items, p) => ({ path, term, items, p });
  const go = (t, path, env) => {
    const n = isNum(t);
    if (n !== null) return box(t, path, [{ n: String(n) }], 100);
    const rn = isRingNum(t);
    if (rn !== null) return box(t, path, [{ n: String(rn) }], 100);
    if (t.k === 'bv') { const e = env[t.i]; return box(t, path, [{ v: e.name, ty: e.ty, bound: true }], 100); }
    if (t.k === 'var') return box(t, path, [{ v: label(t.name), ty: t.ty, id: t.name }], 100);
    if (t.k === 'con') return box(t, path, [{ c: NAMES[t.name] ?? t.name }], 100);
    if (t.k === 'lam') {
      const name = pickName(t.hint, t.ty, env), b = go(t.body, path + 'b', [{ name, ty: t.ty }, ...env]);
      return tyEq(termTy(t.body, [t.ty, ...env.map(e => e.ty)]), Prop)
        ? box(t, path, ['{', { v: name, ty: t.ty, bound: true }, { o: '|' }, b, '}'], 100)
        : box(t, path, [{ v: name, ty: t.ty, bound: true }, { o: '↦' }, b], 10);
    }
    // applications
    const args = [];
    let h = t, hp = path;
    while (h.k === 'app') { args.unshift({ t: h.x, path: hp + 'x' }); h = h.f; hp += 'f'; }
    const c = h.k === 'con' ? h.name : null;
    if ((c === '∀' || c === '∃') && args.length === 1) {
      const names = [];
      let b = args[0].t, bp = args[0].path, e = env, ty;
      for (;;) {
        if (b.k !== 'lam') {                       // ∀ P, with P a bare property
          ty = argTy(b, env); const name = pickName(null, ty, e);
          names.push({ v: name, ty, bound: true });
          const inner = go(b, bp, e);
          return box(t, path, [{ o: c, main: true }, ...names, { o: ',' }, box(b, bp, [wrap(inner, 90), ' ', { v: name, ty, bound: true }], 90)], 15);
        }
        ty = b.ty;
        const name = pickName(b.hint, ty, e);
        names.push({ v: name, ty, bound: true });
        e = [{ name, ty }, ...e];
        const next = b.body;
        bp += 'b';
        if (next.k === 'app' && next.f.k === 'con' && next.f.name === c && next.x.k === 'lam') { b = next.x; bp += 'x'; continue; }
        return box(t, path, [{ o: c, main: true }, ...names, { o: ',' }, go(next, bp, e)], 15);
      }
    }
    if (c === '¬' && args.length === 1) {
      const e = args[0].t, inner = opName(e);
      if ((inner === '=' || inner === '∈') && e.f.k === 'app') {
        const b = go(e, args[0].path, env);
        return box(t, path, b.items.map(i => (i.main ? { o: inner === '=' ? '≠' : '∉', main: true } : i)), 50);
      }
      return box(t, path, [{ o: '¬', main: true, pre: true }, wrap(go(e, args[0].path, env), 40)], 40);
    }
    const part = (x, need = 0) => wrap(go(x.t, x.path, env), need);
    if (c === 'count' && args.length === 1) return go(args[0].t, args[0].path, env);
    if (c === 'pre' && args.length === 2) return box(t, path, [part(args[0], 90), { post: '⁻¹' }, '(', part(args[1]), ')'], 96);
    if (c === 'slope' && args.length === 3) return box(t, path, [{ w: 'slope of ' }, part(args[0], 11), { w: ' at ' }, part(args[1]), { w: ' is ' }, part(args[2])], 45);
    if (c === 'slope' && args.length < 3) return box(t, path, [{ w: 'slope' }], 45);
    if (c === 'continuous' && args.length === 3) return box(t, path, [part(args[2], 11), { w: ' is continuous' }], 45);
    if (c === 'connected' && args.length === 1) return box(t, path, [part(args[0], 11), { w: ' is in one piece' }], 45);
    if (c === 'oneToOne' && args.length === 1) return box(t, path, [part(args[0], 11), { w: ' is one-to-one' }], 45);
    if (c === 'onto' && args.length === 1) return box(t, path, [part(args[0], 11), { w: ' is onto' }], 45);
    if (INFIX[c] && args.length > 2) return box(t, path, [{ ...go(A(A(h, args[0].t), args[1].t), '', env), path: hp + 'f'.repeat(0), p: 100, items: ['(', part(args[0], 72), { o: c, main: true }, part(args[1], 72), ')'] }, ...args.slice(2).flatMap(x => [' ', part(x, 91)])], 90);
    if (INFIX[c] && args.length === 2) {
      const { p, s } = INFIX[c], a = full && /^[+*]/.test(c) ? 'n' : INFIX[c].a;
      const [l, r] = args.map(x => go(x.t, x.path, env));
      if ((c === '∪' || c === '∩') && [l, r].some(b => b.p === 60)) return box(t, path, [wrap(l, 61), { o: c, main: true }, wrap(r, 61)], p);
      return box(t, path, [wrap(l, p, a !== 'l'), { o: s ?? c, main: true }, wrap(r, p, a !== 'r')], p);
    }
    if (POWER[c] && args.length === 2) {
      const [l, r] = args.map(x => go(x.t, x.path, env));
      return box(t, path, [wrap(l, 90), { sup: r }], 85);
    }
    if (POSTFIX[c] && args.length === 1) return box(t, path, [wrap(go(args[0].t, args[0].path, env), 90), { post: POSTFIX[c] }], 95);
    if (SHAPES[c] && args.length === 1) {
      const inner = wrap(go(args[0].t, args[0].path, env), c.startsWith('t') ? 65 : 70, c.startsWith('t'));
      return box(t, path, SHAPES[c].flatMap(s => (typeof s === 'number' ? [inner] : [{ w: s }])), INFIX['+'].p - (['even', 'odd', 'prime'].includes(c) ? 15 : 0));
    }
    const head = go(h, hp, env);
    // T, S, X hold the open patches of a space
    if (h.k === 'var' && /^[TSX]$/.test(label(h.name)) && args.length === 1 && h.ty.a.k === 'fn') return box(t, path, [part(args[0], 60), { w: ' is open in ' }, head], 45);
    return box(t, path, [wrap(head, 90), ...args.flatMap(x => [' ', wrap(go(x.t, x.path, env), 91)])], 90);
  };
  const pickName = (hint, ty, env) => {
    const used = new Set([...taken, ...env.map(e => e.name)]);
    for (const n of [hint, ...DEFAULT_NAMES(ty)]) if (n && !n.startsWith('_') && !used.has(n)) return n;
    return freshName(hint && !hint.startsWith('_') ? hint : DEFAULT_NAMES(ty)[0], used);
  };
  const argTy = (f, env) => termTy(f, env.map(e => e.ty)).a;
  return go(term, '', []);
}
const opName = t => (t.k === 'app' ? opName(t.f) : t.k === 'con' ? t.name : null);
// type of a term that is already known to make sense
export function termTy(t, bound = []) {
  switch (t.k) {
    case 'bv': return bound[t.i];
    case 'app': return termTy(t.f, bound).b;
    case 'lam': return Fn(t.ty, termTy(t.body, [t.ty, ...bound]));
    default: return t.ty;
  }
}

const SUPER = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export function toText(term, opt) {
  const go = b => b.items.map(i => {
    if (typeof i === 'string') return i;
    if (i.items) return go(i);
    if (i.sup) { const s = go(i.sup); return /^\d+$/.test(s) ? s.replace(/\d/g, d => SUPER[d]) : i.sup.items.length > 1 ? `^(${s})` : `^${s}`; }
    if (i.o) return i.pre ? i.o : i.o === ',' ? ', ' : i.o === '∀' || i.o === '∃' ? i.o : ` ${i.o} `;
    return i.v ? (i.bound && i.quant ? ` ${i.v}` : i.v) : i.n ?? i.c ?? i.w ?? i.post;
  }).join('');
  return go(spaceBinders(layout(term, opt)));
}
// ∀x y, … rather than ∀xy, …
function spaceBinders(b) {
  let after = false;
  return { ...b, items: b.items.map(i => {
    if (i.items) return spaceBinders(i);
    if (i.o === '∀' || i.o === '∃') { after = 'first'; return i; }
    if (after && i.v) { const r = after === 'more' ? { ...i, quant: true } : i; after = 'more'; return r; }
    after = false;
    return i;
  }) };
}

// ── Finding and replacing pieces ────────────────────────────────────────────────
export function pieceAt(t, path) {
  for (const s of path) t = s === 'f' ? t.f : s === 'x' ? t.x : t.body;
  return t;
}
export function replaceAt(t, path, s) {
  if (!path) return s;
  const [h, rest] = [path[0], path.slice(1)];
  if (h === 'f') return A(replaceAt(t.f, rest, s), t.x);
  if (h === 'x') return A(t.f, replaceAt(t.x, rest, s));
  return L(t.ty, replaceAt(t.body, rest, s), t.hint);
}
export const depthAt = path => [...path].filter(c => c === 'b').length;
export function hasLoose(t, j = 0) {
  return t.k === 'bv' ? t.i >= j : t.k === 'app' ? hasLoose(t.f, j) || hasLoose(t.x, j) : t.k === 'lam' && hasLoose(t.body, j + 1);
}
export function* pieces(t, path = '') {
  yield [path, t];
  if (t.k === 'app') { yield* pieces(t.f, path + 'f'); yield* pieces(t.x, path + 'x'); } else if (t.k === 'lam') yield* pieces(t.body, path + 'b');
}
export { bind };
