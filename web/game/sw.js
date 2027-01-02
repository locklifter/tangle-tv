// Keeps the whole game on the device, so that it opens at once and plays without a connection. server.js fills in the list
// of files, each with a mark of its contents: a new version of the game only downloads what changed.
const FILES = {/*files*/}, STORE = 'tangle';
const key = (f, mark) => new URL(`${f}?v=${mark}`, self.registration.scope).href;
const LATER = /\.(mp3|png)$/; // the game plays without these, so installing does not wait for them
async function fill(list) {
  const store = await caches.open(STORE);
  await Promise.all(list.map(async ([f, mark]) => {
    if (await store.match(key(f, mark))) return;
    const r = await fetch(new URL(f, self.registration.scope), { cache: 'no-cache' });
    if (!r.ok) throw new Error(f + ' ' + r.status);
    await store.put(key(f, mark), r);
  }));
}
const ASKED = /^(def|place|amb)-|^pieces\.js|^music-(lobby|play)-(forest|beach|chalet|space)|^cat([3-9]|1[145])\.webp|^(skin|tray[45])-/; // the meanings of words, the pictures and sounds of places, the companions at rest (see art.js) and the skins of the board are kept once they have been used. What draws the screens (pixi, knit, play, hall, porch…) is never one of them: a game without the network needs it from the start
const all = Object.entries(FILES), later = all.filter(([f]) => LATER.test(f) && !ASKED.test(f)), first = all.filter(([f]) => !LATER.test(f) && !ASKED.test(f));
self.addEventListener('install', e => e.waitUntil(fill(first).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const store = await caches.open(STORE), wanted = new Set(all.map(([f, mark]) => key(f, mark)));
  for (const r of await store.keys()) if (!wanted.has(r.url)) await store.delete(r);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'fill') e.waitUntil(fill(later).catch(() => {})); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  let f = u.pathname.slice(base.pathname.length); if (f === '' || f === 'index.html') f = './';
  if (!Object.hasOwn(FILES, f)) return; // parties, for one, always go to the server
  e.respondWith((async () => {
    const store = await caches.open(STORE), k = key(f, FILES[f]), kept = await store.match(k);
    if (kept) return kept;
    const r = await fetch(e.request);
    if (r.status === 200) e.waitUntil(store.put(k, r.clone()));
    return r;
  })());
});
