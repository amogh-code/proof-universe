// map.js — every theorem in the journey, in order, spiralling out from nothing.
// Size: how much later work rests on it. Lines: what its proof really uses.
import { el } from './term.js';
const NS = 'http://www.w3.org/2000/svg', COL = ['red', 'blue', 'yellow', 'ink'];
export function map({ levels, onOpen }) {
  const svg = document.createElementNS(NS, 'svg'), R = 470;
  svg.setAttribute('viewBox', `${-R} ${-R} ${2 * R} ${2 * R}`); svg.setAttribute('class', 'map'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Map of every theorem');
  const mk = (t, a, to = svg) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); to.append(e); return e; };
  const wires = mk('g', { class: 'wires' }), stars = mk('g', {}), tip = el('div', 'tip');
  // even spacing along an Archimedean spiral
  const n = levels.length, turns = 5.2, at = new Map(); let th = 2.2;
  const k = (R - 34) / (turns * 2 * Math.PI + 2.2), gap = (k * ((turns * 2 * Math.PI + 2.2) ** 2 - 2.2 ** 2)) / 2 / (n - 1);
  levels.forEach(l => { const r = k * th; at.set(l.id, { x: r * Math.cos(th - 2), y: r * Math.sin(th - 2) }); th += gap / r; });
  const nodes = new Map();
  const shape = (l, r) => { const c = l.ch % 3; return c === 0 ? `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z` : c === 1 ? `M${-r * .88} ${-r * .88}H${r * .88}V${r * .88}H${-r * .88}Z` : `M0 ${-r * 1.15}L${r * 1.08} ${r * .75}H${-r * 1.08}Z`; };
  function add(l, uses, weight, done) {
    const p = at.get(l.id), r = l.aux ? 4 : Math.min(27, 9.5 + Math.sqrt(weight) * 2.3);
    for (const u of uses) { const q = at.get(u); if (q) { const w = mk('path', { d: `M${q.x} ${q.y}Q${(p.x + q.x) * .42} ${(p.y + q.y) * .42} ${p.x} ${p.y}`, 'data-a': u, 'data-b': l.id }, wires); void w; } }
    const g = mk('g', { transform: `translate(${p.x} ${p.y})`, class: `star c-${COL[l.ch % 4]}${done ? ' mine' : ''}${l.aux ? ' aux' : ''}` }, stars);
    mk('path', { d: shape(l, r), class: 'body' }, g);
    nodes.set(l.id, g);
    if (l.aux) return;
    mk('circle', { r: Math.max(r, 17), fill: 'transparent' }, g);
    g.setAttribute('tabindex', 0); g.setAttribute('role', 'link'); g.setAttribute('aria-label', l.name);
    const on = () => { tip.textContent = l.name; tip.hidden = false; const b = g.getBoundingClientRect(), h = box.getBoundingClientRect(); tip.style.left = `${Math.max(70, Math.min(h.width - 70, b.left + b.width / 2 - h.left))}px`; tip.style.top = `${b.top - h.top - 8}px`; for (const w of wires.children) w.classList.toggle('on', w.dataset.a === l.id || w.dataset.b === l.id); };
    const off = () => { tip.hidden = true; for (const w of wires.querySelectorAll('.on')) w.classList.remove('on'); };
    g.addEventListener('pointerenter', on); g.addEventListener('pointerleave', off); g.addEventListener('focus', on); g.addEventListener('blur', off);
    g.addEventListener('click', () => onOpen(l)); g.addEventListener('keydown', e => { if (e.key === 'Enter') onOpen(l); });
  }
  tip.hidden = true;
  const box = el('div', 'mapbox', svg, tip);
  return { el: box, add };
}
// the map as a picture to keep
export function poster(levels, done, total) {
  const src = document.querySelector('.map'), c = document.createElement('canvas'); c.width = 1200; c.height = 1500;
  const x = c.getContext('2d'), css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(`--${n}`).trim();
  x.fillStyle = v('paper'); x.fillRect(0, 0, 1200, 1500); x.translate(600, 610); x.scale(1.18, 1.18);
  x.lineWidth = 1; x.strokeStyle = v('ink'); x.globalAlpha = .16;
  for (const w of src.querySelectorAll('.wires path')) x.stroke(new Path2D(w.getAttribute('d')));
  x.globalAlpha = 1;
  for (const g of src.querySelectorAll('.star')) {
    const [, a, b] = g.getAttribute('transform').match(/\(([-\d.e]+) ([-\d.e]+)\)/), col = v([...g.classList].find(k => k.startsWith('c-')).slice(2)), p = new Path2D(g.querySelector('.body').getAttribute('d'));
    x.save(); x.translate(+a, +b); x.fillStyle = g.classList.contains('mine') || g.classList.contains('aux') ? col : v('paper'); x.strokeStyle = col; x.lineWidth = 3; x.fill(p); x.stroke(p); x.restore();
  }
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = v('ink'); x.font = '64px Main'; x.fillText(`I proved ${done} of ${total}`, 60, 1330);
  x.font = '30px Hyper'; x.fillText('Proof universe. From 2 + 2 = 4 to Gödel.', 60, 1386); x.fillText('Built by Amogh Sai Krishnan', 60, 1436);
  return c;
}
