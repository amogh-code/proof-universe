// lean.js — writes our proofs out for Lean 4, a proof checker used by professional
// mathematicians. Nothing here is trusted: Lean reads the result and makes up its own mind.
import { isNum, freeNames } from './syntax.js';

const HEADER = `-- Proof universe: every theorem in the journey, written out as plain Lean 4.
-- No Mathlib, no tactics: each proof is the exact one the game keeps, step by step.
-- Check it yourself:  lean ProofUniverse.lean
set_option linter.unusedVariables false
set_option maxRecDepth 100000
set_option maxHeartbeats 0
namespace ProofUniverse

-- What the game calls its starting rules are ordinary theorems about Lean's own numbers.
theorem succ_ne_zero : ∀ n : Nat, ¬(Nat.succ n = 0) := fun n => Nat.succ_ne_zero n
theorem succ_inj : ∀ m n : Nat, Nat.succ m = Nat.succ n → m = n := fun _ _ h => Nat.succ.inj h
theorem induction : ∀ P : Nat → Prop, P 0 → (∀ n : Nat, P n → P (Nat.succ n)) → ∀ n : Nat, P n :=
  fun P h0 hs n => Nat.rec (motive := P) h0 hs n
theorem either_or : ∀ P : Prop, P ∨ ¬P := Classical.em
theorem same_statement : ∀ P Q : Prop, (P ↔ Q) → P = Q := fun _ _ h => propext h
theorem same_function {U V : Type} : ∀ f g : U → V, (∀ x : U, f x = g x) → f = g := fun _ _ h => funext h

-- Any group, and any commutative ring. Theorems about them hold for every one there is.
class Grp (G : Type) where
  mul : G → G → G
  e : G
  inv : G → G
  assoc : ∀ a b c : G, mul (mul a b) c = mul a (mul b c)
  id : ∀ a : G, mul e a = a
  undo : ∀ a : G, mul (inv a) a = e
theorem group_assoc {G : Type} [Grp G] : ∀ a b c : G, Grp.mul (Grp.mul a b) c = Grp.mul a (Grp.mul b c) := Grp.assoc
theorem group_id {G : Type} [Grp G] : ∀ a : G, Grp.mul Grp.e a = a := Grp.id
theorem group_inv {G : Type} [Grp G] : ∀ a : G, Grp.mul (Grp.inv a) a = Grp.e := Grp.undo
class Rng (R : Type) where
  add : R → R → R
  mul : R → R → R
  zero : R
  one : R
  add_comm : ∀ a b : R, add a b = add b a
  add_assoc : ∀ a b c : R, add (add a b) c = add a (add b c)
  add_zero : ∀ a : R, add a zero = a
  mul_comm : ∀ a b : R, mul a b = mul b a
  mul_assoc : ∀ a b c : R, mul (mul a b) c = mul a (mul b c)
  mul_one : ∀ a : R, mul a one = a
  mul_zero : ∀ a : R, mul a zero = zero
  mul_add : ∀ a b c : R, mul a (add b c) = add (mul a b) (mul a c)
theorem ring_add_comm {R : Type} [Rng R] : ∀ a b : R, Rng.add a b = Rng.add b a := Rng.add_comm
theorem ring_add_assoc {R : Type} [Rng R] : ∀ a b c : R, Rng.add (Rng.add a b) c = Rng.add a (Rng.add b c) := Rng.add_assoc
theorem ring_add_zero {R : Type} [Rng R] : ∀ a : R, Rng.add a Rng.zero = a := Rng.add_zero
theorem ring_mul_comm {R : Type} [Rng R] : ∀ a b : R, Rng.mul a b = Rng.mul b a := Rng.mul_comm
theorem ring_mul_assoc {R : Type} [Rng R] : ∀ a b c : R, Rng.mul (Rng.mul a b) c = Rng.mul a (Rng.mul b c) := Rng.mul_assoc
theorem ring_mul_one {R : Type} [Rng R] : ∀ a : R, Rng.mul a Rng.one = a := Rng.mul_one
theorem ring_mul_zero {R : Type} [Rng R] : ∀ a : R, Rng.mul a Rng.zero = Rng.zero := Rng.mul_zero
theorem ring_mul_add {R : Type} [Rng R] : ∀ a b c : R, Rng.mul a (Rng.add b c) = Rng.add (Rng.mul a b) (Rng.mul a c) := Rng.mul_add
`;

