// term.js — turns a statement into something you can touch.
// Every variable is a flat coloured token: the shape says what kind of thing it is,
// the colour says which one. A solid token is a particular thing, a hollow one is “any”.
import { layout } from '../syntax.js';
import { tyEq, Nat, Prop } from '../kernel.js';

export const el = (tag, cls, ...kids) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k !== null && k !== undefined) e.append(k);
  return e;
};
const COLOURS = ['red', 'blue', 'yellow', 'ink'];
export function shapeOf(ty) {
  if (tyEq(ty, Nat)) return 'disc';
  if (tyEq(ty, Prop)) return 'square';
  if (ty.k === 'fn') { let r = ty; while (r.k === 'fn') r = r.b; return tyEq(r, Prop) ? 'arch' : 'lens'; }
  return ty.name === 'G' ? 'gem' : 'disc';
}
export class Palette {
  constructor() { this.map = new Map(); }
  of(label) {
    if (!this.map.has(label)) this.map.set(label, COLOURS[this.map.size % 4]);
    return this.map.get(label);
  }
}
export function token(label, ty, colour, bound) {
  const m = label.match(/^(.*?)([₀-₉]*)$/), long = m[1].length > 2;
  const t = el('span', `tok ${long ? 'word' : shapeOf(ty)} c-${colour}${bound ? ' any' : ''}`, el('i', '', m[1]));
  if (m[2]) t.append(el('sub', '', [...m[2]].map(d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)).join('')));
  return t;
}
const TIGHT = new Set([',', '∀', '∃', '¬']);
export function render(term, { label = n => n, palette = new Palette(), full = false } = {}) {
  const go = b => {
    const s = el('span', 'b');
    s.dataset.path = b.path;
    if (b.items.some(i => typeof i === 'object' && (i.post || i.sup))) s.classList.add('one');
    for (const i of b.items) {
      if (typeof i === 'string') s.append(i === ' ' ? '\u2009' : el('span', 'br', i));
      else if (i.items) s.append(go(i));
      else if (i.sup) s.append(el('sup', '', go(i.sup)));
      else if (i.v) s.append(token(i.v, i.ty, i.bound ? 'ink' : palette.of(i.v), i.bound));
      else if (i.o) s.append(el('span', `o${TIGHT.has(i.o) || i.pre ? ' tight' : ''}${i.main ? ' main' : ''}${'→↔∧∨'.includes(i.o) ? ' wide' : ''}`, i.o));
      else if (i.n) s.append(el('span', 'num', i.n));
      else if (i.post) s.append(el('span', 'post', i.post));
      else s.append(el('span', 'w', i.w ?? i.c));
    }
    return s;
  };
  return go(layout(term, { label, full }));
}
