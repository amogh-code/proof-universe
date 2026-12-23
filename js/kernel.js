// kernel.js — the proof checker. This is the only file you have to trust.
//
// Everything else in Proof universe (the game, the hints, the algebra tool) may be
// as clever or as buggy as it likes: whatever it produces is a proof object, and a
// proof object counts for nothing until infer() below has walked over all of it.
//
// The logic is simply typed higher-order logic, written as natural deduction. There
// are 24 rules. Each one is a few lines in the big switch, so you can read them all.

// ── Types: what kind of thing something is ──────────────────────────────────────
export const Base = name => ({ k: 'base', name });        // a fixed kind: Prop, Nat, …
export const TV = name => ({ k: 'tv', name });            // “any kind you like”
export const Fn = (a, b) => ({ k: 'fn', a, b });          // functions from a to b
export const Prop = Base('Prop');                         // statements
export const Nat = Base('Nat');                           // counting numbers

export function tyEq(s, t) {
  if (s === t) return true;
  if (s.k !== t.k) return false;
  return s.k === 'fn' ? tyEq(s.a, t.a) && tyEq(s.b, t.b) : s.name === t.name;
}
export function tySubst(ty, m) {
  if (ty.k === 'fn') return Fn(tySubst(ty.a, m), tySubst(ty.b, m));
  return ty.k === 'tv' && Object.hasOwn(m, ty.name) ? m[ty.name] : ty;
}
// is `ty` an instance of `pattern`? records what each TV stands for in m
function tyMatch(pattern, ty, m) {
  if (pattern.k === 'tv') {
    if (Object.hasOwn(m, pattern.name)) return tyEq(m[pattern.name], ty);
    m[pattern.name] = ty;
    return true;
  }
  if (pattern.k !== ty.k) return false;
  return pattern.k === 'fn'
    ? tyMatch(pattern.a, ty.a, m) && tyMatch(pattern.b, ty.b, m)
    : pattern.name === ty.name;
}
const tyVars = (ty, out = new Set()) => {
  if (ty.k === 'fn') { tyVars(ty.a, out); tyVars(ty.b, out); }
  if (ty.k === 'tv') out.add(ty.name);
  return out;
};
export const showTy = ty =>
  ty.k === 'fn' ? `(${showTy(ty.a)}→${showTy(ty.b)})` : ty.k === 'tv' ? `'${ty.name}` : ty.name;

// ── Terms: numbers, statements, functions ───────────────────────────────────────
// A variable bound by λ is written as a count of the λs between it and its binder,
// so two statements that differ only in the names of bound variables are identical.
export const V = (name, ty) => ({ k: 'var', name, ty });          // a named variable
export const C = (name, ty) => ({ k: 'con', name, ty });          // a constant
export const B = i => ({ k: 'bv', i });                           // a bound variable
export const L = (ty, body, hint) => ({ k: 'lam', ty, body, hint }); // λ; hint = display name
export const A = (f, ...xs) => xs.reduce((g, x) => ({ k: 'app', f: g, x }), f);

export function aeq(s, t) {
  if (s === t) return true;
  if (s.k !== t.k) return false;
  switch (s.k) {
    case 'var': case 'con': return s.name === t.name && tyEq(s.ty, t.ty);
    case 'bv': return s.i === t.i;
    case 'app': return aeq(s.f, t.f) && aeq(s.x, t.x);
    case 'lam': return tyEq(s.ty, t.ty) && aeq(s.body, t.body);
  }
  return false;
}

// raise the loose bound variables of t (those counted from c up) by d
function shift(t, d, c = 0) {
  switch (t.k) {
    case 'bv': return t.i >= c ? B(t.i + d) : t;
    case 'app': return A(shift(t.f, d, c), shift(t.x, d, c));
    case 'lam': return L(t.ty, shift(t.body, d, c + 1), t.hint);
    default: return t;
  }
}
// put s in the place of bound variable j
export function inst(t, s, j = 0) {
  switch (t.k) {
    case 'bv': return t.i === j ? shift(s, j) : t.i > j ? B(t.i - 1) : t;
    case 'app': return A(inst(t.f, s, j), inst(t.x, s, j));
    case 'lam': return L(t.ty, inst(t.body, s, j + 1), t.hint);
    default: return t;
  }
}
// turn the named variable x into a bound variable, ready to be put under a λ
export function bind(t, x, j = 0) {
  switch (t.k) {
    case 'var': return t.name === x ? B(j) : t;
    case 'bv': return t.i >= j ? B(t.i + 1) : t;
    case 'app': return A(bind(t.f, x, j), bind(t.x, x, j));
    case 'lam': return L(t.ty, bind(t.body, x, j + 1), t.hint);
    default: return t;
  }
}
// carry out every function application: (λx. body) a  ⇒  body[a]
export function beta(t) {
  if (t.k === 'lam') return L(t.ty, beta(t.body), t.hint);
  if (t.k !== 'app') return t;
  const f = beta(t.f);
  return f.k === 'lam' ? beta(inst(f.body, t.x)) : A(f, beta(t.x));
}
const loose = (t, j) =>
  t.k === 'bv' ? t.i === j : t.k === 'app' ? loose(t.f, j) || loose(t.x, j) : t.k === 'lam' && loose(t.body, j + 1);
