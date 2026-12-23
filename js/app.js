// app.js: which page to show.
import { chapters, lessons } from './lessons/index.js';
import { play } from './player.js';
import { store, el } from './dom.js';
import { home, path } from './home.js';
import { emblem } from './emblems.js';

const app = document.getElementById('app'), byId = new Map(lessons.map(l => [l.id, l]));
const saved = store.get('pu-path', { done: [], at: {} }), keep = () => store.set('pu-path', saved);
let page = null;
const go = h => { location.hash = h; };
function route() {
  const h = location.hash.replace(/^#\/?/, ''), [id, n] = h.split('/');
  page?.stop?.(); page = null; let next;
  if (byId.has(id)) {
    const k = lessons.findIndex(l => l.id === id), l = lessons[k];
    document.title = `${l.name} | Proof universe`;
    page = play(l, { at: n ? n - 1 : saved.done.includes(id) ? 0 : saved.at[id] ?? 0, next: lessons[k + 1], emblem, go,
      onStep(i) { saved.at[id] = i; saved.last = id; keep(); }, onEnd() { if (!saved.done.includes(id)) saved.done.push(id); delete saved.at[id]; saved.last = lessons[k + 1]?.id ?? id; keep(); } });
    next = page.el; app.replaceChildren(next); page.start();
  } else if (h && h !== 'path') { location.replace(`proofs/${location.hash}`); return; }
  else { document.title = 'Proof universe: maths you can hold'; page = (h === 'path' ? path : home)({ chapters, lessons, saved, emblem, go }); app.replaceChildren(page.el); page.start?.(); scrollTo(0, 0); }
  document.body.classList.toggle('in-lesson', byId.has(id));
  tuck();
}
// during a lesson, and on the way down the path, only the dot shows
function tuck() { const s = document.scrollingElement, h = location.hash; globalThis.Amogh?.tuck?.(document.body.classList.contains('in-lesson') || (h === '#/path' && s.scrollTop < s.scrollHeight - innerHeight - 60)); }
addEventListener('scroll', tuck, { passive: true }); addEventListener('load', tuck);
addEventListener('hashchange', route);
globalThis.proofUniverse = { get page() { return page; }, lessons, saved, el };
document.fonts.ready.then(route);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
