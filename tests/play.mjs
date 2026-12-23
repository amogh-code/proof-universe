// play.mjs: finishes every step of every lesson in a real browser with a real pointer.
// node tests/play.mjs [port] [width] [height] [part/of] [only,ids] [shots folder]
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [,, port = 8123, W = 1280, H = 800, slice = '0/1', only = '', shots = ''] = process.argv, [part, of] = slice.split('/').map(Number);
const b = await chromium.launch(), phone = +W < 700, ctx = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: phone, isMobile: phone }), p = await ctx.newPage();
await p.route('**/signature.js', r => r.fulfill({ body: '' })); let bad = 0, n = 0; const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.exposeFunction('__m', async (k, x, y) => k === 'move' ? p.mouse.move(x, y) : k === 'down' ? p.mouse.down() : p.mouse.up());
await p.exposeFunction('__touch', (x, y) => phone ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
await p.addInitScript(() => {
  const nap = ms => new Promise(r => setTimeout(r, ms)), top = (x, y, e, what) => { const t = document.elementFromPoint(x, y); if (!(t && (e.contains(t) || t.contains(e)))) throw new Error(`covered: ${what} at ${x | 0},${y | 0} by ${t?.outerHTML?.slice(0, 90)}`); if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) throw new Error(`off screen: ${what}`); };
  const guard = f => async (...a) => { try { return await f(...a); } catch (e) { (window.__fails ??= []).push(e.message); throw e; } };
  window.__hand = guard(async (s, h, to) => { await nap(420); const [x, y] = s.client(h.vx.v, h.vy.v); let c = [x, y]; const r = h.el.getBoundingClientRect(); if (!h.el.classList.contains('knob')) c = [r.x + r.width / 2, r.y + r.height / 2]; top(...c, h.el, 'handle'); const off = [c[0] - x, c[1] - y]; await __m('move', ...c); await __m('down'); for (let i = 0; i < to.length; i += 2) { const [a, b] = s.client(to[i] ?? h.x, to[i + 1] ?? h.y), [u, v] = s.client(h.x, h.y); for (let k = 1; k <= 5; k++) await __m('move', u + (a - u) * k / 5 + off[0], v + (b - v) * k / 5 + off[1]); } await __m('up'); await nap(200); });
  window.__slide = guard(async (tr, q) => { const r = tr.getBoundingClientRect(), v = +getComputedStyle(tr).getPropertyValue('--p'); await __m('move', r.x + v * r.width, r.y + r.height / 2); await __m('down'); for (let k = 1; k <= 6; k++) await __m('move', r.x + (v + (q - v) * k / 6) * r.width, r.y + r.height / 2); await __m('up'); await nap(150); });
  window.__tap = guard(async e => { if (e.closest('svg')) await nap(420); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; await nap(60); top(x, y, e, 'button ' + (e.getAttribute('aria-label') ?? e.textContent)); await __touch(x, y); await nap(120); });
});
await p.goto(`http://localhost:${port}/#/path`); await p.waitForFunction(() => globalThis.proofUniverse?.page);
const list = (await p.evaluate(() => proofUniverse.lessons.map(l => [l.id, l.steps.length, l.steps.map(s => s.say)]))).filter(([id], i) => only ? only.split(',').some(o => o === id) : i % of === part);
for (const [id, steps, says] of list) for (let k = 0; k < steps; k++) {
  n++; errs.length = 0; await p.evaluate(h => { window.__fails = []; if (location.hash === h) { location.hash = '#/path'; } location.hash = h; }, `#/${id}/${k + 1}`);
  let ok = false; try { await p.waitForFunction(k => proofUniverse.page?.step === k && proofUniverse.page.stage?.solve, k, { timeout: 4000 }); await p.waitForTimeout(450); if (shots) await p.screenshot({ path: `${shots}/${id}-${k + 1}a.png` });
    await p.evaluate(() => { const s = proofUniverse.page.stage; s.solve()?.catch?.(() => {}); }); await p.waitForFunction(() => proofUniverse.page.over, null, { timeout: 14000 }); ok = true; } catch (e) { errs.push(e.message.split('\n')[0]); }
  if (shots) { await p.waitForTimeout(500); await p.screenshot({ path: `${shots}/${id}-${k + 1}b.png` }); }
  const m = await p.evaluate(() => { const f = [], sc = document.scrollingElement; if (sc.scrollWidth > innerWidth + 1) f.push('page scrolls sideways'); const a = document.querySelector('.after'); if (a && a.scrollHeight > a.clientHeight + 2) f.push(`after text too tall (${a.scrollHeight}/${a.clientHeight})`); const s = document.querySelector('.stage')?.getBoundingClientRect(); for (const t of document.querySelectorAll('.picture text')) { const r = t.getBoundingClientRect(); if (r.width && t.style.visibility !== 'hidden' && (r.left < s.left - 3 || r.right > s.right + 3 || r.top < s.top - 8 || r.bottom > s.bottom + 8) && !t.closest('[opacity="0"],[clip-path]')) f.push(`text outside picture: ${t.textContent}`); } return [...f, ...(window.__fails ?? [])]; }).catch(() => []);
  if (!ok || errs.length || m.length) { if (!ok || errs.length) bad++; console.log(`${ok && !errs.length ? 'look' : 'FAIL'} ${id} ${k + 1} "${says[k]}"`, [...new Set([...errs, ...m])].join(' | ').slice(0, 400)); }
}
console.log(`${n - bad} of ${n} steps finished at ${W}x${H}`); await b.close(); process.exit(bad ? 1 : 0);
