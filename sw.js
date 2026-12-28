// Pages and words: newest version first, saved copy when offline. Sound and fonts: saved copy first.
const C = 'americano-sina-1', SOUND = 'americano-sina-sound-1';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'fonts/fonts.css', 'd/words.json', 'd/grammar.json', 'audio/silence.mp3', 'icons/icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.allSettled(SHELL.map(u => c.add(u))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('americano-sina') && k !== C && k !== SOUND).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const put = (n, req, r) => { if (r.status === 200) { const k = r.clone(); caches.open(n).then(c => c.put(req, k)); } return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\.(mp3|woff2)$/.test(u.pathname)) {
    // ask for the whole file, so that it can be saved and answered in ranges
    e.respondWith(caches.match(u.href).then(hit => hit || fetch(u.href).then(r => put(SOUND, u.href, r))).then(r => ranged(e.request, r)));
    return;
  }
  const net = fetch(e.request).then(r => put(C, e.request, r));
  e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 4000))]).catch(() => caches.match(e.request, {ignoreSearch: true}).then(hit => hit || net)));
});
async function ranged(req, res) {
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m || res.status !== 200) return res;
  const b = await res.arrayBuffer(), from = +m[1], to = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1;
  return new Response(b.slice(from, to + 1), {status: 206, headers: {'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${b.byteLength}`, 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes'}});
}
