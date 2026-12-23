// Keeps a copy of every lesson, so they open without internet. Online, the newest files always win.
const KEEP = 'lessons', FILES = ['./', 'style.css', 'icon.svg', 'app.webmanifest', ...['app', 'dom', 'emblems', 'home', 'player', 'sound', 'stage', 'lessons/index', 'lessons/kit', 'lessons/1-number', 'lessons/2-balance', 'lessons/3-shape', 'lessons/4-growth', 'lessons/5-change', 'lessons/6-chance', 'lessons/7-space', 'lessons/8-edge'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(KEEP).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !/^https?:/.test(e.request.url)) return;
  e.respondWith((async () => {
    const c = await caches.open(KEEP);
    try { const r = await fetch(e.request); if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }
    catch (x) { const r = await c.match(e.request, { ignoreSearch: true }); if (r) return r; throw x; }
  })());
});