const CONST = {
  'S': 'Nat.succ', '+': 'Nat.add', '*': 'Nat.mul', '^': 'Nat.pow',
  '*ᴳ': '@Grp.mul G _', 'e': '@Grp.e G _', 'inv': '@Grp.inv G _',
  '+ᴿ': '@Rng.add R _', '*ᴿ': '@Rng.mul R _', '0ᴿ': '@Rng.zero R _', '1ᴿ': '@Rng.one R _',
};
const NAME = {
  '!': 'factorial', '≤': 'AtMost', '<': 'Below', '∣': 'Divides', even: 'Even', odd: 'Odd', prime: 'Prime', '∈': 'In', '⊆': 'Sub', '∪': 'Union', '∩': 'Inter',
  'ᶜ': 'Compl', '∅': 'Empty', univ: 'Univ', '∘': 'Comp', '^ᴿ': 'rpow', tri: 'tri', odds: 'odds', pows: 'pows', cubes: 'cubes',
};
const INFIX = { '+': '+', '*': '*', '^': '^' };
const thmName = n => n.replace(/^(\S+)_(0|S)$/, (_, c, k) => `${({ '+': 'add', '*': 'mul', '^': 'pow' })[c] ?? NAME[c] ?? c}_${k === '0' ? 'zero' : 'succ'}_rule`);
const RECURSES = { '+': 'add', '*': 'mul', '^': 'pow' };

const type = ty => (ty.k === 'fn' ? `(${type(ty.a)} → ${type(ty.b)})` : ty.name);

// every kind of thing a theorem talks about has to be named in Lean
function kinds(entry, seen) {
  const tv = new Set();
  let G = false, R = false;
  const ty = t => { if (t.k === 'fn') { ty(t.a); ty(t.b); } else if (t.k === 'tv') tv.add(t.name); else if (t.name === 'G') G = true; else if (t.name === 'R') R = true; };
  const tm = t => { if (t.ty) ty(t.ty); if (t.k === 'app') { tm(t.f); tm(t.x); } else if (t.k === 'lam') tm(t.body); };
  tm(entry);
  return { tv: [...tv].sort(), G, R };
}

