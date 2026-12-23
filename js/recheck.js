// recheck.js — a second opinion.
//
// This checker shares no code with kernel.js and works in a different way. The kernel
// rewrites statements symbol by symbol; this one turns each statement into a running
// JavaScript function, evaluates it, and reads the result back as text. If one of the
// two has a bug, the other is unlikely to have the same one.
//
// It reads a plain list of entries (see library.js) and re-derives everything in it.

export class Refused extends Error {}
const refuse = why => { throw new Refused(why); };

// ── types, compared as text ──
const show = t => (t.k === 'fn' ? `(${show(t.a)}>${show(t.b)})` : t.k === 'tv' ? `?${t.name}` : t.name);
const arrow = (a, b) => ({ k: 'fn', a, b });
const base = name => ({ k: 'base', name });
const PROP = base('Prop'), NAT = base('Nat');
const swapTypes = (t, m) =>
  t.k === 'fn' ? arrow(swapTypes(t.a, m), swapTypes(t.b, m)) : t.k === 'tv' && t.name in m ? m[t.name] : t;
function fits(pattern, t, m) {
  if (pattern.k === 'tv') {
    if (pattern.name in m) return show(m[pattern.name]) === show(t);
    m[pattern.name] = t;
    return true;
  }
  if (pattern.k === 'fn') return t.k === 'fn' && fits(pattern.a, t.a, m) && fits(pattern.b, t.b, m);
  return t.k === 'base' && t.name === pattern.name;
}

const T = { k: 'tv', name: 'a' };
const BUILT_IN = {
  '→': arrow(PROP, arrow(PROP, PROP)), '∧': arrow(PROP, arrow(PROP, PROP)), '∨': arrow(PROP, arrow(PROP, PROP)),
  '↔': arrow(PROP, arrow(PROP, PROP)), '¬': arrow(PROP, PROP), '⊥': PROP, '⊤': PROP,
  '=': arrow(T, arrow(T, PROP)), '∀': arrow(arrow(T, PROP), PROP), '∃': arrow(arrow(T, PROP), PROP),
};

// ── values: either a JavaScript function, or a word applied to some values ──
const word = (name, ty, args = []) => ({ name, ty, args });
const lift = (w, ty) => (ty.k === 'fn' ? { call: v => lift(word(w.name, w.ty, [...w.args, v]), ty.b) } : w);
const call = (f, v) => (f.call ? f.call(v) : refuse('something that is not a function was used as one'));
function read(v, ty, depth = 0) {
  if (ty.k === 'fn') return `\\${read(call(v, lift(word(`#${depth}`, ty.a), ty.a)), ty.b, depth + 1)}`;
  let t = v.ty, s = `${v.name}:${show(v.ty)}`;
  for (const x of v.args) { s += ` (${read(x, t.a, depth)})`; t = t.b; }
  return s;
}