// λx. f x  ⇒  f
function eta(t) {
  if (t.k === 'app') return A(eta(t.f), eta(t.x));
  if (t.k !== 'lam') return t;
  const b = eta(t.body);
  if (b.k === 'app' && b.x.k === 'bv' && b.x.i === 0 && !loose(b.f, 0)) return shift(b.f, -1);
  return L(t.ty, b, t.hint);
}
const termTypes = (t, m) => {
  switch (t.k) {
    case 'var': return V(t.name, tySubst(t.ty, m));
    case 'con': return C(t.name, tySubst(t.ty, m));
    case 'app': return A(termTypes(t.f, m), termTypes(t.x, m));
    case 'lam': return L(tySubst(t.ty, m), termTypes(t.body, m), t.hint);
    default: return t;
  }
};
export { termTypes as substTypes };

// ── The words of logic ──────────────────────────────────────────────────────────
const a = TV('a'), P2 = Fn(Prop, Fn(Prop, Prop));
const LOGIC = {
  '→': P2, '∧': P2, '∨': P2, '↔': P2, '¬': Fn(Prop, Prop), '⊥': Prop, '⊤': Prop,
  '=': Fn(a, Fn(a, Prop)), '∀': Fn(Fn(a, Prop), Prop), '∃': Fn(Fn(a, Prop), Prop),
};
const con = name => C(name, LOGIC[name]);
export const imp = (p, q) => A(con('→'), p, q);
export const and = (p, q) => A(con('∧'), p, q);
export const or = (p, q) => A(con('∨'), p, q);
export const iff = (p, q) => A(con('↔'), p, q);
export const not = p => A(con('¬'), p);
export const bot = con('⊥');
export const top = con('⊤');
export const eq = (ty, s, t) => A(C('=', Fn(ty, Fn(ty, Prop))), s, t);
export const all = (ty, body, hint) => A(C('∀', Fn(Fn(ty, Prop), Prop)), L(ty, body, hint));
export const ex = (ty, body, hint) => A(C('∃', Fn(Fn(ty, Prop), Prop)), L(ty, body, hint));

// take a statement apart: op(t,'→') gives [left, right], or null if t is not a →
export function op(t, name) {
  if (t.k !== 'app') return null;
  if (t.f.k === 'con') return t.f.name === name ? [t.x] : null;
  return t.f.k === 'app' && t.f.f.k === 'con' && t.f.f.name === name ? [t.f.x, t.x] : null;
}

export class ProofError extends Error {}
const no = msg => { throw new ProofError(msg); };

// ── A theory: definitions, axioms, and theorems that have been checked ──────────
export class Theory {
  #consts = new Map(Object.entries(LOGIC).map(([name, ty]) => [name, { ty }]));
  #facts = new Map();

