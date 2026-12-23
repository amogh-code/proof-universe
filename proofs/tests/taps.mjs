// taps.mjs — finishes every level in a real browser by tapping only what Hint points at.
// node tests/taps.mjs [port] [width] [height] [part/of]
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.PW ?? '/opt/node22/lib/node_modules/')('playwright');
const [,, port = 8123, w = 1280, h = 860, slice = '0/1', only] = process.argv, [k, of] = slice.split('/').map(Number);
const b = await chromium.launch(), touch = +w < 800, page = await (await b.newContext({ viewport: { width: +w, height: +h }, reducedMotion: 'reduce', hasTouch: touch, isMobile: touch })).newPage();
let errors = 0; page.on('pageerror', e => { errors++; console.log('error', e.message); });
await page.goto(`http://localhost:${port}/proofs/`);
await page.evaluate(() => proofUniverse.checked.done);
const ids = only ? [only] : (await page.evaluate(() => proofUniverse.levels.filter(l => !l.aux).map(l => l.id))).filter((_, i) => i % of === k);
let ok = 0;
const spot = sel => page.evaluate(sel => {
  const e = document.querySelector(sel); if (!e) return null; e.scrollIntoView({ block: 'center' });
  const lit = x => { while (x) { if (x._to?.length) return x; x = x.parentElement; } return null; };
  const rs = [...e.getClientRects(), ...[...e.querySelectorAll('*')].flatMap(x => [...x.getClientRects()])];
  for (const r of rs) { const x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); if (!t || !e.contains(t)) continue; if (e._to ? lit(t) === e : !t.closest('button') || e.matches('button')) return [x, y]; }
  return [];
}, sel);
const tap = async sel => { const p = await spot(sel); if (!p) return false; if (!p.length) throw new Error(`can’t reach ${sel}`); touch ? await page.touchscreen.tap(...p) : await page.mouse.click(...p); return true; };
for (const id of ids) {
  await page.evaluate(id => { location.hash = `#/${id}`; }, id); await page.waitForSelector('.board .goal');
  let n = 0, why = '';
  try {
    for (; n < 60 && !await page.$('.play.done'); n++) {
      await page.evaluate(() => document.querySelectorAll('.bar button')[1].click());
      const m = await page.evaluate(() => { const q = s => document.querySelector(s); const held = q('.do .held'), near = q('.do .near'); return { tool: held?.dataset.tool, id: held?.dataset.id, near: near && { box: near.closest('[data-id]').dataset.id, path: near.matches('[data-id]') ? null : near.dataset.path } }; });
      if (m.tool) await tap(`[data-tool="${m.tool}"]`); else if (m.id) await tap(`[data-id="${m.id}"]`);
      if (m.near) { const sel = `[data-id="${m.near.box}"]` + (m.near.path === null ? '' : ` [data-path="${m.near.path}"]`); if (!await page.evaluate(s => !!document.querySelector(s)?._to?.length, sel)) { why = `${sel} is not lit`; break; } await tap(sel); }
      else if (!m.tool && m.id !== 'goal') await tap('.open');
      if (await page.$('.panel input')) { if (!await tap('.offer')) { why = 'no suggestion'; break; } }
      else if (await page.$('.panel .key')) await tap('.panel .offer');
    }
  } catch (e) { why = e.message.split('\n')[0]; }
  if (await page.$('.play.done')) ok++; else { console.log('✗', id, `after ${n}`, why, '|', (await page.$eval('.note', e => e.textContent)), '|', await page.$$eval('.tile', x => x.map(e => e.getAttribute('aria-label')).join(' ; '))); if (only) await page.screenshot({ path: '/tmp/stuck.png' }); }
}
console.log(`${ok} of ${ids.length} levels finished by tapping (${w}×${h}); ${errors} errors`);
await b.close(); process.exit(ok === ids.length && !errors ? 0 : 1);
