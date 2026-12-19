/* ==========================================================
   REAL VOICE — frame-fit.js
   ضبط الإطار على الصورة بشكل احترافي، أيًّا كان شكل الإطار أو الصورة.

   الفكرة: بنقيس "الفتحة" الشفافة جوه الإطار (أكبر دايرة تتحط فيها)،
   ونسمّك الحلقة، وبعدين الصورة بتتحط كدايرة كاملة أكبر من الفتحة بشوية
   بحيث حوافها تستخبّى تحت حلقة الإطار — من غير فراغ ولا حواف مربعة.
   بيشتغل على: المقاعد، البروفايل، الشات، أي مكان فيه .has-profile-frame
   ========================================================== */
(function (global) {
  "use strict";

  var N = 256;                                   /* دقة القياس */
  var ALPHA = 40;                                /* أقل شفافية تتحسب "جسم إطار" */
  var DEF = { h: 0.58, cx: 0.5, cy: 0.5, p: 1.05 };
  var cache = Object.create(null);               /* url → نتيجة القياس */
  var waiting = Object.create(null);             /* url → [callbacks] */

  function put(par, m) {
    par.style.setProperty("--fh", m.h);
    par.style.setProperty("--fcx", m.cx);
    par.style.setProperty("--fcy", m.cy);
    par.style.setProperty("--fp", m.p);
  }

  /* ---------- القياس ---------- */
  function analyse(im) {
    var c = document.createElement("canvas"); c.width = N; c.height = N;
    var x = c.getContext("2d");
    /* بنرسمها بنفس منطق object-fit:contain عشان القياس يطابق اللي على الشاشة */
    var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    if (!w || !h) return null;
    var k = Math.min(N / w, N / h), dw = w * k, dh = h * k;
    x.drawImage(im, (N - dw) / 2, (N - dh) / 2, dw, dh);
    var d = x.getImageData(0, 0, N, N).data;
    var solid = function (px, py) {
      if (px < 0 || py < 0 || px >= N || py >= N) return false;
      return d[(py * N + px) * 4 + 3] >= ALPHA;
    };

    /* 1) مركز الفتحة: flood-fill من نص الصورة لو هو شفاف */
    var cx = N / 2, cy = N / 2, mid = (N >> 1) * N + (N >> 1);
    if (d[mid * 4 + 3] >= ALPHA) return null;     /* نص الإطار مصمت → مفيش فتحة */
    var seen = new Uint8Array(N * N), st = [mid], minx = N, maxx = 0, miny = N, maxy = 0, enclosed = true;
    seen[mid] = 1;
    while (st.length) {
      var q = st.pop(), px = q % N, py = (q / N) | 0;
      if (px < minx) minx = px; if (px > maxx) maxx = px;
      if (py < miny) miny = py; if (py > maxy) maxy = py;
      if (px === 0 || py === 0 || px === N - 1 || py === N - 1) enclosed = false;
      var nb = [px > 0 ? q - 1 : -1, px < N - 1 ? q + 1 : -1, py > 0 ? q - N : -1, py < N - 1 ? q + N : -1];
      for (var i = 0; i < 4; i++) { var t = nb[i]; if (t >= 0 && !seen[t] && d[t * 4 + 3] < ALPHA) { seen[t] = 1; st.push(t); } }
    }
    if (enclosed) { cx = (minx + maxx + 1) / 2; cy = (miny + maxy + 1) / 2; }

    /* 2) مسح شعاعي: أقرب جسم إطار في كل اتجاه (= نصف قطر الفتحة) وسمك الحلقة */
    var RAYS = 120, rs = [], ts = [], maxR = N * 0.75;
    for (var a = 0; a < RAYS; a++) {
      var ang = (a / RAYS) * Math.PI * 2, dx = Math.cos(ang), dy = Math.sin(ang), r = 0, hit = -1;
      for (r = 1; r < maxR; r += 0.5) {
        if (solid(Math.round(cx + dx * r), Math.round(cy + dy * r))) { hit = r; break; }
      }
      if (hit < 0) continue;                      /* الاتجاه ده مفتوح (مفيش حلقة) */
      var th = 0;
      for (var r2 = hit; r2 < hit + N * 0.16; r2 += 0.5) {
        if (!solid(Math.round(cx + dx * r2), Math.round(cy + dy * r2))) break;
        th = r2 - hit;
      }
      rs.push(hit); ts.push(th);
    }
    if (rs.length < RAYS * 0.5) return null;      /* إطار مفتوح أغلبه: نستخدم الافتراضي */
    rs.sort(function (p, q2) { return p - q2; });
    ts.sort(function (p, q2) { return p - q2; });
    var r0 = rs[Math.floor(rs.length * 0.1)];     /* شعاع رقم 10% عشان شرارة صغيرة ما تصغّرش الصورة */
    var thick = ts[Math.floor(ts.length * 0.5)];
    var ov = Math.max(1.5, Math.min(thick * 0.55, N * 0.035)); /* قد إيه الصورة تدخل تحت الحلقة */
    var hole = (2 * r0) / N;
    return {
      h: Math.max(0.25, Math.min(0.95, hole)),
      cx: Math.max(0.3, Math.min(0.7, cx / N)),
      cy: Math.max(0.3, Math.min(0.7, cy / N)),
      p: Math.max(1, Math.min(1.12, (r0 + ov) / r0))
    };
  }

  function measure(url, cb) {
    if (url in cache) { cb(cache[url]); return; }
    if (waiting[url]) { waiting[url].push(cb); return; }
    waiting[url] = [cb];
    var done = function (m) {
      cache[url] = m || DEF;
      var l = waiting[url] || []; delete waiting[url];
      l.forEach(function (f) { f(cache[url]); });
    };
    var im = new Image(); im.crossOrigin = "anonymous";
    im.onload = function () { var m = null; try { m = analyse(im); } catch (e) { m = null; } done(m); };
    im.onerror = function () { done(null); };
    im.src = url;
  }

  /* ---------- الربط ---------- */
  function fit(img) {
    try {
      var par = img && img.parentNode, url = img && (img.currentSrc || img.src);
      if (!par || !url || par.__rvFit === url) return;
      par.__rvFit = url;
      if (url in cache) { put(par, cache[url]); return; }
      put(par, DEF);
      measure(url, function (m) { if (par.__rvFit === url) put(par, m); });
    } catch (e) { /* */ }
  }
  global.rvFrameFit = fit;                        /* بيستبدل النسخة القديمة اللي في script.js */

  /* أي إطار يتضاف للصفحة يتظبط فورًا (قبل أول رسم) من غير ما نستنى onload */
  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.classList && node.classList.contains("profile-frame-overlay")) fit(node);
    var l = node.querySelectorAll ? node.querySelectorAll(".profile-frame-overlay") : [];
    for (var i = 0; i < l.length; i++) fit(l[i]);
  }
  function watch() {
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        for (var i = 0; i < m.addedNodes.length; i++) scan(m.addedNodes[i]);
        if (m.type === "attributes") scan(m.target);
      });
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
    scan(document.body);
  }

  /* ---------- التنسيق: الصورة دايرة كاملة على مقاس الفتحة ---------- */
  var css = [
    /* حجم الصورة = حجم الفتحة × معامل الدخول تحت الحلقة */
    ".has-profile-frame:not(#_):not(#_):not(#_):not(#_)>.avatar-photo," +
    "#room-view #room-seats .seat.has-frame .seat-orb:not(#_):not(#_):not(#_):not(#_)>.avatar-photo{" +
    "width:calc(var(--fo,1.4)*var(--fh,.58)*var(--fp,1.05)*100%)!important;" +
    "height:calc(var(--fo,1.4)*var(--fh,.58)*var(--fp,1.05)*100%)!important;" +
    "aspect-ratio:1/1;border-radius:50%!important;object-fit:cover!important;object-position:center;" +
    "background:#2a2147;z-index:2!important}",
    /* لو مفيش صورة (حروف الاسم): دايرة بنفس المقاس بدل حروف طايرة */
    ".has-profile-frame:not(#_):not(#_):not(#_):not(#_)>span{" +
    "position:absolute!important;left:50%;top:50%;transform:translate(-50%,-50%);" +
    "width:calc(var(--fo,1.4)*var(--fh,.58)*var(--fp,1.05)*100%);" +
    "height:calc(var(--fo,1.4)*var(--fh,.58)*var(--fp,1.05)*100%);" +
    "border-radius:50%;display:grid;place-items:center;background:#2a2147;color:#fff;font-weight:900;z-index:2}",
    /* الإطار فوق الصورة دايمًا، وما يلمسش لمس الضغط */
    ".has-profile-frame:not(#_):not(#_):not(#_):not(#_)>.profile-frame-overlay{z-index:6!important;pointer-events:none!important}"
  ].join("\n");

  function init() {
    var s = document.createElement("style"); s.id = "rv-frame-fit"; s.textContent = css;
    document.body.appendChild(s);                 /* آخر حاجة في الصفحة = ليها الأولوية */
    watch();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})(window);
