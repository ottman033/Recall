// Recall service worker: caches the app shell so the app opens offline.
// It does not touch Firebase/Google API traffic; data offline comes from IndexedDB.
const CACHE = 'recall-shell-v1'
const SHELL = ['/', '/index.html', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png']
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(SHELL)
    // Cache the hashed JS/CSS the page needs, so the very first visit works offline too.
    const html = await (await fetch('/index.html', { cache: 'no-store' })).text()
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
    await cache.addAll(assets)
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k)
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  if (req.mode === 'navigate') { // network first, fall back to the cached shell
    event.respondWith(fetch(req).then(async (res) => {
      if (res.ok) (await caches.open(CACHE)).put('/index.html', res.clone())
      return res
    }).catch(async () => (await caches.match('/index.html')) || Response.error()))
    return
  }
  if (url.origin === self.location.origin) { // static assets: cache first
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then(async (res) => {
      if (res.ok) (await caches.open(CACHE)).put(req, res.clone())
      return res
    })))
    return
  }
  if (FONT_HOSTS.includes(url.hostname)) { // fonts: stale while revalidate
    event.respondWith(caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req)
      const net = fetch(req).then((res) => { cache.put(req, res.clone()); return res }).catch(() => hit)
      return hit || net
    }))
  }
})
