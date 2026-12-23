// match.js — fitting a general fact onto a particular situation.
// Unknowns are variables whose names start with “?”. Unknown kinds are TVs that do too.
import { V, A, L, B, Fn, TV, aeq, beta, inst, op, substTypes, tyEq, tySubst } from './kernel.js';
import { termTy, hasLoose } from './syntax.js';

export const isMeta = t => t.k === 'var' && t.name[0] === '?';
export const blank = () => ({ tm: {}, ty: {} });
export const copy = m => ({ tm: { ...m.tm }, ty: { ...m.ty } });

export function matchTy(p, t, m) {
  if (p.k === 'tv' && p.name[0] === '?') {
    if (m.ty[p.name]) return tyEq(m.ty[p.name], t);
    m.ty[p.name] = t;
    return true;
  }
  if (p.k !== t.k) return false;
  return p.k === 'fn' ? matchTy(p.a, t.a, m) && matchTy(p.b, t.b, m) : p.name === t.name;
}

const spine = t => { const args = []; while (t.k === 'app') { args.unshift(t.x); t = t.f; } return { head: t, args }; };

// write t (which may use the bound variables listed in idxs) as λ… of exactly those
function abstractOver(t, idxs, tys) {
  const n = idxs.length;
  const go = (t, d) => {
    if (t.k === 'bv') {
      if (t.i < d) return t;
      const at = idxs.indexOf(t.i - d);
      return at < 0 ? null : B(n - 1 - at + d);
    }
    if (t.k === 'app') { const f = go(t.f, d), x = f && go(t.x, d); return x && A(f, x); }
    if (t.k === 'lam') { const b = go(t.body, d + 1); return b && L(t.ty, b, t.hint); }
    return t;
  };
  const body = go(t, 0);
  return body && idxs.reduceRight((b, _, i) => L(tys[i], b), body);
}

// make pattern p equal to t by choosing the unknowns; records choices in m
export function match(p, t, m, bound = []) {
  const { head, args } = spine(p);
  if (isMeta(head)) {
    const known = m.tm[head.name];
    if (known) return aeq(beta(A(known, ...args.map(x => fill(x, m)))), t);
    if (!args.length) {
      if (hasLoose(t)) return false;
      if (!matchTy(head.ty, termTy(t, bound), m)) return false;
      m.tm[head.name] = t;
      return true;
    }
    const idxs = args.map(x => (x.k === 'bv' ? x.i : -1));
    if (idxs.includes(-1) || new Set(idxs).size < idxs.length) return false;
    const f = abstractOver(t, idxs, idxs.map(i => bound[i]));
    if (!f || hasLoose(f)) return false;
    if (!matchTy(head.ty, idxs.reduceRight((r, i) => Fn(bound[i], r), termTy(t, bound)), m)) return false;
    m.tm[head.name] = f;
    return true;
  }
  if (p.k !== t.k) {
    // P on its own is the same as {x | P x}
    if (p.k === 'lam' && t.k !== 'lam') return false;
    return false;
  }
  switch (p.k) {
    case 'var': return p.name === t.name && tyEq(p.ty, t.ty);
    case 'con': return p.name === t.name && matchTy(p.ty, t.ty, m);
    case 'bv': return p.i === t.i;
    case 'app': return match(p.f, t.f, m, bound) && match(p.x, t.x, m, bound);
    case 'lam': return matchTy(p.ty, t.ty, m) && match(p.body, t.body, m, [t.ty, ...bound]);
  }
  return false;
}

// put the chosen values in the place of the unknowns
export function fill(t, m) {
  const go = t => {
    switch (t.k) {
      case 'var': return isMeta(t) && m.tm[t.name] ? m.tm[t.name] : { ...t, ty: tySubst(t.ty, m.ty) };
      case 'app': return A(go(t.f), go(t.x));
      case 'lam': return L(tySubst(t.ty, m.ty), go(t.body), t.hint);
      case 'con': return { ...t, ty: tySubst(t.ty, m.ty) };
      default: return t;
    }
  };
  return beta(go(t));
}
export function metasIn(t, out = new Map()) {
  if (isMeta(t)) out.set(t.name, t);
  else if (t.k === 'app') { metasIn(t.f, out); metasIn(t.x, out); } else if (t.k === 'lam') metasIn(t.body, out);
  return out;
}

let serial = 0;
export const newMeta = (ty, hint) => ({ ...V(`?${++serial}`, ty), hint });
// give a theorem's “any kind you like” kinds their own unknowns
export function loosen(prop) {
  const names = new Set();
  const seeTy = ty => { if (ty.k === 'fn') { seeTy(ty.a); seeTy(ty.b); } else if (ty.k === 'tv') names.add(ty.name); };
  const see = t => { if (t.ty) seeTy(t.ty); if (t.k === 'app') { see(t.f); see(t.x); } else if (t.k === 'lam') see(t.body); };
  see(prop);
  if (!names.size) return { prop, ty: null };
  const ty = {};
  for (const n of names) ty[n] = TV(`?${n}${++serial}`);
  return { prop: substTypes(prop, ty), ty };
}

// All the ways a fact can be read: as it stands, or with some of its “for all”s left
// open, some of its conditions still to be met, one half of an “and”, and so on.
// A view is { prop, ops, prems }; build() turns it back into a proof.
export function* views(prop, unfoldHead, st = { ops: [], prems: [] }) {
  yield { prop, ...st };
  const next = (prop, o, prem) => views(prop, unfoldHead, { ops: [...st.ops, o], prems: prem ? [...st.prems, prem] : st.prems });
  let q;
  if ((q = op(prop, '∀'))) {
    const f = q[0], ty = f.k === 'lam' ? f.ty : termTy(f).a, m = newMeta(ty, f.hint);
    yield* next(beta(A(f, m)), { o: 'all', m });
  } else if ((q = op(prop, '→'))) yield* next(q[1], { o: 'imp', i: st.prems.length }, q[0]);
  else if ((q = op(prop, '¬'))) yield* next({ k: 'con', name: '⊥', ty: prop.f.ty.b }, { o: 'not', i: st.prems.length }, q[0]);
  else if ((q = op(prop, '∧'))) { yield* next(q[0], { o: 'andL' }); yield* next(q[1], { o: 'andR' }); }
  else if ((q = op(prop, '↔'))) {
    const imp = (a, b) => A({ ...prop.f.f, name: '→' }, a, b);
    yield* next(imp(q[0], q[1]), { o: 'iffL' });
    yield* next(imp(q[1], q[0]), { o: 'iffR' });
  } else {
    const u = unfoldHead(prop);
    if (u) yield* next(u, { o: 'conv', to: u });
  }
}
export function build(view, m, base, prem) {
  let p = base;
  for (const s of view.ops) {
    if (s.o === 'all') p = { r: 'allE', p, t: fill(s.m, m) };
    else if (s.o === 'imp') p = { r: 'impE', p, q: prem[s.i] };
    else if (s.o === 'not') p = { r: 'notE', p, q: prem[s.i] };
    else if (s.o === 'conv') p = { r: 'conv', a: fill(s.to, m), p };
    else p = { r: s.o, p };
  }
  return p;
}
export { inst };
