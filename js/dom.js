// dom.js: tiny helper for building the page.
export function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; }
export function button(label, f, cls = '') { const b = el('button', cls, label); b.type = 'button'; b.addEventListener('click', f); return b; }
export function link(href, cls, ...kids) { const a = el('a', cls, ...kids); a.href = href; return a; }
// words with maths in them: *a* leans, ^2 lifts
export function words(text) {
  const out = document.createDocumentFragment();
  text = String(text).replace(/ ([+−×÷]) /g, '\u00a0$1\u00a0').replace(/ = /g, '\u00a0= ');
  for (const m of text.matchAll(/\*([^*]+)\*|\^(\{[^}]*\}|.)|([^*^]+)/g)) out.append(m[1] ? el('i', 'mx', ...lift(m[1])) : m[2] ? el('sup', '', m[2].replace(/[{}]/g, '')) : m[3]);
  return out;
}
const lift = t => [...t.matchAll(/\^(\{[^}]*\}|.)|([^^]+)/g)].map(m => m[1] ? el('sup', '', m[1].replace(/[{}]/g, '')) : m[2]);
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } },
};
