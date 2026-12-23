// script.js — moves written down as text. The solutions in the level files are written
// this way, and so are proofs saved in a link.
//
//   open | open L | open $2         open the goal, one side of an “or”, or fact number 2
//   use X | feed X to Y             drop a fact on the goal, or on another fact
//   rw X at term | rw <- X at term  use an equation on a piece (… in $2 for a fact)
//   take term | special X with term
//   induct n | strong n | contra | split P | algebra | claim P | recall X
//   rework term as term | unfold term
// $1, $2 … are the facts on the table in order; $ is the newest one.
import { V, aeq, tyEq, Nat, Prop, Fn } from './kernel.js';
import { parse, pieces, hasLoose, toText, termTy } from './syntax.js';
import { play, begin, visible, Blocked } from './engine.js';

export function labels(g) { const m = new Map(g.vars.map(v => [v.name, v.label])); return n => m.get(n) ?? n; }
export function parseHere(pos, g, text, expect) {
  const vars = {}, real = {};
  const live = [...g.vars];
  for (const v of live) { vars[v.label] = v.ty; real[v.label] = v.name; }
  const t = parse(text, { theory: pos.theory, vars, expect });
  const go = t => t.k === 'var' ? V(real[t.name] ?? t.name, t.ty) : t.k === 'app' ? { ...t, f: go(t.f), x: go(t.x) } : t.k === 'lam' ? { ...t, body: go(t.body) } : t;
  return go(t);
}

const age = h => +h.id.slice(1);
export const newest = facts => facts.reduce((a, b) => (a && age(a) > age(b) ? a : b), null);
export function readMove(pos, line) {
  const g = pos.goal();
  if (!g) throw new Error(`nothing left to prove, but there is another move: ${line}`);
  const facts = visible(g);
  const ref = s => {
    if (s === '$') return newest(facts)?.id ?? bad(line, 'no facts');
    if (s[0] === '$') return facts[+s.slice(1) - 1]?.id ?? bad(line, `no fact ${s}`);
    return s;
  };
  const term = (s, expect = null) => parseHere(pos, g, s, expect);
  const [, word, rest = ''] = line.match(/^(\S+)\s*(.*)$/);
  const inFact = s => { const m = s.match(/^(.*?)\s+in\s+(\$\d*)$/); return m ? [m[1], ref(m[2])] : [s, 'goal']; };
  const where = to => (to === 'goal' ? g.goal : g.hyps.find(h => h.id === to).prop);
  const find = (to, text) => {
    let nth = 1;
    const m = text.match(/^(.*?)\s*#(\d+)$/);
    if (m) { text = m[1]; nth = +m[2]; }
    const t = term(text);
    for (const [path, p] of pieces(where(to))) if (!hasLoose(p) && aeq(p, t) && !--nth) return path;
    return bad(line, `“${text}” isn’t in ${toText(where(to), { label: labels(g) })}`);
  };
  const picks = s => {
    const m = s.match(/^(.*?)\s+with\s+(.+)$/);
    if (!m) return [s];
    if (!m[2].includes(':=')) return [m[1], undefined, m[2]];
    const out = {};
    for (const part of m[2].split(';')) { const [n, t] = part.split(':='); out[n.trim()] = term(t.trim()); }
    return [m[1], out];
  };
  switch (word) {
    case 'open': return !rest ? { m: 'open' } : rest === 'L' || rest === 'R' ? { m: 'open', side: rest } : { m: 'openFact', on: ref(rest) };
    case 'take': return { m: 'open', with: term(rest) };
    case 'use': { const [s, p] = picks(rest); return { m: 'use', from: ref(s), ...(p && { picks: p }) }; }
    case 'feed': { const [, a, b] = rest.match(/^(\S+) to (\S+)$/); return { m: 'feed', from: ref(a), to: ref(b) }; }
    case 'rw': {
      const back = rest.startsWith('<- ');
      let [s, p] = picks(back ? rest.slice(3) : rest);
      let to; [s, to] = inFact(s);
      const [, from, at] = s.match(/^(\S+)(?:\s+at\s+(.+))?$/);
      const mv = { m: 'rewrite', from: ref(from), to, back, ...(p && { picks: p }) };
      if (at) return { ...mv, at: find(to, at) };
      for (const [path, t] of pieces(where(to))) {
        if (t.k === 'con' || hasLoose(t)) continue;
        try { play(pos, { ...mv, at: path }); return { ...mv, at: path }; } catch (e) { if (!(e instanceof Blocked)) throw e; }
      }
      return bad(line, 'nothing to rewrite');
    }
    case 'special': { const [, a, t] = rest.match(/^(\S+) with (.+)$/); return { m: 'special', from: ref(a), with: term(t) }; }
    case 'induct': case 'strong': {
      const v = g.vars.findLast(v => v.label === rest) ?? bad(line, `no ${rest}`);
      const by = word === 'strong' ? 'strong_induction' : pos.plusOne ? 'induction_next' : 'induction';
      return { m: 'induct', on: v.name, by };
    }
    case 'contra': return { m: 'contra' };
    case 'algebra': return { m: 'algebra' };
    case 'split': return { m: 'split', on: term(rest, Prop) };
    case 'claim': return { m: 'claim', prop: term(rest, Prop) };
    case 'recall': return { m: 'recall', from: rest };
    case 'rework': { let [s, to] = inFact(rest); const [, a, b] = s.match(/^(.+?) as (.+)$/); return { m: 'rework', to, at: find(to, a), as: term(b) }; }
    case 'unfold': { const [s, to] = inFact(rest); return { m: 'unfold', to, at: find(to, s) }; }
  }
  return bad(line, 'unknown command');
}
const bad = (line, why) => { throw new Error(`${line}: ${why}`); };

export const lines = s => s.split(/\n/).map(l => l.replace(/--.*$/, '').trim()).filter(Boolean);
export function runScript(pos, script, onMove) {
  for (const line of lines(script)) {
    let move;
    try {
      move = readMove(pos, line);
      const r = play(pos, move);
      if (r.ask) throw new Error(`needs a choice (${r.ask.ask} ${r.ask.hint ?? ''})`);
      onMove?.(pos, move, r, line);
      pos = r;
    } catch (e) { e.message = `at “${line}”: ${e.message}`; e.pos = pos; throw e; }
  }
  return pos;
}

// the full statement of a level, with its names and given facts written in
export function statement(level) {
  const vars = (level.vars ?? '').split(';').map(s => s.trim()).filter(Boolean);
  const given = level.given ?? [];
  return vars.map(v => `∀ ${v}, `).join('') + given.map(s => `(${s}) → `).join('') + (given.length ? `(${level.prove})` : level.prove);
}
export const counts = level => ({
  params: (level.vars ?? '').split(';').map(s => s.trim()).filter(Boolean).reduce((n, s) => n + s.split(':')[0].trim().split(/\s+/).length, 0),
  given: (level.given ?? []).length,
});
export function start(lib, level) {
  const prop = level.prop ?? lib.parse(statement(level));
  const pos = begin(lib.theory, prop, counts(level));
  pos.plusOne = !!level.plusOne;
  return pos;
}

// a picture of the position in plain text, for debugging
export function show(pos) {
  return pos.goals.map((g, i) => {
    const o = { label: labels(g) };
    return `${i ? '·' : '▸'} ${visible(g).map((h, j) => `$${j + 1} ${toText(h.prop, o)}`).join('   ')}\n    ⊢ ${toText(g.goal, o)}`;
  }).join('\n') || '∎';
}
export { tyEq, Nat, Fn, termTy };