  has(name) { return this.#facts.has(name); }
  fact(name) { return this.#facts.get(name); }
  constant(name) { return this.#consts.get(name); }

  // the type of t, or an error if t is nonsense or mentions an unknown variable
  typeOf(t, vars = new Map(), bound = []) {
    switch (t.k) {
      case 'bv': return bound[bound.length - 1 - t.i] ?? no('a bound variable points nowhere');
      case 'var': {
        const ty = vars.get(t.name) ?? no(`nobody has introduced “${t.name}”`);
        return tyEq(ty, t.ty) ? ty : no(`“${t.name}” is used as the wrong kind of thing`);
      }
      case 'con': {
        const c = this.#consts.get(t.name) ?? no(`“${t.name}” has no meaning here`);
        return tyMatch(c.ty, t.ty, {}) ? t.ty : no(`“${t.name}” is used as the wrong kind of thing`);
      }
      case 'app': {
        const f = this.typeOf(t.f, vars, bound), x = this.typeOf(t.x, vars, bound);
        if (f.k !== 'fn') no('something that is not a function was given an input');
        return tyEq(f.a, x) ? f.b : no(`expected ${showTy(f.a)} but got ${showTy(x)}`);
      }
      case 'lam': return Fn(t.ty, this.typeOf(t.body, vars, [...bound, t.ty]));
    }
    return no('that is not a term');
  }
  #term(t, ty, vars) {
    const got = this.typeOf(t, vars);
    return tyEq(got, ty) ? beta(t) : no(`expected ${showTy(ty)} but got ${showTy(got)}`);
  }
  // replace every defined word by its definition, then tidy up
  unfold(t) {
    const go = t => {
      switch (t.k) {
        case 'con': {
          const c = this.#consts.get(t.name);
          if (!c?.body) return t;
          const m = {};
          tyMatch(c.ty, t.ty, m);
          return go(termTypes(c.body, m));
        }
        case 'app': return A(go(t.f), go(t.x));
        case 'lam': return L(t.ty, go(t.body), t.hint);
        default: return t;
      }
    };
    return eta(beta(go(t)));
  }

  // ── The rules ─────────────────────────────────────────────────────────────────
  // vars  : the variables that have been introduced   name → type
  // known : the facts we are allowed to use           name → statement
  // returns the statement that proof p really proves, or throws.
  #infer(p, vars, known, out) {
    const go = q => this.#infer(q, vars, known, out);
    const prop = t => this.#term(t, Prop, vars);
    const parts = (t, name) => op(t, name) ?? no(`this step needs a “${name}” statement`);
    const same = (s, t) => aeq(s, t) || no('these two statements are not the same');
    const fresh = x => vars.has(x) && no(`“${x}” is already the name of something`);
    out.steps++;
    switch (p.r) {
      // a fact we have assumed
      case 'hyp': return known.get(p.h) ?? no(`there is no fact called “${p.h}” here`);
      // something proved (or taken as an axiom) earlier
      case 'thm': {
        const f = this.#facts.get(p.name) ?? no(`“${p.name}” has not been proved yet`);
        out.uses.add(p.name);
        for (const x of f.axioms) out.axioms.add(x);
        return p.ty ? beta(termTypes(f.prop, p.ty)) : f.prop;
      }
      // an open gap: allowed while playing, never in a finished theorem
      case 'hole': {
        const goal = prop(p.goal);
        out.holes.push({ id: p.id, goal, vars, known });
        return goal;
      }
      // if assuming A leads to B, then A → B;   A → B together with A gives B
      case 'impI': { const s = prop(p.a); return imp(s, this.#infer(p.p, vars, new Map(known).set(p.h, s), out)); }
      case 'impE': { const [s, t] = parts(go(p.p), '→'); same(go(p.q), s); return t; }
      // and
      case 'andI': return and(go(p.p), go(p.q));
      case 'andL': return parts(go(p.p), '∧')[0];
      case 'andR': return parts(go(p.p), '∧')[1];
      // or
      case 'orL': return or(go(p.p), prop(p.b));
      case 'orR': return or(prop(p.a), go(p.p));
      case 'orE': {
        const [s, t] = parts(go(p.p), '∨');
        const u = this.#infer(p.q, vars, new Map(known).set(p.h, s), out);
        same(this.#infer(p.s, vars, new Map(known).set(p.h, t), out), u);
        return u;
      }
      // not: assuming A leads to an absurdity
      case 'notI': { const s = prop(p.a); same(this.#infer(p.p, vars, new Map(known).set(p.h, s), out), bot); return not(s); }
      case 'notE': { const [s] = parts(go(p.p), '¬'); same(go(p.q), s); return bot; }
      case 'botE': same(go(p.p), bot); return prop(p.a);
      case 'topI': return top;
      // exactly when
      case 'iffI': { const [s, t] = parts(go(p.p), '→'), [t2, s2] = parts(go(p.q), '→'); same(s, s2); same(t, t2); return iff(s, t); }
      case 'iffL': { const [s, t] = parts(go(p.p), '↔'); return imp(s, t); }
      case 'iffR': { const [s, t] = parts(go(p.p), '↔'); return imp(t, s); }
      // for all: prove it for a brand-new x that nothing is known about
      case 'allI': {
        fresh(p.x);
        const s = this.#infer(p.p, new Map(vars).set(p.x, p.ty), known, out);
        return all(p.ty, bind(s, p.x), p.hint ?? p.x);
      }
      case 'allE': {
        const [f] = parts(go(p.p), '∀'), ty = this.typeOf(f, vars).a;
        return beta(A(f, this.#term(p.t, ty, vars)));
      }
      // there is: show one;  or, given that one exists, give it a new name
      case 'exI': {
        const ty = this.typeOf(p.f, vars);
        if (p.f.k !== 'lam' || !tyEq(ty.b, Prop)) no('“there is” needs a property');
        same(go(p.p), beta(A(p.f, this.#term(p.t, ty.a, vars))));
        return ex(p.f.ty, beta(p.f.body), p.f.hint);
      }
      case 'exE': {
        fresh(p.x);
        const [f] = parts(go(p.p), '∃'), ty = this.typeOf(f, vars).a;
        const s = this.#infer(p.q, new Map(vars).set(p.x, ty), new Map(known).set(p.h, beta(A(f, V(p.x, ty)))), out);
        this.typeOf(s, vars);             // the conclusion may not mention the new name
        return s;
      }
      // equality: everything equals itself, and equals can replace equals
      case 'refl': { const ty = this.typeOf(p.t, vars), t = beta(p.t); return eq(ty, t, t); }
      case 'subst': {
        const [s, t] = parts(go(p.p), '=');
        this.#term(p.f, Fn(this.typeOf(s, vars), Prop), vars);
        same(go(p.q), beta(A(p.f, s)));
        return beta(A(p.f, t));
      }
      // restate something by unfolding or folding definitions
      case 'conv': { const s = prop(p.a); same(this.unfold(go(p.p)), this.unfold(s)); return s; }
    }
    return no(`“${p.r}” is not a rule`);
  }

  // check a proof, finished or not, against the statement it claims to prove
  check(prop, proof) {
    const out = { steps: 0, holes: [], uses: new Set(), axioms: new Set() };
    const want = this.#term(prop, Prop, new Map());
    if (!aeq(this.#infer(proof, new Map(), new Map(), out), want)) no('this proves something else');
    return out;
  }

  // ── The only ways to extend a theory ──────────────────────────────────────────
  #add(name, prop, more) {
    if (this.#facts.has(name)) no(`“${name}” already exists`);
    this.#facts.set(name, Object.freeze({ name, prop: lock(prop), axioms: new Set(), ...more }));
  }
  // a new symbol that nothing is known about, until an axiom speaks of it
  symbol(name, ty) {
    if (this.#consts.has(name)) no(`“${name}” already has a meaning`);
    this.#consts.set(name, { ty });
  }
  // a new word for something we could already say
  define(name, body) {
    const ty = this.typeOf(body), known = tyVars(ty);
    const inside = t => t.k === 'app' ? inside(t.f) || inside(t.x) : t.k === 'lam' ? hidden(t.ty) || inside(t.body) : t.ty && hidden(t.ty);
    const hidden = ty => [...tyVars(ty)].some(v => !known.has(v));
    if (inside(body)) no('this definition depends on a hidden kind of thing');
    if (this.#consts.has(name)) no(`“${name}” already has a meaning`);
    this.#consts.set(name, { ty, body: beta(body) });
  }
  // f(…, 0) = start(…)  and  f(…, n+1) = step(…, n, f(…, n)).  k = number of inputs before n.
  // Such an f always exists and is unique, so this adds nothing that was not already true.
  recurse(name, k, start, step) {
    let r = this.typeOf(start), s = this.typeOf(step);
    const ins = [];
    for (let i = 0; i < k; i++) {
      if (r.k !== 'fn' || s.k !== 'fn' || !tyEq(r.a, s.a)) no('the two halves of this definition do not fit');
      ins.push(V(`_${i}`, r.a)); r = r.b; s = s.b;
    }
    if (!tyEq(s, Fn(Nat, Fn(r, r)))) no('the two halves of this definition do not fit');
    const f = C(name, ins.reduceRight((ty, v) => Fn(v.ty, ty), Fn(Nat, r)));
    this.symbol(name, f.ty);
    const n = V('_n', Nat), at = m => A(f, ...ins, m);
    const close = (t, vs) => vs.reduceRight((t, v, i) => all(v.ty, bind(t, v.name), hintOf(start, step, i, k)), t);
    this.#add(`${name}_0`, beta(close(eq(r, at(C('0', Nat)), A(start, ...ins)), ins)), { def: true });
    this.#add(`${name}_S`, beta(close(eq(r, at(A(C('S', Fn(Nat, Nat)), n)), A(step, ...ins, n, at(n))), [...ins, n])), { def: true });
  }
  // something taken for granted. Every theorem that relies on it will say so.
  axiom(name, prop) {
    this.#add(name, this.#term(prop, Prop, new Map()), { axiom: true, axioms: new Set([name]) });
  }
  // something proved. No gaps, and only earlier facts can be used, so nothing is circular.
  theorem(name, prop, proof) {
    const out = this.check(prop, proof);
    if (out.holes.length) no(`the proof of “${name}” still has ${out.holes.length} gap(s)`);
    this.#add(name, beta(prop), { proof, steps: out.steps, uses: out.uses, axioms: out.axioms });
    return out;
  }
}

// once a statement is in the theory, nobody can quietly edit it
const lock = t => {
  if (Object.isFrozen(t)) return t;
  for (const part of [t.f, t.x, t.body]) if (part) lock(part);
  return Object.freeze(t);
};
const hintOf = (start, step, i, k) => {
  let t = step;
  for (let j = 0; j < i; j++) t = t.k === 'lam' ? t.body : t;
  return (t.k === 'lam' && t.hint) || (i === k ? 'n' : 'abcdefg'[i]);
};
