// app.js — puts the pages together.
import { chapters } from './journey/index.js';
import { foundations } from './library.js';
import { start, runScript } from './script.js';
import { recheck } from './recheck.js';
import { leanFile } from './lean.js';
import { el } from './ui/term.js';
import { picture } from './ui/pics.js';
import { table } from './ui/play.js';
import { map, poster } from './ui/map.js';

const levels = chapters.flatMap((c, i) => c.levels.map(l => ({ ...l, ch: i }))), open = levels.filter(l => !l.aux), byId = new Map(levels.map(l => [l.id, l]));
const names = new Map(open.map(l => [l.id, l.name]));
Object.entries({ '+_0': 'Adding 0', '+_S': 'Adding the next number', '*_0': 'Times 0', '*_S': 'Times the next number' }).forEach(([k, v]) => names.set(k, v));
const KEY = 'proof-universe', saved = (() => { try { return new Set(JSON.parse(localStorage.getItem(KEY)) ?? []); } catch { return new Set(); } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...saved])); } catch { /* private window: keep it for this visit */ } };
const app = document.getElementById('app');
const link = (href, cls, ...k) => { const a = el('a', cls, ...k); a.href = href; return a; };
const button = (t, f, cls = '') => { const b = el('button', cls, t); b.type = 'button'; b.onclick = f; return b; };

// ── checking everything, here, now ──
const lib = foundations(), checked = { n: 0, steps: 0, uses: new Map(), listeners: new Set(), done: null, second: null };
const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
checked.done = (async () => {
  let t = performance.now();
  for (const l of levels) {
    const p = runScript(start(lib, l), l.script), out = lib.add({ kind: 'theorem', name: l.id, prop: p.prop, proof: p.proof });
    checked.n++; checked.steps += out.steps; checked.uses.set(l.id, [...(out.uses ?? p.uses)]);
    checked.listeners.forEach(f => f(l));
    if (performance.now() - t > 14) { await tick(); t = performance.now(); }
  }
  await tick(); await tick();
  checked.second = recheck(lib.entries);
  checked.listeners.forEach(f => f(null));
})();
checked.done.catch(e => { console.error(e); });
const until = id => new Promise(r => { if (checked.uses.has(id)) return r(); const f = l => { if (l?.id === id) { checked.listeners.delete(f); r(); } }; checked.listeners.add(f); });

let page = null;
const leave = () => { page?.stop?.(); page = null; app.replaceChildren(); scrollTo(0, 0); };
const top = (...k) => el('header', 'top', link('#/', 'brand', 'Proof universe'), ...k);
const foot = () => el('footer', '', el('span', '', 'Built by Amogh Sai Krishnan'), link('https://amogh-code.github.io/', '', 'All my cool projects'), link('../', '', 'The lessons'), link('#/how', '', 'How it’s checked'), link('https://github.com/amogh-code/proof-universe', '', 'Code'));

function home() {
  leave();
  const next = open.find(l => !saved.has(l.id)) ?? open[0], count = el('p', 'count');
  const m = map({ levels, onOpen: l => { location.hash = `#/${l.id}`; } });
  if (!saved.size) m.el.classList.add('fresh');          // before you start, the finished sky
  const weight = new Map(), rests = levels.map(l => l.id);
  const hero = el('section', 'hero', el('div', 'lead', el('h1', '', 'Proof universe'), el('p', 'big', 'From 2 + 2 = 4 to Gödel, one move at a time.'),
    el('div', 'acts', link(`#/${next.id}`, 'solid go', saved.size ? 'Carry on' : 'Start'), link('#/watch', 'line go', 'Watch one')), count), m.el);
  const list = el('section', 'chapters', ...chapters.map((c, i) => {
    const ls = c.levels.filter(l => !l.aux), best = ls.findLast(l => l.boss) ?? ls.at(-1);
    return el('article', `chapter k${i % 4}`, link(`#/${(ls.find(l => !saved.has(l.id)) ?? ls[0]).id}`, 'cover', picture({ ...best.pic, at: 1 }, { still: true }).el, el('h2', '', c.name), el('p', '', c.when)),
      el('div', 'dots', ...ls.map(l => { const a = link(`#/${l.id}`, `dot c-${['red', 'blue', 'yellow', 'ink'][i % 4]}${saved.has(l.id) ? ' on' : ''}`); a.title = l.name; a.setAttribute('aria-label', l.name); return a; })));
  }));
  const extra = el('p', 'keep');
  if (saved.size) extra.append(button('Keep my map', () => { const c = poster(levels, saved.size, open.length); c.toBlob(b => { const a = link(URL.createObjectURL(b)); a.download = 'proof-universe.png'; a.click(); }); }, 'quiet'));
  app.append(el('main', 'home', hero, list, extra), foot());
  const say = () => { count.textContent = checked.second ? `${checked.n} theorems, ${checked.steps.toLocaleString('en')} steps. Checked just now in your browser, by two separate checkers.` : `Checking ${checked.n} of ${levels.length}`; };
  // size comes from everything that rests on a theorem, directly or not
  const plan = () => { const users = new Map(rests.map(r => [r, new Set()])); for (const id of [...rests].reverse()) for (const u of checked.uses.get(id) ?? []) { const s = users.get(u); if (s) { s.add(id); for (const x of users.get(id)) s.add(x); } } for (const [k, s] of users) weight.set(k, s.size); };
  let i = 0, raf = 0;
  const all = () => { if (checked.n < levels.length) { say(); raf = requestAnimationFrame(all); return; } if (!weight.size) plan(); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; for (let k = 0; k < (calm ? 999 : 2) && i < levels.length; k++, i++) m.add(levels[i], checked.uses.get(levels[i].id), weight.get(levels[i].id), saved.has(levels[i].id)); say(); if (i < levels.length || !checked.second) raf = requestAnimationFrame(all); };
  all();
  page = { stop: () => cancelAnimationFrame(raf) };
}

