// algebra.js — “both sides are the same once you multiply out”.
//
// This tool knows nothing the player hasn't earned: it applies the rules for + and ×
// (order doesn't matter, brackets don't matter, × spreads over +) as many times as it
// takes, and hands back every single step as a proof for the kernel to read.
import { Nat, Base, Fn, A, B, C, L, eq, tyEq, aeq } from './kernel.js';
import { num, isNum, isRingNum, termTy } from './syntax.js';

const R = Base('R');
const thm = name => ({ r: 'thm', name });
const at = (name, ...ts) => ts.reduce((p, t) => ({ r: 'allE', p, t }), thm(name));

// the two number systems it works in, and the names of the rules it uses in each
const SYSTEMS = {
  Nat: {
    ty: Nat, plus: '+', times: '*', power: '^', zero: C('0', Nat),
    const: num, isConst: isNum,
    rules: { addComm: 'add_comm', addAssoc: 'add_assoc', addZero: '+_0', zeroAdd: 'zero_add', mulComm: 'mul_comm', mulAssoc: 'mul_assoc', mulOne: 'mul_one', oneMul: 'one_mul', mulZero: '*_0', zeroMul: 'zero_mul', mulAdd: 'mul_add', addMul: 'add_mul', powZero: '^_0', powSucc: '^_S' },
  },
  R: {
    ty: R, plus: '+ᴿ', times: '*ᴿ', power: '^ᴿ', zero: C('0ᴿ', R),
    const: null, isConst: isRingNum,
    rules: { addComm: 'ring_add_comm', addAssoc: 'ring_add_assoc', addZero: 'ring_add_zero', zeroAdd: 'ring_zero_add', mulComm: 'ring_mul_comm', mulAssoc: 'ring_mul_assoc', mulOne: 'ring_mul_one', oneMul: 'ring_one_mul', mulZero: 'ring_mul_zero', zeroMul: 'ring_zero_mul', mulAdd: 'ring_mul_add', addMul: 'ring_add_mul', powZero: '^ᴿ_0', powSucc: '^ᴿ_S' },
  },
};

