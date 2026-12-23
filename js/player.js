// player.js: one lesson, one step at a time.
import { el, button, link, words } from './dom.js';
import { makeStage, reduced, clamp } from './stage.js';
import { soundOn, setSound, knock, finale } from './sound.js';

export function play(lesson, { at = 0, next, emblem, onStep, onEnd, go }) {
  const N = lesson.steps.length;
  let i = -1, stage = null, over = false, busy = false, keys = null, idle = 0, dead = false, shown = false;
  let asked = '', noteT = 0;
  const say = el('h1', 'say'), ctl = el('div', 'ctl'), after = el('div', 'after'), host = el('div', 'stage');
  const show = button('Show me', showMe, 'quiet'), on = button('Continue', forward, 'main');
  const segs = lesson.steps.map((_, k) => { const b = button('', () => { if (k !== i) open(k); }, 'seg'); b.setAttribute('aria-label', `Step ${k + 1} of ${N}`); return b; });
  const sound = button('', () => { setSound(!soundOn()); drawSound(); knock(4); }, 'icon');
  const drawSound = () => { sound.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9.5h4l5-4.5v14l-5-4.5H4z" fill="currentColor"/>${soundOn() ? '<path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="M16.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg>`; sound.setAttribute('aria-label', soundOn() ? 'Turn sound off' : 'Turn sound on'); };
  drawSound();
  const close = link('#/path', 'icon'); close.setAttribute('aria-label', 'Back to the path'); close.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const root = el('main', `lesson c-${lesson.color}`,
    el('header', 'bar', close, el('div', 'segs', ...segs), sound), say, host, el('div', 'low', ctl, after), el('div', 'foot', show, on));
  after.setAttribute('aria-live', 'polite');

  const press = async b => { if (globalThis.__tap) return globalThis.__tap(b); b.classList.add('pressed'); await wait(170); b.classList.remove('pressed'); b.click(); };
  const wait = ms => new Promise(r => setTimeout(() => !dead && r(), globalThis.__hand ? Math.min(ms, 40) : ms));

  const ui = {
    say(t) { clearTimeout(noteT); asked = t; say.replaceChildren(words(t)); },
    note(t) { clearTimeout(noteT); noteT = setTimeout(() => { if (!dead) say.replaceChildren(words(asked)); }, 2600); say.replaceChildren(words(t)); if (!reduced()) say.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 220 }); },
    touch() { idle = 0; root.classList.remove('waiting'); },
    done: finish,
    clear() { ctl.replaceChildren(); keys = null; },
    // tap an answer and the picture acts it out
    pick(options, { right = null, show: act, wide = false } = {}) {
      const mine = stage, row = el('div', `picks${wide ? ' wide' : ''}`); let lock = false;
      row.style.setProperty('--n', options.length);
      const btns = options.map((o, k) => {
        const b = button('', async () => {
          if (lock || over || b.disabled) return; lock = true; ui.touch(); knock(k * 2); row.classList.add('trying'); b.classList.add('on');
          await act?.(k, o); if (dead || stage !== mine) return;
          row.classList.remove('trying'); lock = false;
          if (right === null || k === right || right?.includes?.(k)) { b.classList.add('yes'); stage.done(120); } else { b.classList.remove('on'); b.classList.add('no'); }
        }, 'opt');
        if (typeof o === 'string' || typeof o === 'number') { b.append(words(o)); if (String(o).length > 6 && !wide) b.classList.add('long'); } else { b.innerHTML = `<svg viewBox="0 0 48 48">${o.svg}</svg>`; b.setAttribute('aria-label', o.name); }
        b.append(el('kbd', '', k + 1)); return b;
      });
      row.append(...btns); ctl.append(row); fadeIn(row);
      keys = e => { const k = +e.key - 1; if (btns[k]) { btns[k].click(); return true; } };
      const good = Array.isArray(right) ? right[0] : right ?? 0;
      if (!stage.solve) stage.solve = () => press(btns[good]);
      return { btns, press: k => press(btns[k]) };
    },
    // type a number
    pad({ right, show: act, max = 3, unit = '', minus = false, point = false }) {
      const mine = stage, out = el('output', 'read'), grid = el('div', 'keys'); let t = '', lock = false;
      const put = () => { out.textContent = (t.replace('-', '−') || ' ') + (t && unit); ok.disabled = !t || t === '-'; };
      const hit = c => { if (lock || over) return; ui.touch(); knock(c === '⌫' ? -3 : 2); if (c === '⌫') t = t.slice(0, -1); else if (c === '−') t = t.startsWith('-') ? t.slice(1) : '-' + t; else if (t.replace(/[-.]/g, '').length < max && !(c === '.' && t.includes('.'))) t += c; put(); };
      const enter = async () => { if (lock || over || !t || t === '-') return; lock = true; knock(4); const n = +t; await act?.(n); if (dead || stage !== mine) return; lock = false; if (n === right) { out.classList.add('yes'); stage.done(120); } else { out.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 }).onfinish = () => { t = ''; put(); }; } };
      const names = [...'1234567890', ...(minus ? ['−'] : []), ...(point ? ['.'] : []), '⌫'], kb = Object.fromEntries(names.map(c => { const b = button(c, () => hit(c), 'key'); if (c === '⌫') b.setAttribute('aria-label', 'Delete'); return [c, b]; })), ok = button('Try', enter, 'key ok');
      grid.append(...names.map(c => kb[c])); grid.style.setProperty('--n', Math.ceil(names.length / 2));
      ctl.append(el('div', 'pad', el('div', 'readrow', out, ok), grid)); put(); fadeIn(ctl.lastChild);
      keys = e => { if (e.key === 'Backspace') return hit('⌫'), true; if (e.key === 'Enter') { if (t) enter(); return !!t; } if (e.key === '-' && minus) return hit('−'), true; if (/^[0-9]$/.test(e.key) || (e.key === '.' && point)) return hit(e.key), true; };
      if (!stage.solve) stage.solve = async () => { t = ''; put(); for (const c of String(right)) await press(kb[c === '-' ? '−' : c]); await wait(200); await press(ok); };
    },
    // slide a value; the picture follows
    slider({ min, max, step = 0, value = min, label = '', move, drop, snap }) {
      const fill = el('i', 'fill'), nub = el('b', 'nub'), tr = el('div', 'track', fill, nub), w = el('div', 'slider', tr); let v = value, id = null, timer;
      nub.tabIndex = 0; nub.setAttribute('role', 'slider'); nub.setAttribute('aria-label', label || 'Slide'); nub.setAttribute('aria-valuemin', min); nub.setAttribute('aria-valuemax', max);
      const pos = () => { const p = (v - min) / (max - min); tr.style.setProperty('--p', p); nub.setAttribute('aria-valuenow', +v.toFixed(2)); };
      const q = x => clamp(step ? Math.round((x - min) / step) * step + min : x, min, max);
      const set = (x, quiet) => { x = q(x); if (x === v) return; if (step && (max - min) / step < 60) knock((x - min) / (max - min) * 12 - 4); v = x; pos(); if (!quiet) { move?.(v); stage.redraw(); } };
      const from = e => { const b = tr.getBoundingClientRect(); return min + (e.clientX - b.left) / b.width * (max - min); };
      w.addEventListener('pointerdown', e => { if (api.off) return; e.preventDefault(); id = e.pointerId; w.setPointerCapture(id); ui.touch(); nub.focus({ preventScroll: true }); w.classList.add('held'); set(from(e)); });
      w.addEventListener('pointermove', e => { if (e.pointerId === id) set(from(e)); });
      const up = e => { if (e.pointerId !== id) return; id = null; w.classList.remove('held'); if (snap) set(snap(v)); drop?.(v); };
      w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
      nub.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!d || api.off) return; e.preventDefault(); e.stopPropagation(); ui.touch(); set(v + d * (step || (max - min) / 60)); clearTimeout(timer); timer = setTimeout(() => { if (snap) set(snap(v)); drop?.(v); }, 450); });
      const api = { el: w, get v() { return v; }, set: x => { v = q(x); pos(); }, off: false,
        async glide(...to) { for (const t of to) { if (globalThis.__slide) { await globalThis.__slide(tr, (t - min) / (max - min)); continue; } const a = v; w.classList.add('held'); await stage.tween(700, p => set(a + (t - a) * p)); set(t); w.classList.remove('held'); drop?.(v); await wait(200); } } };
      pos(); ctl.append(w); fadeIn(w); return api;
    },
    button(label, f) { const b = button(label, () => { if (b.disabled) return; ui.touch(); knock(2); f(b); }, 'act'); b.press = () => press(b); (ctl.querySelector('.actrow') ?? ctl.appendChild(el('div', 'actrow'))).append(b); fadeIn(b); return b; },
  };
  const fadeIn = e => { if (!reduced()) e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); };

  async function open(k) {
    if (busy) return; busy = true;
    const first = i < 0, back = k < i, parts = [say, host, ctl, after]; i = k; onStep?.(k);
    if (!first && !reduced()) await Promise.all(parts.map(p => p.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${back ? 22 : -22}px)` }], { duration: 130, easing: 'ease-in', fill: 'forwards' }).finished));
    if (dead) return;
    stage?.destroy(); parts.forEach(p => p.getAnimations().forEach(a => a.cancel()));
    build();
    if (!reduced()) parts.forEach(p => p.animate([{ opacity: 0, transform: `translateX(${first ? 0 : back ? -26 : 26}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' }));
    busy = false;
  }
  function build() {
    const st = lesson.steps[i]; over = false; shown = false; keys = null; idle = 0;
    root.classList.remove('over', 'waiting'); ctl.replaceChildren(); after.replaceChildren(); on.disabled = true; show.disabled = false; show.textContent = 'Show me'; on.textContent = 'Continue';
    segs.forEach((b, k) => { b.classList.toggle('past', k < i); b.classList.toggle('here', k === i); });
    ui.say(st.say); stage = makeStage(host, ui); st.play(stage);
  }
  function finish() {
    if (over || dead) return; const st = lesson.steps[i]; over = true; ui.say(asked); keys = null; root.classList.add('over'); segs[i].classList.add('past');
    const line = el('p', '', words(st.after ?? '')); after.append(line);
    if (st.more) { const b = button('Tell me more', () => { b.remove(); after.append(m); fadeIn(m); m.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 'quiet'), m = el('p', 'more', words(st.more)); after.append(b); }
    fadeIn(after); on.disabled = false; show.disabled = true; if (i === N - 1) on.textContent = 'Finish'; if (matchMedia('(hover: hover)').matches) on.focus({ preventScroll: true });
  }
  async function showMe() { if (over || shown || busy) return; shown = true; ui.touch(); show.disabled = true; const s = stage; await s.solve?.(); await wait(1600); if (stage === s && !over && !dead) { shown = false; show.disabled = false; } }
  function forward() { if (!over || busy) return; knock(5); if (i < N - 1) open(i + 1); else end(); }
  function end() {
    onEnd?.(); finale(); stage?.destroy(); stage = null; dead = true; removeEventListener('keydown', key); clearInterval(timer);
    const nx = next && link(`#/${next.id}`, 'main', 'Next: ', next.name), big = el('div', 'emblem big'); big.innerHTML = emblem(lesson);
    const page = el('main', `lesson ended c-${lesson.color}`, el('header', 'bar', close), big, el('div', 'told', el('h1', '', words(lesson.know)), el('div', 'acts', nx, link('#/path', 'quiet', 'See the path'), lesson.prove && link(`proofs/#/${lesson.prove}`, 'quiet', 'Prove it yourself'), lesson.ask && link(`https://www.theask.club/nalanda/${lesson.ask}`, 'quiet', 'Read more on The Ask'))));
    root.replaceWith(page); api.el = page; if (!reduced()) big.animate([{ transform: 'scale(.7)', opacity: 0 }, { transform: 'scale(1.04)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' });
    nx?.focus({ preventScroll: true });
  }
  const key = e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (over && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight')) { e.preventDefault(); return forward(); }
    if (e.key === 'Escape') { go('#/path'); return; }
    if (!over && keys?.(e)) { e.preventDefault(); return; }
    if (e.key === '?' || e.key === 'h') showMe();
  };
  addEventListener('keydown', key);
  const timer = setInterval(() => { if (!over && ++idle === 3) root.classList.add('waiting'); }, 1000);
  // a turned phone or a resized window: draw this step again at the new size
  let rs, w0 = innerWidth; const size = () => { clearTimeout(rs); rs = setTimeout(() => { if (dead || busy || innerWidth === w0) return; w0 = innerWidth; const was = over; stage?.destroy(); build(); if (was) finish(); }, 180); };
  addEventListener('resize', size);
  const api = { el: root, start: () => open(clamp(at, 0, N - 1)), get stage() { return stage; }, get step() { return i; }, get over() { return over; }, open,
    stop() { dead = true; stage?.destroy(); clearInterval(timer); removeEventListener('keydown', key); removeEventListener('resize', size); } };
  return api;
}
