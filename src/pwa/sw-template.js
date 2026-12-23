/* Nanou's Dream world — service worker (generated at build time). */
const VERSION = '__VERSION__';
const CACHE = 'ndw-' + VERSION;
const PRECACHE = __PRECACHE__;
/* ready-made pictures: their names change with their contents, so they stay valid from version to version */
const PIC_CACHE = 'ndw-pics';
const PICS = __PICS__;
const picName = (url) => url.slice(url.lastIndexOf('/') + 1);
/* Our files are the same for everybody. Some servers send "Vary: Origin", and then a stored
   script would not be recognised any more when the page asks for it: without internet, no game. */
const ANY = { ignoreSearch: true, ignoreVary: true };

/* What is in assets/ has its contents in its name: a file this device has from an older version is still good. */
async function store(cache, url) {
  if (url.includes('/assets/')) {
    const old = await caches.match(url, ANY);
    if (old) return cache.put(url, old);
  }
  return cache.add(new Request(url, { cache: 'no-cache' }));
}
/* It does not take over by itself: somebody may be halfway a level, with files of the older version.
   The page says when (pwa/update.ts); with no page open the browser does it. */
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.all(PRECACHE.map((url) => store(cache, url)))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ndw-') && k !== CACHE && k !== PIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/* The page asks for this in a quiet moment: fetch the pictures this device does not have yet, one by one. */
let filling = false;
async function fillPics() {
  if (filling) return;
  filling = true;
  try {
    const cache = await caches.open(PIC_CACHE);
    const wanted = new Set(PICS.map(picName));
    const have = new Set();
    for (const req of await cache.keys()) {
      if (wanted.has(picName(req.url))) have.add(picName(req.url));
      else await cache.delete(req);
    }
    for (const p of PICS) if (!have.has(picName(p))) await cache.add(p);
  } catch {
    /* no internet: another time */
  }
  filling = false;
}
self.addEventListener('message', (event) => {
  if (event.data === 'pics') event.waitUntil(fillPics());
  if (event.data === 'go') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never cache third-party requests
  if (url.pathname.endsWith('/version.json')) return; // which version is the newest: only the site itself knows
  if (req.mode === 'navigate') {
    // network first for the page, fall back to the cached shell when offline
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          // keep it for later without internet, but only the page that belongs to these files
          if (res.ok) {
            const copy = res.clone();
            const keep = res.clone();
            copy.text().then((html) => html.includes(VERSION) && caches.open(CACHE).then((c) => c.put('./', keep)), () => undefined);
          }
          return res;
        })
        .catch(() => caches.match('./', ANY)),
    );
    return;
  }
  if (url.pathname.includes('/pics/')) {
    event.respondWith(
      caches.open(PIC_CACHE).then((cache) =>
        cache.match(req, ANY).then(
          (hit) =>
            hit ||
            fetch(req).then((res) => {
              if (res.ok) cache.put(req, res.clone());
              return res;
            }),
        ),
      ),
    );
    return;
  }
  event.respondWith(
    caches.match(req, ANY).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
