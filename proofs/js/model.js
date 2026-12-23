// model.js — looks for a small world where everything you know is true and the goal is
// false. If there is one, no proof can exist from here, and we can show you why.
// Answers are true, false or null (“can’t tell”). It only speaks when it is sure.
import { op, Prop, Nat, tyEq } from './kernel.js';
import { isNum } from './syntax.js';

const LIMIT = 6, SIZE = 2;                       // numbers tried, and people in the small world
class Unsure extends Error {}
const spine = t => { const a = []; while (t.k === 'app') { a.unshift(t.x); t = t.f; } return [t, a]; };
const not = v => (v === null ? null : !v);
const small = ty => ty.k === 'tv' || (ty.k === 'base' && ty.name === 'U');

function value(t, env, bound) {
  const n = isNum(t);
  if (n !== null) return n;
  if (t.k === 'bv') return bound[t.i];
  if (t.k === 'var') { if (!env.has(t.name)) throw new Unsure(); return env.get(t.name); }
  if (t.k === 'lam') return x => value(t.body, env, [x, ...bound]);
  const [h, a] = spine(t), v = i => value(a[i], env, bound);
  if (h.k !== 'con') { let f = value(h, env, bound); for (let i = 0; i < a.length; i++) { if (typeof f !== 'function') throw new Unsure(); f = f(v(i)); } return f; }
  switch (h.name) {
    case '⊥': return false;
    case '⊤': return true;
    case '¬': return not(v(0));
    case '∧': { const p = v(0), q = v(1); return p === false || q === false ? false : p === null || q === null ? null : true; }
    case '∨': { const p = v(0), q = v(1); return p === true || q === true ? true : p === null || q === null ? null : false; }
    case '→': { const p = v(0), q = v(1); return p === false || q === true ? true : p === null || q === null ? null : false; }
    case '↔': { const p = v(0), q = v(1); return p === null || q === null ? null : p === q; }
    case '=': { const p = v(0), q = v(1); if (typeof p === 'function' || p === null || q === null) return null; return p === q; }
    case '∀': case '∃': {
      const f = v(0), ty = h.ty.a.a, all = h.name === '∀', nat = tyEq(ty, Nat), dom = domain(ty);
      if (!dom) throw new Unsure();
      let open = nat;                             // only some numbers are tried
      for (const x of dom) { const r = f(x); if (r === !all) return !all; if (r === null) open = true; }
      return open ? null : all;
    }
    case 'S': return v(0) + 1;
    case '+': return v(0) + v(1);
    case '*': return v(0) * v(1);
    case '^': { const r = v(0) ** v(1); if (!Number.isSafeInteger(r)) throw new Unsure(); return r; }
    case '≤': return v(0) <= v(1);
    case '<': return v(0) < v(1);
    case 'even': return v(0) % 2 === 0;
    case 'odd': return v(0) % 2 === 1;
    case '∣': { const d = v(0), n = v(1); return d === 0 ? n === 0 : n % d === 0; }
    case 'prime': { const p = v(0); if (p < 2) return false; for (let d = 2; d * d <= p; d++) if (p % d === 0) return false; return true; }
    case '!': { let r = 1; for (let i = 2; i <= v(0); i++) r *= i; if (!Number.isSafeInteger(r)) throw new Unsure(); return r; }
    case 'tri': { const n = v(0); return n * (n + 1) / 2; }
    case 'odds': return v(0) ** 2;
    case 'pows': return 2 ** v(0) - 1;
    case 'cubes': { const n = v(0); return (n * (n + 1) / 2) ** 2; }
    case '∈': return v(1)(v(0));
  }
  throw new Unsure();
}
const table = (dom, vals) => { const m = new Map(dom.map((x, i) => [x, vals[i]])); return x => m.get(x); };
function domain(ty) {
  if (tyEq(ty, Prop)) return [true, false];
  if (tyEq(ty, Nat)) return Array.from({ length: LIMIT }, (_, i) => i);
  if (small(ty)) return Array.from({ length: SIZE }, (_, i) => `#${i}`);
  if (ty.k === 'fn') {
    const a = small(ty.a) || tyEq(ty.a, Prop) ? domain(ty.a) : null, b = domain(ty.b);
    if (!a || !b || b.length ** a.length > 64) return null;
    let rows = [[]];
    for (const _ of a) rows = rows.flatMap(r => b.map(x => [...r, x]));
    return rows.map(r => table(a, r));
  }
  return null;
}

export function counterexample(g, budget = 20000) {
  const facts = g.hyps.filter(h => !h.used).map(h => h.prop), used = new Set();
  const see = t => { if (t.k === 'var') used.add(t.name); else if (t.k === 'app') { see(t.f); see(t.x); } else if (t.k === 'lam') see(t.body); };
  [...facts, g.goal].forEach(see);
  const vars = g.vars.filter(v => used.has(v.name)), doms = vars.map(v => domain(v.ty));
  if (doms.some(d => !d) || doms.reduce((n, d) => n * d.length, 1) > budget) return null;
  const env = new Map();
  const go = i => {
    if (i === vars.length) {
      try { return facts.every(f => value(f, env, []) === true) && value(g.goal, env, []) === false; } catch (e) { if (e instanceof Unsure) return false; throw e; }
    }
    for (const x of doms[i]) { env.set(vars[i].name, x); if (go(i + 1)) return true; }
    return false;
  };
  if (!go(0)) return null;
  return vars.filter(v => ['Prop', 'Nat'].includes(v.ty.name)).map(v => ({ label: v.label, ty: v.ty, value: env.get(v.name) }));
}
export { op };
