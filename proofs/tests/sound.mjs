// sound.mjs — tries to cheat. Both checkers must accept every real proof and refuse
// every broken one, and must never disagree. node tests/sound.mjs
import { build } from '../js/build.js';
import { foundations } from '../js/library.js';
import { recheck } from '../js/recheck.js';
import { V, A, L, B, C, Fn, Prop, Nat, TV, imp, and, or, not, iff, bot, all, ex, eq, op, aeq } from '../js/kernel.js';

let bad = 0;
const check = (what, ok, more = '') => { console.log(ok ? '✓' : '✗', what, more); if (!ok) bad++; };
const lib = build(), n = recheck(lib.entries), theorems = lib.entries.filter(e => e.kind === 'theorem');
check('both checkers accept the whole journey', n.theorems === theorems.length, `${n.theorems} theorems, ${n.steps} steps`);

const base = foundations(), first = prop => { try { const o = base.theory.check(prop, first.p); return !o.holes.length; } catch { return false; } };
const second = (entries, prop, proof) => { try { recheck([...entries, { kind: 'theorem', name: 'cheat', prop, proof }]); return true; } catch { return false; } };
const refused = (what, prop, proof) => { first.p = proof; const a = first(prop), b = second(base.entries, prop, proof); check(`refuses ${what}`, !a && !b); };
const P = V('P', Prop), Q = V('Q', Prop), U = TV('U'), h = x => ({ r: 'hyp', h: x }), F = V('F', Fn(U, Prop)), x = V('x', U);
const close = (vars, p) => vars.reduceRight((q, v) => ({ r: 'allI', x: v.name, ty: v.ty, p: q }), p), closed = (vars, s) => vars.reduceRight((t, v) => all(v.name, v.ty, t), s);
const claim = (what, vars, s, p) => refused(what, closed(vars, s), close(vars, p));
claim('P from nothing', [P], P, h('a'));
claim('Q → P from P → Q', [P, Q], imp(imp(P, Q), imp(Q, P)), { r: 'impI', h: 'a', a: imp(P, Q), p: { r: 'impI', h: 'b', a: Q, p: { r: 'impE', p: h('a'), q: h('b') } } });
claim('P and Q from P or Q', [P, Q], imp(or(P, Q), and(P, Q)), { r: 'impI', h: 'a', a: or(P, Q), p: { r: 'andI', p: { r: 'andL', p: h('a') }, q: { r: 'andR', p: h('a') } } });
claim('everyone from someone', [F], imp(ex('x', U, A(F, x)), all('x', U, A(F, x))), { r: 'impI', h: 'a', a: ex('x', U, A(F, x)), p: { r: 'allI', x: 'x', ty: U, p: { r: 'exE', p: h('a'), x: 'x', h: 'b', q: h('b') } } });
claim('a gap passed off as a proof', [P], P, { r: 'hole', id: 'g', goal: P });
claim('a theorem that isn’t there', [P], P, { r: 'thm', name: 'trust_me' });
refused('0 = 1 by definition', eq(Nat, C('0', Nat), A(C('S', Fn(Nat, Nat)), C('0', Nat))), { r: 'refl', t: C('0', Nat) });
refused('falsehood as a statement about itself', bot, { r: 'notE', p: h('a'), q: h('a') });

// break real proofs in thousands of small ways: whatever one checker says, the other must say too
let seed = 7; const rnd = k => (seed = (seed * 48271) % 2147483647) % k;
const nodes = p => { const out = []; const go = (q, path) => { out.push([q, path]); for (const k of ['p', 'q', 's']) if (q[k]?.r) go(q[k], [...path, k]); }; go(p, []); return out; };
const put = (p, path, q) => (path.length ? { ...p, [path[0]]: put(p[path[0]], path.slice(1), q) } : q);
const small = theorems.filter(t => JSON.stringify(t.proof).length < 60000);
let same = 0, still = 0, differ = 0;
for (let i = 0; i < 4000; i++) {
  const at = rnd(small.length), t = small[at], ns = nodes(t.proof), [q, path] = ns[rnd(ns.length)], [r] = ns[rnd(ns.length)];
  const swaps = { andL: 'andR', andR: 'andL', iffL: 'iffR', iffR: 'iffL', orL: 'orR', orR: 'orL', impE: 'notE', notE: 'impE' };
  const broken = rnd(3) === 0 && swaps[q.r] ? { ...q, r: swaps[q.r], ...(q.r === 'orL' ? { a: q.b } : q.r === 'orR' ? { b: q.a } : {}) } : rnd(2) && q.p?.r && q.q?.r ? { ...q, p: q.q, q: q.p } : r;
  const proof = put(t.proof, path, broken);
  // the first checker knows the whole journey; the second is given what came before
  let a, b; try { a = !lib.theory.check(t.prop, proof).holes.length; } catch { a = false; }
  try { recheckOne(t, proof); b = true; } catch { b = false; }
  if (a === b) same++; else differ++; if (a && b) still++;
}
function recheckOne(t, proof) { const uses = new Set(nodes(proof).filter(([q]) => q.r === 'thm').map(([q]) => q.name)); recheck([...lib.entries.filter(e => e.kind !== 'theorem' || uses.has(e.name)).map(e => (e.kind === 'theorem' ? { kind: 'axiom', name: e.name, prop: e.prop } : e)), { kind: 'theorem', name: 'try', prop: t.prop, proof }]); }
check('the checkers agree on 4,000 tampered proofs', !differ, `${same} agree, ${differ} differ, ${still} of them were still good proofs`);

// a proof that survives tampering must still prove its own statement: test small logic by truth table
const letters = ['P', 'Q', 'R'], tv = (t, e) => { let q; if (t.k === 'var') return e[t.name]; if (t.k === 'con') return t.name === '⊤'; if ((q = op(t, '¬'))) return !tv(q[0], e); for (const [o, f] of [['∧', (a, b) => a && b], ['∨', (a, b) => a || b], ['→', (a, b) => !a || b], ['↔', (a, b) => a === b]]) if ((q = op(t, o))) return f(tv(q[0], e), tv(q[1], e)); throw 0; };
let logic = 0;
for (const t of theorems) { let s = t.prop, q, ok = true; const vs = []; while ((q = op(s, '∀')) && q[0].k === 'lam' && q[0].ty === Prop) { const v = letters[vs.length]; vs.push(v); s = sub(q[0].body, V(v, Prop), 0); } try { for (let m = 0; m < 2 ** vs.length; m++) if (!tv(s, Object.fromEntries(vs.map((v, i) => [v, !!(m >> i & 1)])))) ok = false; } catch { continue; } if (vs.length) { logic++; if (!ok) check(`${t.name} is true in every case`, false); } }
function sub(t, v, j) { return t.k === 'bv' ? (t.i === j ? v : t) : t.k === 'app' ? A(sub(t.f, v, j), sub(t.x, v, j)) : t.k === 'lam' ? L(t.ty, sub(t.body, v, j + 1)) : t; }
check('pure logic theorems hold in every row of their truth tables', logic > 10, `${logic} checked`);
void [B, not, iff, aeq];
console.log(bad ? `${bad} failed` : 'all good'); process.exit(bad ? 1 : 0);