export function algebra(theory, s, t) {
  const ty = termTy(s), sys = tyEq(ty, Nat) ? SYSTEMS.Nat : tyEq(ty, R) ? SYSTEMS.R : null;
  if (!sys) return { why: 'Algebra only works on numbers.' };
  const { rules } = sys;
  const missing = Object.values(rules).find(n => !theory.has(n));
  if (missing) return { why: 'Algebra isn’t yours yet. Prove the rules for + and × first.' };
  const O2 = Fn(ty, Fn(ty, ty)), plusC = C(sys.plus, O2), timesC = C(sys.times, O2);
  const plus = (a, b) => A(plusC, a, b), times = (a, b) => A(timesC, a, b);

  // An equation is { l, r, p } where p proves l = r, or p = null when l and r are identical.
  const same = l => ({ l, r: l, p: null });
  const by = (l, r, p) => ({ l, r, p });
  const chain = (...es) => es.reduce((a, b) => {
    if (!a.p) return by(a.l, b.r, b.p);
    if (!b.p) return a;
    return by(a.l, b.r, { r: 'subst', f: L(ty, eq(ty, a.l, B(0))), p: b.p, q: a.p });
  });
  const back = e => (e.p ? by(e.r, e.l, { r: 'subst', f: L(ty, eq(ty, B(0), e.l)), p: e.p, q: { r: 'refl', t: e.l } }) : e);
  // f is a context with a hole: from a = b get f(a) = f(b)
  const inside = (f, e) => (e.p ? by(f(e.l), f(e.r), { r: 'subst', f: L(ty, eq(ty, f(e.l), f(B(0)))), p: e.p, q: { r: 'refl', t: f(e.l) } }) : by(f(e.l), f(e.l), null));
  const both = (mk, d, e) => chain(inside(x => mk(x, e.l), d), inside(x => mk(d.r, x), e));

  // ── constants: small whole numbers, written out ──
  const one = sys.const ? num(1) : C('1ᴿ', R), zero = sys.zero;
  const K = n => (sys.const ? num(n) : n === 0 ? zero : n === 1 ? one : plus(K(n - 1), one));
  const addK = (a, b) => {                       // K(a) + K(b) = K(a+b)
    const l = plus(K(a), K(b));
    if (b === 0) return by(l, K(a), at(rules.addZero, K(a)));
    if (sys.const) {
      const step = by(l, A(C('S', Fn(Nat, Nat)), plus(K(a), K(b - 1))), at('+_S', K(a), K(b - 1)));
      return chain(step, inside(x => A(C('S', Fn(Nat, Nat)), x), addK(a, b - 1)));
    }
    if (a === 0) return by(l, K(b), at(rules.zeroAdd, K(b)));
    if (b === 1) return same(l);
    return chain(back(by(plus(plus(K(a), K(b - 1)), one), l, at(rules.addAssoc, K(a), K(b - 1), one))), inside(x => plus(x, one), addK(a, b - 1)));
  };
  const mulK = (a, b) => {
    const l = times(K(a), K(b));
    if (b === 0) return by(l, zero, at(rules.mulZero, K(a)));
    if (b === 1) return by(l, K(a), at(rules.mulOne, K(a)));
    const split = sys.const ? by(l, plus(times(K(a), K(b - 1)), K(a)), at('*_S', K(a), K(b - 1)))
      : chain(by(l, plus(times(K(a), K(b - 1)), times(K(a), one)), at(rules.mulAdd, K(a), K(b - 1), one)), inside(x => plus(times(K(a), K(b - 1)), x), by(times(K(a), one), K(a), at(rules.mulOne, K(a)))));
    return chain(split, inside(x => plus(x, K(a)), mulK(a, b - 1)), addK(a * (b - 1), a));
  };

  // ── the tidy form: c₁·(x·(y·1)) + (c₂·(…) + 0), biggest pieces in a fixed order ──
  const atoms = [];
  const atomOf = t => { const i = atoms.findIndex(a => aeq(a, t)); return i >= 0 ? i : atoms.push(t) - 1; };
  const M = m => m.reduceRight((r, i) => times(atoms[i], r), one);
  const mono = ([c, m]) => times(K(c), M(m));
  const P = p => p.reduceRight((r, x) => plus(mono(x), r), zero);
  const cmp = (a, b) => a.length - b.length || a.map((x, i) => x - b[i]).find(Boolean) || 0;

  const swapL = (a, b, c) => chain(               // a + (b + c) = b + (a + c)
    back(by(plus(plus(a, b), c), plus(a, plus(b, c)), at(rules.addAssoc, a, b, c))),
    inside(x => plus(x, c), by(plus(a, b), plus(b, a), at(rules.addComm, a, b))),
    by(plus(plus(b, a), c), plus(b, plus(a, c)), at(rules.addAssoc, b, a, c)));
  const swapM = (a, b, c) => chain(               // a · (b · c) = b · (a · c)
    back(by(times(times(a, b), c), times(a, times(b, c)), at(rules.mulAssoc, a, b, c))),
    inside(x => times(x, c), by(times(a, b), times(b, a), at(rules.mulComm, a, b))),
    by(times(times(b, a), c), times(b, times(a, c)), at(rules.mulAssoc, b, a, c)));

  // P(p) + P(q) = P(sum)
  const add = (p, q) => {
    if (!p.length) return [q, by(plus(zero, P(q)), P(q), at(rules.zeroAdd, P(q)))];
    if (!q.length) return [p, by(plus(P(p), zero), P(p), at(rules.addZero, P(p)))];
    const [x, ...ps] = p, [y, ...qs] = q, o = cmp(x[1], y[1]);
    if (o < 0) {
      const [r, e] = add(ps, q);
      return [[x, ...r], chain(by(plus(P(p), P(q)), plus(mono(x), plus(P(ps), P(q))), at(rules.addAssoc, mono(x), P(ps), P(q))), inside(z => plus(mono(x), z), e))];
    }
    if (o > 0) {
      const [r, e] = add(p, qs);
      return [[y, ...r], chain(swapL(P(p), mono(y), P(qs)), inside(z => plus(mono(y), z), e))];
    }
    // same letters: add the counts in front.  (x + p') + (y + q') = (x + y) + (p' + q')
    const [r, e] = add(ps, qs), c = x[0] + y[0], m = M(x[1]);
    const gather = chain(
      by(plus(P(p), P(q)), plus(mono(x), plus(P(ps), P(q))), at(rules.addAssoc, mono(x), P(ps), P(q))),
      inside(z => plus(mono(x), z), swapL(P(ps), mono(y), P(qs))),
      back(by(plus(plus(mono(x), mono(y)), plus(P(ps), P(qs))), plus(mono(x), plus(mono(y), plus(P(ps), P(qs)))), at(rules.addAssoc, mono(x), mono(y), plus(P(ps), P(qs))))));
    const join = chain(back(by(times(plus(K(x[0]), K(y[0])), m), plus(mono(x), mono(y)), at(rules.addMul, K(x[0]), K(y[0]), m))), inside(z => times(z, m), addK(x[0], y[0])));
    return [[[c, x[1]], ...r], chain(gather, both(plus, join, e))];
  };
  // M(a) · M(b) = M(ab)
  const mulM = (a, b) => {
    if (!a.length) return [b, by(times(one, M(b)), M(b), at(rules.oneMul, M(b)))];
    if (!b.length) return [a, by(times(M(a), one), M(a), at(rules.mulOne, M(a)))];
    const [x, ...as] = a, [y, ...bs] = b;
    if (x <= y) {
      const [r, e] = mulM(as, b);
      return [[x, ...r], chain(by(times(M(a), M(b)), times(atoms[x], times(M(as), M(b))), at(rules.mulAssoc, atoms[x], M(as), M(b))), inside(z => times(atoms[x], z), e))];
    }
    const [r, e] = mulM(a, bs);
    return [[y, ...r], chain(swapM(M(a), atoms[y], M(bs)), inside(z => times(atoms[y], z), e))];
  };
  // one piece times one piece:  (c·m)·(d·n) = (cd)·(mn)
  const mul1 = (x, y) => {
    const [c, m] = x, [d, n] = y, [r, e] = mulM(m, n), Mm = M(m), Mn = M(n);
    const shuffle = chain(
      by(times(mono(x), mono(y)), times(K(c), times(Mm, mono(y))), at(rules.mulAssoc, K(c), Mm, mono(y))),
      inside(z => times(K(c), z), swapM(Mm, K(d), Mn)),
      back(by(times(times(K(c), K(d)), times(Mm, Mn)), times(K(c), times(K(d), times(Mm, Mn))), at(rules.mulAssoc, K(c), K(d), times(Mm, Mn)))));
    return [[c * d, r], chain(shuffle, both(times, mulK(c, d), e))];
  };
  const scale = (x, q) => {                       // mono(x) · P(q)
    if (!q.length) return [[], by(times(mono(x), zero), zero, at(rules.mulZero, mono(x)))];
    const [y, ...qs] = q, [h, e] = mul1(x, y), [r, d] = scale(x, qs);
    const single = by(plus(mono(h), zero), mono(h), at(rules.addZero, mono(h)));
    const [sum, s] = add([h], r);
    return [sum, chain(by(times(mono(x), P(q)), plus(times(mono(x), mono(y)), times(mono(x), P(qs))), at(rules.mulAdd, mono(x), mono(y), P(qs))), both(plus, chain(e, back(single)), d), s)];
  };
  const mul = (p, q) => {
    if (!p.length) return [[], by(times(zero, P(q)), zero, at(rules.zeroMul, P(q)))];
    const [x, ...ps] = p, [a, e] = scale(x, q), [b, d] = mul(ps, q), [sum, s] = add(a, b);
    return [sum, chain(by(times(P(p), P(q)), plus(times(mono(x), P(q)), times(P(ps), P(q))), at(rules.addMul, mono(x), P(ps), P(q))), both(plus, e, d), s)];
  };
  const constant = n => {
    if (n === 0) return [[], same(zero)];
    return [[[n, []]], chain(back(by(times(K(n), one), K(n), at(rules.mulOne, K(n)))), back(by(plus(times(K(n), one), zero), times(K(n), one), at(rules.addZero, times(K(n), one)))))];
  };
  const parts = (t, name) => (t.k === 'app' && t.f.k === 'app' && t.f.f.k === 'con' && t.f.f.name === name ? [t.f.x, t.x] : null);
  const isS = t => t.k === 'app' && t.f.k === 'con' && t.f.name === 'S';

  let budget = 4000;
  const tidy = t => {                             // [p, proof that t = P(p)]
    if (--budget < 0) throw new RangeError('too big');
    const n = sys.isConst(t);
    if (n !== null) return constant(n);
    let q;
    if (isS(t)) {                                 // n⁺ is n + 1
      const e = back(chain(by(plus(t.x, one), A(t.f, plus(t.x, zero)), at('+_S', t.x, zero)), inside(x => A(t.f, x), by(plus(t.x, zero), t.x, at('+_0', t.x)))));
      const [p, d] = tidy(plus(t.x, one));
      return [p, chain(e, d)];
    }
    if ((q = parts(t, sys.plus))) { const [a, d] = tidy(q[0]), [b, e] = tidy(q[1]), [r, s] = add(a, b); return [r, chain(both(plus, d, e), s)]; }
    if ((q = parts(t, sys.times))) { const [a, d] = tidy(q[0]), [b, e] = tidy(q[1]), [r, s] = mul(a, b); return [r, chain(both(times, d, e), s)]; }
    if ((q = parts(t, sys.power))) {
      // x^(n+1) = xⁿ · x, as far as the exponent allows
      const ex = isNum(q[1]), pow = e => A(t.f.f, q[0], e);
      if (ex === 0) { const [p, d] = constant(1); return [p, chain(by(t, one, at(rules.powZero, q[0])), d)]; }
      let down = null, pre = same(t);
      if (isS(q[1])) down = q[1].x;
      else {
        const e = parts(q[1], '+'), k = e && isNum(e[1]);
        if (k >= 1) {                             // x^(n + (k+1)) = x^((n + k)⁺)
          down = k === 1 ? e[0] : A(e[0] && q[1].f, num(k - 1));
          const E = x => pow(x), S = x => A(C('S', Fn(Nat, Nat)), x);
          const up = { l: q[1], r: S(A(q[1].f, num(k - 1))), p: at('+_S', e[0], num(k - 1)) };
          const toE = (x, y, p) => by(E(x), E(y), { r: 'subst', f: L(Nat, eq(ty, E(x), E(B(0)))), p, q: { r: 'refl', t: E(x) } });
          pre = toE(up.l, up.r, up.p);
          if (k === 1) pre = chain(pre, by(E(up.r), E(S(e[0])), { r: 'subst', f: L(Nat, eq(ty, E(up.r), E(S(B(0))))), p: at('+_0', e[0]), q: { r: 'refl', t: E(up.r) } }));
        }
      }
      if (down) {
        const step = by(pow(A(C('S', Fn(Nat, Nat)), down)), times(pow(down), q[0]), at(rules.powSucc, q[0], down));
        const [p, d] = tidy(times(pow(down), q[0]));
        return [p, chain(pre, step, d)];
      }
    }
    // counting in the other system: (n+1) counted out is n counted out, plus one
    if (!sys.const && t.k === 'app' && t.f.k === 'con' && t.f.name === 'count') {
      const k = isNum(t.x), cnt = e => A(t.f, e);
      if (k === 0) return [[], by(t, zero, thm('count_0'))];
      if (isS(t.x)) { const [p, d] = tidy(plus(cnt(t.x.x), one)); return [p, chain(by(t, plus(cnt(t.x.x), one), at('count_S', t.x.x)), d)]; }
      const e = parts(t.x, '+');
      if (e && isNum(e[1]) === 1 && theory.has('count_next')) { const [p, d] = tidy(plus(cnt(e[0]), one)); return [p, chain(by(t, plus(cnt(e[0]), one), at('count_next', e[0])), d)]; }
    }
    // anything else is treated as a single letter
    const i = atomOf(t), m = times(t, one), k1 = times(one, m);
    return [[[1, [i]]], chain(back(by(times(t, one), t, at(rules.mulOne, t))), back(by(k1, m, at(rules.oneMul, m))), back(by(plus(k1, zero), k1, at(rules.addZero, k1))))];
  };

  let a, b;
  try { a = tidy(s); b = tidy(t); } catch (e) { if (e instanceof RangeError) return { why: 'That is too big to multiply out here.' }; throw e; }
  const equal = a[0].length === b[0].length && a[0].every((x, i) => x[0] === b[0][i][0] && cmp(x[1], b[0][i][1]) === 0);
  if (!equal) return { why: 'The two sides aren’t the same yet, even after multiplying everything out.', left: a[0], right: b[0], atoms };
  const e = chain(a[1], back(b[1]));
  return { proof: e.p ?? { r: 'refl', t: s } };
}
