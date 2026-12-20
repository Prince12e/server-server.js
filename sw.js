// Service worker: تحديثات تلقائية بدون ما تغيّر رقم النسخة كل مرة.
// - الصفحات وملفات الكود (js/css): الشبكة أولاً (مع تحقق سريع من التغيير) ولو النت بطيء/مقطوع نرجع للكاش.
// - الصور/الخطوط/الأصوات: من الكاش فوراً + تحديث في الخلفية.
const CACHE = "rv-static-v11";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("rv-static-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
const keyOf = r => { const u = new URL(r.url); return u.origin + u.pathname; };   /* نتجاهل ?v= عشان نسخة واحدة بس في الكاش */
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;                       /* Firebase / Agora / Cloudinary: المتصفح يتصرف عادي */
  const isCode = /\.(js|css|json)$/i.test(u.pathname);
  const isMedia = /\.(png|webp|gif|jpe?g|svg|ico|mp3|woff2?)$/i.test(u.pathname);
  if (r.mode === "navigate" || (!isCode && !isMedia)) {            /* HTML: الشبكة أولاً */
    e.respondWith(fetch(r).catch(() => caches.match(r)));
    return;
  }
  if (isCode) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const key = keyOf(r), hit = await c.match(key);
      const net = fetch(r.url, { cache: "no-cache" }).then(res => { if (res && res.ok) c.put(key, res.clone()); return res; });
      if (!hit) return net;                                        /* أول مرة: لازم نستنى الشبكة */
      /* في كاش: لو الشبكة ردّت في 4 ثواني نستخدم الأحدث، وإلا نستخدم الكاش وهي تكمّل تحدّث في الخلفية */
      return Promise.race([net, new Promise(res => setTimeout(() => res(hit), 4000))]).catch(() => hit);
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(r);
    const net = fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
