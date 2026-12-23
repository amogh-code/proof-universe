// hints.js — finds where you are on a road that is known to work, and the next move on it.
import { V, A, L, aeq } from './kernel.js';
import { start, readMove, lines } from './script.js';
import { play, visible } from './engine.js';

export function road(lib, level) {
  let pos = start(lib, level);
  const out = [];
  for (const line of lines(level.script)) { const move = readMove(pos, line); out.push({ pos, move, line }); pos = play(pos, move); }
  return out;
}
const rename = (t, m) => (t.k === 'var' ? (m.has(t.name) ? V(m.get(t.name), t.ty) : t) : t.k === 'app' ? A(rename(t.f, m), rename(t.x, m)) : t.k === 'lam' ? L(t.ty, rename(t.body, m), t.hint) : t);

export function nextMove(path, pos) {
  const g = pos.goal();
  if (!g) return null;
  const facts = visible(g);
  for (let i = path.length - 1; i >= 0; i--) {
    const { pos: p, move } = path[i], h = p.goal(), names = new Map();
    for (const v of h.vars) { const w = g.vars.findLast(w => w.label === v.label); if (w) names.set(v.name, w.name); }
    const same = (a, b) => aeq(rename(a, names), b);
    if (!same(h.goal, g.goal)) continue;
    const ids = new Map();
    let fits = true;
    for (const f of visible(h)) { const k = facts.find(k => same(f.prop, k.prop)); if (k) ids.set(f.id, k.id); else fits = false; }
    if (!fits) continue;
    const out = { ...move, goal: g.id };
    for (const k of ['from', 'to', 'on']) if (typeof out[k] === 'string') out[k] = ids.get(out[k]) ?? names.get(out[k]) ?? out[k];
    for (const k of ['with', 'as', 'prop']) if (out[k]) out[k] = rename(out[k], names);
    if (out.m === 'split') out.on = rename(out.on, names);
    if (out.picks) out.picks = Object.fromEntries(Object.entries(out.picks).map(([k, t]) => [k, rename(t, names)]));
    try { if (!play(pos, out).ask) return out; } catch { /* try an earlier place on the road */ }
  }
  return null;
}