const enc = async moves => { const s = new Blob([JSON.stringify(moves)]).stream().pipeThrough(new CompressionStream('deflate-raw')), b = new Uint8Array(await new Response(s).arrayBuffer()); let t = ''; for (const x of b) t += String.fromCharCode(x); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const dec = async t => { const b = Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()); };

async function level(id, { auto, code } = {}) {
  leave();
  const l = byId.get(id), i = open.findIndex(x => x.id === id), next = open[i + 1], c = chapters[l.ch];
  const dots = el('nav', 'dots', ...c.levels.filter(x => !x.aux).map(x => { const a = link(`#/${x.id}`, `dot c-${['red', 'blue', 'yellow', 'ink'][l.ch % 4]}${saved.has(x.id) ? ' on' : ''}${x.id === id ? ' here' : ''}`); a.title = x.name; a.setAttribute('aria-label', x.name); return a; }));
  app.append(top(dots, link(next ? `#/${next.id}` : '#/', 'quiet skip', 'Skip')), foot());
  document.title = `${l.name} | Proof universe`;
  let moves; if (code) { try { moves = await dec(code); } catch { /* a broken link: start fresh */ } }
  await until(id);
  if (!location.hash.includes(auto ? 'watch' : id)) return;
  page = table(l, { lib, names, moves, auto, onDone: ({ pos, told, end, bar }) => {
    if (!told && !moves) { saved.add(id); save(); }
    const used = [...pos.uses].filter(u => names.has(u) && byId.has(u));
    const kids = [el('p', 'after', l.after ?? ''), el('p', 'facts-line', `${pos.steps} steps, all checked.`)];
    if (used.length) kids.push(el('div', 'used', el('span', '', 'Built on'), ...used.map(u => link(`#/${u}`, `pill c-${['red', 'blue', 'yellow', 'ink'][byId.get(u).ch % 4]}`, names.get(u)))));
    const share = button('Share', async () => { const url = `${location.origin}${location.pathname}#/${id}/${await enc(pos.moves)}`; try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: l.name, url }); else { await navigator.clipboard.writeText(url); share.textContent = 'Link copied'; } } catch { prompt('Copy this link', url); } }, 'quiet');
    const lean = button('Copy for Lean', async () => { const { text } = leanFile(lib.entries, { only: id }); try { await navigator.clipboard.writeText(text); lean.textContent = 'Copied'; } catch { lean.textContent = 'Couldn’t copy'; } }, 'quiet');
    lean.title = 'This proof as a file for Lean 4, a separate proof checker';
    bar.replaceChildren(link(auto || told ? `#/${id}` : next ? `#/${next.id}` : '#/', 'solid go', auto || told ? 'Now you' : next ? 'Next' : 'See your map'), share, lean);
    if (auto || told) bar.firstChild.addEventListener('click', e => { if (location.hash === `#/${id}`) { e.preventDefault(); level(id); } });
    end.insertBefore(el('div', 'end', ...kids), bar);
    dots.querySelector('.here')?.classList.toggle('on', saved.has(id));
  } });
  app.insertBefore(page.el, app.lastChild);
}

function how() {
  leave(); document.title = 'How it’s checked | Proof universe';
  const three = [['1', 'red', 'A small judge', 'Every move goes to a checker of about 360 lines. It knows 24 rules of logic and nothing else. The game can’t overrule it.'], ['2', 'blue', 'A second judge', 'A separate checker, written another way, reads every proof again when the page opens. They have to agree.'], ['3', 'yellow', 'An outside judge', 'Lean 4 is a checker that professional mathematicians use. It read all 124 theorems and accepted every one. “Copy for Lean” is under every finished proof, so you can try it.']];
  app.append(top(), el('main', 'how', el('h1', '', 'How it’s checked'), el('div', 'judges', ...three.map(([n, c, t, p]) => el('section', '', el('div', `judge c-${c}`, n), el('h2', '', t), el('p', '', p)))),
    el('h2', '', 'What is taken for granted'), el('ul', 'axioms', ...['0 isn’t after any number', 'No two numbers share a next number', 'Dominoes fall', 'Every statement is true or false', 'Same truth, same statement', 'Same outputs, same function', 'The rules of a group', 'The rules of + and ×'].map(x => el('li', '', x))),
    el('h2', '', 'Honest limits'), el('ul', 'limits', ...[
      'The checkers are small and tested, but nobody has formally verified them.',
      'Slopes use tiny steps with d × d = 0. That gives the right rules, but it is not the usual definition with limits.',
      'Gödel and Turing are proved in outline: that arithmetic can talk about itself, and that programs can be run by programs, is assumed and shown on the table.',
      'Three to four hours is a guess. Nobody has been timed.',
      'If a move doesn’t work, that move doesn’t work. It doesn’t mean the statement is false.'].map(x => el('li', '', x)))), foot());
}

function route() {
  const [id, code] = location.hash.replace(/^#\/?/, '').split('/');
  document.title = 'Proof universe';
  if (id === 'watch') return level('no_largest_prime', { auto: true });
  if (id === 'how') return how();
  if (byId.has(id) && !byId.get(id).aux) return level(id, { code });
  return home();
}
addEventListener('hashchange', route);
route();
Object.assign(globalThis, { proofUniverse: { lib, checked, levels } });