export function recheck(entries, { onEach } = {}) {
  const words = new Map(Object.entries(BUILT_IN).map(([k, ty]) => [k, { ty }]));
  const facts = new Map();
  let steps = 0, serial = 0;

  // vars: name → { ty, id }.  Every introduced variable gets an id that is never reused.
  const typeIn = (t, vars, under) => {
    if (t.k === 'bv') return under[t.i] ?? refuse('dangling variable');
    if (t.k === 'var') {
      const v = vars.get(t.name) ?? refuse(`unknown variable ${t.name}`);
      return show(v.ty) === show(t.ty) ? v.ty : refuse(`wrong type for ${t.name}`);
    }
    if (t.k === 'con') {
      const w = words.get(t.name) ?? refuse(`unknown word ${t.name}`);
      return fits(w.ty, t.ty, {}) ? t.ty : refuse(`wrong type for ${t.name}`);
    }
    if (t.k === 'lam') return arrow(t.ty, typeIn(t.body, vars, [t.ty, ...under]));
    if (t.k === 'app') {
      const f = typeIn(t.f, vars, under), x = typeIn(t.x, vars, under);
      return f.k === 'fn' && show(f.a) === show(x) ? f.b : refuse('a function was given the wrong kind of input');
    }
    return refuse('not a term');
  };
  const run = (t, vars, under, open, m) => {
    switch (t.k) {
      case 'bv': return under[t.i];
      case 'var': return lift(word(vars.get(t.name).id, swapTypes(t.ty, m)), swapTypes(t.ty, m));
      case 'app': return call(run(t.f, vars, under, open, m), run(t.x, vars, under, open, m));
      case 'lam': return { call: v => run(t.body, vars, [v, ...under], open, m) };
      case 'con': {
        const w = words.get(t.name), ty = swapTypes(t.ty, m);
        if (!open || !w.body) return lift(word(t.name, ty), ty);
        const inner = {};
        fits(w.ty, ty, inner);
        return run(w.body, vars, [], open, inner);
      }
    }
  };
  // a statement is kept with its source, so that it can be evaluated again with definitions opened
  const NONE = new Map();
  const value = (t, ty, vars) => {
    if (show(typeIn(t, vars, [])) !== show(ty)) refuse('wrong kind of thing');
    return run(t, vars, [], false, {});
  };
  // evaluating an already evaluated value with its definitions opened up
  const opened = v => {
    const args = v.args.map((x, i) => openArg(x, argTy(v.ty, i)));
    const w = words.get(v.name);
    let r;
    if (w?.body) { const m = {}; fits(w.ty, v.ty, m); r = run(w.body, NONE, [], true, m); }
    else r = lift(word(v.name, v.ty), v.ty);
    return args.reduce(call, r);
  };
  const openArg = (x, ty) => (ty.k === 'fn' ? { call: v => openArg(call(x, v), ty.b) } : opened(x));
  const argTy = (ty, i) => (i ? argTy(ty.b, i - 1) : ty.a);

  const text = v => read(v, PROP);
  const need = (v, name) => (v.name === name ? v.args : refuse(`expected a ${name} statement`));
  const agree = (v, w) => text(v) === text(w) || refuse('two statements that should match do not');
  const say = (name, ...args) => word(name, BUILT_IN[name], args);
  const quant = (name, ty, f) => word(name, arrow(arrow(ty, PROP), PROP), [f]);
  const domain = v => v.ty.a.a;

  function follow(p, vars, known, uses) {
    steps++;
    const sub = q => follow(q, vars, known, uses);
    const st = t => value(t, PROP, vars);
    const given = (h, v) => new Map([...known, [h, v]]);
    const introduce = (x, ty) => {
      if (vars.has(x)) refuse(`${x} is taken`);
      const id = `$${++serial}`;
      return { id, vars: new Map([...vars, [x, { ty, id }]]), me: lift(word(id, ty), ty) };
    };
    const rules = {
      hyp: () => known.get(p.h) ?? refuse(`unknown fact ${p.h}`),
      thm: () => {
        const f = facts.get(p.name) ?? refuse(`unknown theorem ${p.name}`);
        uses.add(p.name);
        return run(f.prop, NONE, [], false, p.ty ?? {});
      },
      impI: () => { const s = st(p.a); return say('→', s, follow(p.p, vars, given(p.h, s), uses)); },
      impE: () => { const [s, t] = need(sub(p.p), '→'); agree(s, sub(p.q)); return t; },
      andI: () => say('∧', sub(p.p), sub(p.q)),
      andL: () => need(sub(p.p), '∧')[0],
      andR: () => need(sub(p.p), '∧')[1],
      orL: () => say('∨', sub(p.p), st(p.b)),
      orR: () => say('∨', st(p.a), sub(p.p)),
      orE: () => {
        const [s, t] = need(sub(p.p), '∨');
        const u = follow(p.q, vars, given(p.h, s), uses);
        agree(u, follow(p.s, vars, given(p.h, t), uses));
        return u;
      },
      notI: () => { const s = st(p.a); need(follow(p.p, vars, given(p.h, s), uses), '⊥'); return say('¬', s); },
      notE: () => { agree(need(sub(p.p), '¬')[0], sub(p.q)); return say('⊥'); },
      botE: () => { need(sub(p.p), '⊥'); return st(p.a); },
      topI: () => say('⊤'),
      iffI: () => {
        const [s, t] = need(sub(p.p), '→'), [u, v] = need(sub(p.q), '→');
        agree(s, v); agree(t, u);
        return say('↔', s, t);
      },
      iffL: () => { const [s, t] = need(sub(p.p), '↔'); return say('→', s, t); },
      iffR: () => { const [s, t] = need(sub(p.p), '↔'); return say('→', t, s); },
      allI: () => {
        const n = introduce(p.x, p.ty), s = follow(p.p, n.vars, known, uses);
        return quant('∀', p.ty, abstract(s, n.id));
      },
      allE: () => {
        const v = sub(p.p), [f] = need(v, '∀');
        return call(f, value(p.t, domain(v), vars));
      },
      exI: () => {
        const ty = typeIn(p.f, vars, []);
        if (ty.k !== 'fn') refuse('not a property');
        const f = value(p.f, arrow(ty.a, PROP), vars);
        agree(sub(p.p), call(f, value(p.t, ty.a, vars)));
        return quant('∃', ty.a, f);
      },
      exE: () => {
        const v = sub(p.p), [f] = need(v, '∃'), n = introduce(p.x, domain(v));
        const s = follow(p.q, n.vars, given(p.h, call(f, n.me)), uses);
        if (mentions(text(s), n.id)) refuse('the conclusion depends on a name that was only borrowed');
        return s;
      },
      refl: () => { const ty = typeIn(p.t, vars, []), v = value(p.t, ty, vars); return word('=', arrow(ty, arrow(ty, PROP)), [v, v]); },
      subst: () => {
        const v = sub(p.p), [s, t] = need(v, '='), f = value(p.f, arrow(v.ty.a, PROP), vars);
        agree(sub(p.q), call(f, s));
        return call(f, t);
      },
      conv: () => { const s = st(p.a); agree(opened(sub(p.p)), opened(s)); return s; },
    };
    return (Object.hasOwn(rules, p.r) ? rules[p.r] : () => refuse(`${p.r} is not allowed in a finished proof`))();
  }
  const mentions = (s, id) => new RegExp(`\\${id}(?![0-9])`).test(s);
  // turn a statement about the thing called id into a function of that thing
  const abstract = (v, id) => ({ call: x => replace(v, id, x) });
  const replace = (v, id, x) => {
    const args = v.args.map((u, i) => replaceArg(u, argTy(v.ty, i), id, x));
    return args.reduce(call, v.name === id ? x : lift(word(v.name, v.ty), v.ty));
  };
  const replaceArg = (u, ty, id, x) => (ty.k === 'fn' ? { call: w => replaceArg(call(u, w), ty.b, id, x) } : replace(u, id, x));

  const fact = (name, prop) => (facts.has(name) ? refuse(`${name} is already there`) : facts.set(name, { prop }));
  const newWord = (name, w) => (words.has(name) ? refuse(`${name} is already there`) : words.set(name, w));
  const V = (name, ty) => ({ k: 'var', name, ty }), app = (f, ...xs) => xs.reduce((g, x) => ({ k: 'app', f: g, x }), f);
  const con = (name, ty) => ({ k: 'con', name, ty });

  let theorems = 0;
  for (const e of entries) {
    if (e.kind === 'symbol') newWord(e.name, { ty: e.ty });
    else if (e.kind === 'define') newWord(e.name, { ty: typeIn(e.body, NONE, []), body: e.body });
    else if (e.kind === 'recurse') {
      const ins = [];
      let r = typeIn(e.start, NONE, []);
      for (let i = 0; i < e.k; i++) { ins.push(r.a); r = r.b; }
      const from = (ty, end) => ins.reduceRight((t, a) => arrow(a, t), end);
      if (show(typeIn(e.step, NONE, [])) !== show(from(null, arrow(NAT, arrow(r, r))))) refuse(`${e.name} does not fit together`);
      const f = con(e.name, from(null, arrow(NAT, r)));
      newWord(e.name, { ty: f.ty });
      // the defining equations, written with bound variables from the start
      const b = i => ({ k: 'bv', i }), lam = (ty, body) => ({ k: 'lam', ty, body });
      const eq = (s, t) => app(con('=', arrow(r, arrow(r, PROP))), s, t);
      const forall = (tys, t) => tys.reduceRight((t, ty) => app(con('∀', arrow(arrow(ty, PROP), PROP)), lam(ty, t)), t);
      const xs = off => ins.map((_, i) => b(e.k - 1 - i + off));
      fact(`${e.name}_0`, forall(ins, eq(app(f, ...xs(0), con('0', NAT)), app(e.start, ...xs(0)))));
      const n = b(0), up = app(con('S', arrow(NAT, NAT)), n);
      fact(`${e.name}_S`, forall([...ins, NAT], eq(app(f, ...xs(1), up), app(e.step, ...xs(1), n, app(f, ...xs(1), n)))));
    } else if (e.kind === 'axiom') { value(e.prop, PROP, NONE); fact(e.name, e.prop); }
    else if (e.kind === 'theorem') {
      const uses = new Set();
      agree(follow(e.proof, NONE, NONE, uses), value(e.prop, PROP, NONE));
      fact(e.name, e.prop);
      theorems++;
      onEach?.({ name: e.name, theorems, steps, uses });
    } else refuse(`unknown entry ${e.kind}`);
  }
  return { theorems, steps };
}
