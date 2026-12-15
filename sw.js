// Service worker: الصفحات network-first، والملفات الثابتة (js/css/صور/خطوط) من الكاش فوراً + تحديث في الخلفية.
// ملفات التطبيق عليها ?v=رقم، فأي تحديث برقم جديد بيتحمّل لوحده.
const CACHE = "rv-static-v1";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("rv-static-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;                       /* Firebase / Agora / Cloudinary: المتصفح يتصرف عادي */
  const isStatic = /\.(js|css|png|webp|gif|jpe?g|svg|ico|mp3|woff2?)$/i.test(u.pathname);
  if (r.mode === "navigate" || !isStatic) {                       /* HTML: الشبكة أولاً */
    e.respondWith(fetch(r).catch(() => caches.match(r)));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(r);
    const net = fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