export function leanFile(entries, { only } = {}) {
  const kindOf = new Map();         // constant or theorem → what it needs
  const out = [HEADER];
  const binders = k => [...k.tv.map(u => `{${u} : Type}`), ...(k.G ? ['{G : Type} [Grp G]'] : []), ...(k.R ? ['{R : Type} [Rng R]'] : [])].join(' ');
  const term = (t, env) => {
    const n = isNum(t);
    if (n !== null) return String(n);
    switch (t.k) {
      case 'bv': return env[t.i];
      case 'var': return safe(t.name);
      case 'con': return constant(t);
      case 'lam': { const x = fresh(t.hint, env, t.body); return `(fun (${x} : ${type(t.ty)}) => ${term(t.body, [x, ...env])})`; }
    }
    let h = t; const a = [];
    while (h.k === 'app') { a.unshift(h.x); h = h.f; }
    if (h.k === 'con') {
      const go = x => term(x, env);
      if ((h.name === '∀' || h.name === '∃') && a.length === 1) {
        const q = h.name === '∀' ? '∀' : '∃';
        if (a[0].k === 'lam') { const x = fresh(a[0].hint, env, a[0].body); return `(${q} ${x} : ${type(a[0].ty)}, ${term(a[0].body, [x, ...env])})`; }
        const x = fresh('x', env, a[0]);
        return `(${q} ${x} : ${type(h.ty.a.a)}, ${go(a[0])} ${x})`;
      }
      if (h.name === '=' && a.length === 2) return `(@Eq ${type(h.ty.a)} ${go(a[0])} ${go(a[1])})`;
      if (h.name === '¬' && a.length === 1) return `(¬${go(a[0])})`;
      if (['→', '∧', '∨', '↔'].includes(h.name) && a.length === 2) return `(${go(a[0])} ${h.name} ${go(a[1])})`;
      if (INFIX[h.name] && a.length === 2) return `(${go(a[0])} ${INFIX[h.name]} ${go(a[1])})`;
    }
    return `(${term(h, env)} ${a.map(x => term(x, env)).join(' ')})`;
  };
  const LOGIC = { '⊥': 'False', '⊤': 'True', '→': '(fun p q : Prop => p → q)', '∧': 'And', '∨': 'Or', '¬': 'Not', '↔': 'Iff' };
  const constant = t => {
    if (LOGIC[t.name]) return LOGIC[t.name];
    if (t.name === '=') return `@Eq ${type(t.ty.a)}`;
    if (t.name === '∀') return `(fun P : ${type(t.ty.a)} => ∀ x, P x)`;
    if (t.name === '∃') return `@Exists ${type(t.ty.a.a)}`;
    if (CONST[t.name]) return CONST[t.name][0] === '@' ? `(${CONST[t.name]})` : CONST[t.name];
    const k = kindOf.get(t.name);
    if (!k) throw new Error(`no Lean name for ${t.name}`);
    if (!k.tv.length && !k.G && !k.R) return NAME[t.name] ?? t.name;
    const m = {};
    const go = (p, q) => { if (p.k === 'tv') m[p.name] = q; else if (p.k === 'fn') { go(p.a, q.a); go(p.b, q.b); } };
    go(k.ty, t.ty);
    return `(@${NAME[t.name] ?? t.name}${k.tv.map(u => ` ${type(m[u])}`).join('')}${k.G ? ' G _' : ''}${k.R ? ' R _' : ''})`;
  };
  const RESERVED = new Set(['e', 'open', 'at', 'in', 'from', 'true', 'fun', 'end', 'have', 'show', 'by', 'S', 'G', 'R', 'U', 'V', 'W', 'fill']);
  const safe = n => { const s = n.replace(/·/g, '_').replace(/[₀-₉]/g, d => '_' + '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)); return RESERVED.has(s) ? `${s}'` : s; };
  // a name for a bound variable that nothing inside its scope already uses
  const fresh = (hint, env, body) => {
    const used = new Set(env);
    if (body) for (const n of freeNames(body)) used.add(safe(n));
    let n = safe(hint && !hint.startsWith('_') ? hint : 'x');
    while (used.has(n)) n += "'";
    return n;
  };
  const proof = p => {
    switch (p.r) {
      case 'hyp': return safe(hid(p.h));
      case 'thm': {
        const k = kindOf.get(p.name), n = thmName(p.name);
        if (!k || (!k.tv.length && !k.G && !k.R)) return n;
        return `(@${n}${k.tv.map(u => ` ${type(p.ty?.[u] ?? { name: u })}`).join('')}${k.G ? ' G _' : ''}${k.R ? ' R _' : ''})`;
      }
      case 'impI': return `(fun (${hid(p.h)} : ${term(p.a, [])}) => ${proof(p.p)})`;
      case 'impE': return `(${proof(p.p)} ${proof(p.q)})`;
      case 'andI': return `(And.intro ${proof(p.p)} ${proof(p.q)})`;
      case 'andL': return `(And.left ${proof(p.p)})`;
      case 'andR': return `(And.right ${proof(p.p)})`;
      case 'orL': return `(@Or.inl _ ${term(p.b, [])} ${proof(p.p)})`;
      case 'orR': return `(@Or.inr ${term(p.a, [])} _ ${proof(p.p)})`;
      case 'orE': return `(Or.elim ${proof(p.p)} (fun ${hid(p.h)} => ${proof(p.q)}) (fun ${hid(p.h)} => ${proof(p.s)}))`;
      case 'notI': return `(show ¬${term(p.a, [])} from (fun (${hid(p.h)} : ${term(p.a, [])}) => ${proof(p.p)}))`;
      case 'notE': return `(show False from ${proof(p.p)} ${proof(p.q)})`;
      case 'botE': return `(@False.elim ${term(p.a, [])} ${proof(p.p)})`;
      case 'topI': return 'True.intro';
      case 'iffI': return `(Iff.intro ${proof(p.p)} ${proof(p.q)})`;
      case 'iffL': return `(Iff.mp ${proof(p.p)})`;
      case 'iffR': return `(Iff.mpr ${proof(p.p)})`;
      case 'allI': return `(fun (${safe(p.x)} : ${type(p.ty)}) => ${proof(p.p)})`;
      case 'allE': return `(${proof(p.p)} ${term(p.t, [])})`;
      case 'exI': return `(@Exists.intro ${type(p.f.ty)} ${term(p.f, [])} ${term(p.t, [])} ${proof(p.p)})`;
      case 'exE': return `(Exists.elim ${proof(p.p)} (fun ${safe(p.x)} ${hid(p.h)} => ${proof(p.q)}))`;
      case 'refl': return `(Eq.refl ${term(p.t, [])})`;
      case 'subst': return `(@Eq.subst ${type(p.f.ty)} ${term(p.f, [])} _ _ ${proof(p.p)} ${proof(p.q)})`;
      case 'conv': return `(show ${term(p.a, [])} from ${proof(p.p)})`;
    }
    throw new Error(`no Lean for ${p.r}`);
  };
  const hid = h => `h_${h.replace(/\W/g, '_')}`;

  const want = only && closure(entries, only);
  let count = 0;
  for (const e of entries) {
    if (e.kind === 'symbol') { kindOf.set(e.name, { tv: [], G: false, R: false, ty: e.ty }); continue; }
    if (e.kind === 'define') {
      const k = kinds(e.body); k.ty = typeOf(e.body); kindOf.set(e.name, k);
      out.push(`def ${NAME[e.name] ?? e.name} ${binders(k)}: ${type(k.ty)} := ${term(e.body, [])}`.replace(/ +/g, ' '));
      continue;
    }
    if (e.kind === 'recurse') {
      const k = kinds(e.start), name = NAME[e.name] ?? e.name;
      const params = []; let b = e.start;
      for (let i = 0; i < e.k; i++) { params.push(b.ty); b = b.body; }
      const res = typeOf(e.step, e.k + 2);
      k.ty = [...params, { k: 'base', name: 'Nat' }].reduceRight((r, a) => ({ k: 'fn', a, b: r }), res);
      kindOf.set(e.name, k);
      const zero = `${e.name}_0`, suc = `${e.name}_S`, kk = { ...k };
      kindOf.set(zero, kk); kindOf.set(suc, kk);
      const xs = params.map((_, i) => `a${i + 1}`), self = RECURSES[e.name] ? `Nat.${RECURSES[e.name]}` : `@${name}${k.G ? ' G _' : ''}${k.R ? ' R _' : ''}`;
      if (!RECURSES[e.name]) {
        out.push(`def ${name} ${binders(k)}: ${type(k.ty)}\n  | ${[...xs, '0'].join(', ')} => ${term(app(e.start, xs), [])}\n  | ${[...xs, 'Nat.succ n'].join(', ')} => ${apply(term(e.step, []), [...xs, 'n', `(${self}${xs.map(x => ' ' + x).join('')} n)`])}`.replace(/  +:/g, ' :'));
      }
      const bs = params.map((t, i) => `(${xs[i]} : ${type(t)})`).join(' ');
      const all = bs ? `∀ ${bs}, ` : '', fun = xs.length ? `fun ${xs.join(' ')} => ` : '';
      const apply0 = `${self}${xs.map(x => ' ' + x).join('')}`;
      out.push(`theorem ${thmName(zero)} ${binders(k)}: ${all}${apply0} 0 = ${apply(term(e.start, []), xs)} := ${fun}rfl`);
      out.push(`theorem ${thmName(suc)} ${binders(k)}: ${bs ? `∀ ${bs} (n : Nat), ` : '∀ n : Nat, '}${apply0} (Nat.succ n) = ${apply(term(e.step, []), [...xs, 'n', `(${apply0} n)`])} := fun ${[...xs, 'n'].join(' ')} => rfl`);
      continue;
    }
    if (e.kind === 'axiom') { kindOf.set(e.name, kinds(e.prop)); continue; }
    const k = kinds(e.prop);
    kindOf.set(e.name, k);
    if (want && !want.has(e.name)) continue;
    count++;
    out.push(`theorem ${thmName(e.name)} ${binders(k)}: ${term(e.prop, [])} :=\n  ${proof(e.proof)}`);
  }
  out.push('\nend ProofUniverse');
  return { text: out.join('\n') + '\n', count };
}
const apply = (f, xs) => (xs.length ? `(${f} ${xs.join(' ')})` : f);
const app = (f, xs) => { let t = f; for (const x of xs) t = instName(t, x); return t; };
const instName = (lam, x) => {
  const go = (t, d) => (t.k === 'bv' ? (t.i === d ? { k: 'var', name: x, ty: lam.ty } : t.i > d ? { k: 'bv', i: t.i - 1 } : t) : t.k === 'app' ? { k: 'app', f: go(t.f, d), x: go(t.x, d) } : t.k === 'lam' ? { ...t, body: go(t.body, d + 1) } : t);
  return go(lam.body, 0);
};
function typeOf(t, strip = 0, bound = []) {
  const go = (t, b) => (t.k === 'bv' ? b[t.i] : t.k === 'app' ? go(t.f, b).b : t.k === 'lam' ? { k: 'fn', a: t.ty, b: go(t.body, [t.ty, ...b]) } : t.ty);
  let ty = go(t, bound);
  while (strip-- > 0) ty = ty.b;
  return ty;
}
// a theorem and everything it rests on
export function closure(entries, name) {
  const by = new Map(entries.filter(e => e.kind === 'theorem').map(e => [e.name, e])), seen = new Set();
  const visit = n => {
    if (seen.has(n) || !by.has(n)) return;
    seen.add(n);
    const walk = p => { if (p.r === 'thm') visit(p.name); for (const k of ['p', 'q', 's']) if (p[k]?.r) walk(p[k]); };
    walk(by.get(n).proof);
  };
  visit(name);
  return seen;
}
