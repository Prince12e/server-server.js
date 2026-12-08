/* RV_BUILD 38 */
/* REAL VOICE \u2014 v38 (Firebase + Agora + Lucky Gifts Atomic Engine + Auto-Room) */
(function (global) {
  "use strict";

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyDyx4MBxvRM0L5FrrjVOfVePlKRSxGpMg4",
    authDomain: "real-voice-aec71.firebaseapp.com",
    databaseURL: "https://real-voice-aec71-default-rtdb.firebaseio.com",
    projectId: "real-voice-aec71",
    storageBucket: "real-voice-aec71.firebasestorage.app",
    messagingSenderId: "1051527775983",
    appId: "1:1051527775983:web:ae3794c162184fd56b7d1a"
  };

  var RTC_TOKEN_ENDPOINT = "https://rv-api-prince12yua.vercel.app/rtc-token";
  var FALLBACK_TOKEN_URL = "https://rv-api-prince12yua.vercel.app/rtc-token";
  var ECONOMY_API_BASE = "https://rv-api-prince12yua.vercel.app";
  var AGORA_APP_ID = "582dadd9dbff40f7bddb64b66d9a1e8b"; /* App ID عام (مش سر) — بيمنع مشكلة رجوع Certificate بدله من السيرفر */
  var FUNCTIONS_BASE = "https://us-central1-real-voice-aec71.cloudfunctions.net";

  var CONFIG = {
    storageKeyPrefix: "rv_state_v27_",
    guestStorageKey: "rv_guest_state_v27",
    guestSessionIdKey: "rv_guest_uid_v27",
    guestModeKey: "rv_guest_mode_v27",
    onboardDoneKeyPrefix: "rv_onboard_done_v27_",
    maxLevel: 100,
    xpPerLevel: 100,
    initialSpecialIdNumber: 1000001,
    maxSpecialIdNumber: 9999999,
    dmInitialLimit: 25,
    dmPageStep: 20,
    socialPageSize: 15,
    rateLimitWindowMs: 10000,
    rateLimitMaxActions: 15,
    badWords: ["\u0634\u062a\u064a\u0645\u0629", "\u0642\u0630\u0631", "\u062d\u0642\u064a\u0631", "\u063a\u0628\u064a", "\u0643\u0644\u0628", "\u062d\u0645\u0627\u0631"]
  };

  var VOICE_STATES = {
    DISCONNECTED: "DISCONNECTED",
    CONNECTING: "CONNECTING",
    CONNECTED: "CONNECTED",
    RECONNECTING: "RECONNECTING",
    FAILED: "FAILED"
  };

  var GIFT_COIN_PRICES = { heart: 10, rose: 25, crown: 150, car: 300, rocket: 500, diamond: 800, vip: 1500, castle: 3000 };
  var DEFAULT_GIFTS = [];
  /* تنسيق العملات: أرقام كاملة */
  function fmtCoins(n) {
    /* أرقام كاملة بدون اختصار (1000 تفضل 1000 مش 1k) */
    n = Number(n) || 0; var sign = n < 0 ? "-" : "";
    return sign + String(Math.floor(Math.abs(n)));
  }

  /* \u0643\u062a\u0627\u0644\u0648\u062c \u0647\u062f\u0627\u064a\u0627 \u0627\u0644\u062d\u0638 \u0627\u0644\u0640 10 \u0627\u0644\u062b\u0627\u0628\u062a\u0629 \u0628\u0627\u0644\u062a\u0631\u062a\u064a\u0628 \u0627\u0644\u0645\u0639\u062a\u0645\u062f \u0648\u0623\u0635\u0648\u0644 SVG \u0645\u062d\u0644\u064a\u0629 \u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u0627\u0633\u062a\u0628\u062f\u0627\u0644 */
  var LUCKY_GIFT_ASSETS = {
    lucky_star: '<svg viewBox="0 0 64 64" width="38" height="38"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs><polygon points="32,6 39,23 58,24 43,36 48,55 32,45 16,55 21,36 6,24 25,23" fill="url(#lg1)" stroke="#fff7ed" stroke-width="2"/></svg>',
    lucky_rose: '<svg viewBox="0 0 64 64" width="38" height="38"><circle cx="32" cy="26" r="16" fill="#e11d48"/><circle cx="32" cy="24" r="10" fill="#fb7185"/><path d="M32 42 V58 M32 50 C22 46 18 40 24 38 M32 48 C42 44 46 38 40 36" stroke="#22c55e" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
    lucky_gem: '<svg viewBox="0 0 64 64" width="38" height="38"><polygon points="20,10 44,10 56,26 32,56 8,26" fill="#06b6d4" stroke="#cffafe" stroke-width="2"/><polygon points="20,10 32,26 44,10" fill="#67e8f9"/><polygon points="8,26 32,26 32,56" fill="#0891b2"/></svg>',
    lucky_crown: '<svg viewBox="0 0 64 64" width="38" height="38"><path d="M10 46 L14 20 L26 32 L32 14 L38 32 L50 20 L54 46 Z" fill="#f59e0b" stroke="#fef3c7" stroke-width="2"/><rect x="10" y="46" width="44" height="8" rx="3" fill="#d97706"/></svg>',
    lucky_chest: '<svg viewBox="0 0 64 64" width="38" height="38"><rect x="10" y="24" width="44" height="28" rx="6" fill="#92400e" stroke="#fbbf24" stroke-width="2"/><path d="M10 26 C10 14 54 14 54 26 Z" fill="#b45309" stroke="#fbbf24" stroke-width="2"/><rect x="28" y="22" width="8" height="14" rx="2" fill="#fde047"/></svg>',
    lucky_rocket: '<svg viewBox="0 0 64 64" width="38" height="38"><path d="M32 8 C42 18 44 34 40 46 L24 46 C20 34 22 18 32 8 Z" fill="#f43f5e"/><circle cx="32" cy="26" r="5" fill="#e0f2fe"/><path d="M24 40 L14 50 L24 46 Z M40 40 L50 50 L40 46 Z" fill="#f59e0b"/></svg>',
    lucky_planet: '<svg viewBox="0 0 64 64" width="38" height="38"><circle cx="32" cy="32" r="16" fill="#8b5cf6"/><ellipse cx="32" cy="32" rx="28" ry="8" transform="rotate(-22 32 32)" fill="none" stroke="#38bdf8" stroke-width="4"/></svg>',
    lucky_palace: '<svg viewBox="0 0 64 64" width="38" height="38"><path d="M16 28 C16 16 48 16 48 28 Z" fill="#f59e0b"/><rect x="12" y="28" width="40" height="26" rx="3" fill="#7c3aed" stroke="#fde68a" stroke-width="2"/><rect x="27" y="38" width="10" height="16" rx="5" fill="#fde047"/></svg>',
    lucky_galaxy: '<svg viewBox="0 0 64 64" width="38" height="38"><circle cx="32" cy="32" r="22" fill="#1e1b4b"/><path d="M32 14 C46 14 50 32 38 42 C26 52 14 40 20 26 C24 18 36 20 36 30" fill="none" stroke="#e879f9" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="#fef08a"/></svg>',
    lucky_diamond: '<svg viewBox="0 0 64 64" width="38" height="38"><polygon points="18,8 46,8 58,24 32,58 6,24" fill="#38bdf8" stroke="#ffffff" stroke-width="2"/><polygon points="18,8 32,24 46,8" fill="#bae6fd"/><polygon points="32,24 58,24 32,58" fill="#0284c7"/></svg>'
  };

  var DEFAULT_LUCKY_CATALOG = [
    { id: "lucky_star", nameAr: "\u0646\u062c\u0645\u0629 \u0627\u0644\u062d\u0638", price: 100, recipientReward: 10, maxSenderReward: 1000, sortOrder: 1, active: true },
    { id: "lucky_rose", nameAr: "\u0648\u0631\u062f\u0629 \u0627\u0644\u062d\u0638", price: 200, recipientReward: 20, maxSenderReward: 2000, sortOrder: 2, active: true },
    { id: "lucky_gem", nameAr: "\u062c\u0648\u0647\u0631\u0629 \u0627\u0644\u062d\u0638", price: 300, recipientReward: 30, maxSenderReward: 3000, sortOrder: 3, active: true },
    { id: "lucky_crown", nameAr: "\u062a\u0627\u062c \u0627\u0644\u062d\u0638", price: 500, recipientReward: 50, maxSenderReward: 5000, sortOrder: 4, active: true },
    { id: "lucky_chest", nameAr: "\u0635\u0646\u062f\u0648\u0642 \u0627\u0644\u062d\u0638", price: 1000, recipientReward: 100, maxSenderReward: 10000, sortOrder: 5, active: true },
    { id: "lucky_rocket", nameAr: "\u0635\u0627\u0631\u0648\u062e \u0627\u0644\u062d\u0638", price: 2000, recipientReward: 200, maxSenderReward: 20000, sortOrder: 6, active: true },
    { id: "lucky_planet", nameAr: "\u0643\u0648\u0643\u0628 \u0627\u0644\u062d\u0638", price: 3000, recipientReward: 300, maxSenderReward: 30000, sortOrder: 7, active: true },
    { id: "lucky_palace", nameAr: "\u0642\u0635\u0631 \u0627\u0644\u062d\u0638", price: 5000, recipientReward: 500, maxSenderReward: 50000, sortOrder: 8, active: true },
    { id: "lucky_galaxy", nameAr: "\u0645\u062c\u0631\u0629 \u0627\u0644\u062d\u0638", price: 7500, recipientReward: 750, maxSenderReward: 75000, sortOrder: 9, active: true },
    { id: "lucky_diamond", nameAr: "\u0623\u0644\u0645\u0627\u0633\u0629 \u0627\u0644\u062d\u0638", price: 10000, recipientReward: 1000, maxSenderReward: 100000, sortOrder: 10, active: true }
  ];

  var DEFAULT_LUCKY_ODDS = [
    { label: "0×", multiplierBps: 0, weight: 3604.6, pct: "36.046%" },
    { label: "0.3×", multiplierBps: 3000, weight: 2000, pct: "20%" },
    { label: "0.5×", multiplierBps: 5000, weight: 1800, pct: "18%" },
    { label: "1×", multiplierBps: 10000, weight: 1400, pct: "14%" },
    { label: "2×", multiplierBps: 20000, weight: 650, pct: "6.5%" },
    { label: "3×", multiplierBps: 30000, weight: 300, pct: "3%" },
    { label: "5×", multiplierBps: 50000, weight: 160, pct: "1.6%" },
    { label: "10×", multiplierBps: 100000, weight: 70, pct: "0.7%" },
    { label: "50×", multiplierBps: 500000, weight: 12, pct: "0.12%" },
    { label: "100×", multiplierBps: 1000000, weight: 3, pct: "0.03%" },
    { label: "500×", multiplierBps: 5000000, weight: 0.4, pct: "0.004%" }
  ];

  var VIP_TIERS = [
    { level: 1, name: "VIP \u0641\u0636\u064a", badge: "\ud83e\udd48 VIP 1", perks: ["\u0634\u0627\u0631\u0629 VIP 1", "\u0625\u0637\u0627\u0631 \u0645\u0645\u064a\u0632", "\u0647\u062f\u0627\u064a\u0627 VIP 1+"] },
    { level: 2, name: "VIP \u0630\u0647\u0628\u064a", badge: "\ud83e\udd47 VIP 2", perks: ["\u0634\u0627\u0631\u0629 VIP 2", "\u0644\u0648\u0646 \u0627\u0633\u0645 \u0630\u0647\u0628\u064a", "\u0647\u062f\u0627\u064a\u0627 VIP 1-2"] },
    { level: 3, name: "VIP \u0645\u0644\u0643\u064a", badge: "\ud83d\udc51 VIP 3", perks: ["\u0634\u0627\u0631\u0629 VIP 3", "\u062f\u062e\u0648\u0644 \u0645\u0644\u0643\u064a \u0645\u0645\u064a\u0632", "\u062c\u0645\u064a\u0639 \u0647\u062f\u0627\u064a\u0627 VIP"] }
  ];

  var EMOJIS = ["\ud83d\ude00", "\ud83d\ude02", "\ud83d\ude0d", "\ud83d\udd25", "\ud83d\udc4f", "\u2764\ufe0f", "\ud83d\ude0e", "\ud83c\udf89", "\ud83d\ude4f", "\ud83d\ude22", "\ud83d\udc4d", "\ud83d\udc8e"];
  var CATEGORIES = { chat: "\u062f\u0631\u062f\u0634\u0629", games: "\u0623\u0644\u0639\u0627\u0628", vip: "VIP", music: "\u0645\u0648\u0633\u064a\u0642\u0649", friends: "\u0623\u0635\u062f\u0642\u0627\u0621" };
  var COVERS = ["#7c3aed", "#2563eb", "#db2777", "#0891b2", "#ea580c", "#16a34a"];
  var COVER_ICONS = ["\ud83c\udf99\ufe0f", "\ud83c\udfae", "\ud83c\udfb5", "\ud83d\udc51", "\u2615", "\ud83c\udf19"];

  var DEFAULT_TRACKS = [
    { id: "t1", title: "Night Chill Beat", artist: "\u0645\u0648\u0633\u064a\u0642\u0649 \u0647\u0627\u062f\u0626\u0629", cover: "\ud83c\udfb5", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
    { id: "t2", title: "Acoustic Vibes", artist: "\u062c\u064a\u062a\u0627\u0631 \u0644\u064a\u0644\u064a", cover: "\ud83c\udfb8", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
    { id: "t3", title: "Midnight Lounge", artist: "\u0633\u0647\u0631\u0629 \u0631\u0627\u064a\u0642\u0629", cover: "\ud83c\udf19", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
  ];

  var STICKERS = [
    { id: "s1", e: "\ud83e\udd73", n: "\u062d\u0641\u0644\u0629" }, { id: "s2", e: "\ud83c\udfa4", n: "\u063a\u0646\u0627\u0621" }, { id: "s3", e: "\ud83d\udc51", n: "\u0645\u0644\u0643\u064a" },
    { id: "s4", e: "\ud83d\udd25", n: "\u0646\u0627\u0631" }, { id: "s5", e: "\ud83d\udc96", n: "\u062d\u0628" }, { id: "s6", e: "\ud83d\ude02", n: "\u0636\u062d\u0643" }
  ];

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* ===== ضبط الإطار تلقائياً: بنقيس "الفتحة" الشفافة جوه الإطار ونظبط حجم الصورة عليها (الإطار ما يغطيش الصورة) ===== */
  var FRAME_FIT = {}, FRAME_FIT_DEFAULT = { h: 0.58, cx: 0.5, cy: 0.5 };
  global.rvFrameFit = function (img) {
    try {
      var par = img && img.parentNode, url = img && (img.currentSrc || img.src);
      if (!par || !url) return;
      function apply(m) { par.style.setProperty("--fh", m.h); par.style.setProperty("--fcx", m.cx); par.style.setProperty("--fcy", m.cy); }
      if (FRAME_FIT[url]) { apply(FRAME_FIT[url]); return; }
      if (FRAME_FIT[url] === 0) { apply(FRAME_FIT_DEFAULT); return; }
      var im = new Image(); im.crossOrigin = "anonymous";
      im.onload = function () {
        var m = null;
        try {
          var N = 160, c = document.createElement("canvas"); c.width = N; c.height = N;
          var x = c.getContext("2d"); x.drawImage(im, 0, 0, N, N);
          var d = x.getImageData(0, 0, N, N).data;
          var open = function (k) { return d[k * 4 + 3] < 40; };
          var start = (N >> 1) * N + (N >> 1);
          if (open(start)) {
            var seen = new Uint8Array(N * N), st = [start], minx = N, maxx = 0, miny = N, maxy = 0; seen[start] = 1;
            while (st.length) {
              var k = st.pop(), px = k % N, py = (k / N) | 0;
              if (px < minx) minx = px; if (px > maxx) maxx = px; if (py < miny) miny = py; if (py > maxy) maxy = py;
              var nb = [px > 0 ? k - 1 : -1, px < N - 1 ? k + 1 : -1, py > 0 ? k - N : -1, py < N - 1 ? k + N : -1];
              for (var q = 0; q < 4; q++) { var t = nb[q]; if (t >= 0 && !seen[t] && open(t)) { seen[t] = 1; st.push(t); } }
            }
            var enclosed = minx > 0 && miny > 0 && maxx < N - 1 && maxy < N - 1; /* لو الفتحة بتوصل لحرف الصورة يبقى مش فتحة حقيقية */
            if (enclosed) {
              var w = (maxx - minx + 1) / N, h = (maxy - miny + 1) / N;
              m = { h: Math.max(0.3, Math.min(0.95, Math.min(w, h))), cx: (minx + maxx + 1) / 2 / N, cy: (miny + maxy + 1) / 2 / N };
            }
          }
        } catch (e) { m = null; }
        FRAME_FIT[url] = m || 0; apply(m || FRAME_FIT_DEFAULT);
      };
      im.onerror = function () { FRAME_FIT[url] = 0; apply(FRAME_FIT_DEFAULT); };
      im.src = url;
    } catch (e) { /* */ }
  };
  function initials(n) { n = String(n || "").trim(); return n ? n.slice(0, 2) : "RV"; }
  function now() { return Date.now(); }
  function serverTs() {
    if (global.firebase && firebase.database && firebase.database.ServerValue && firebase.database.ServerValue.TIMESTAMP) {
      return firebase.database.ServerValue.TIMESTAMP;
    }
    return Date.now();
  }
  function timeStr(t) {
    var d = new Date(typeof t === "number" ? t : Date.now());
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }
  function dateTimeStr(t) {
    var d = new Date(typeof t === "number" ? t : Date.now());
    return d.toLocaleDateString("ar-EG") + " " + timeStr(t);
  }
  function uid() { return "u" + Math.random().toString(36).slice(2, 9); }
  function formatSpecialId(numVal) {
    var n = Math.max(CONFIG.initialSpecialIdNumber, Math.min(CONFIG.maxSpecialIdNumber, Math.floor(Number(numVal || CONFIG.initialSpecialIdNumber))));
    return String(n).padStart(7, "0");
  }
  function normalizeSpecialId(val, fallbackNum) {
    if (typeof val === "string" && /^\d{7}$/.test(val.trim())) {
      var parsed = Number(val.trim());
      if (parsed < CONFIG.initialSpecialIdNumber) return formatSpecialId(CONFIG.initialSpecialIdNumber);
      return val.trim();
    }
    if (typeof val === "string" && /^\d+$/.test(val.trim())) return formatSpecialId(Number(val.trim()));
    if (typeof val === "number" && isFinite(val) && val >= CONFIG.initialSpecialIdNumber) return formatSpecialId(val);
    if (typeof fallbackNum === "number" && isFinite(fallbackNum) && fallbackNum >= CONFIG.initialSpecialIdNumber) return formatSpecialId(fallbackNum);
    return formatSpecialId(CONFIG.initialSpecialIdNumber);
  }
  function displayUserId(u) {
    if (!u) return formatSpecialId(CONFIG.initialSpecialIdNumber);
    return normalizeSpecialId(u.specialId || (u.publicProfile && u.publicProfile.specialId), u.num);
  }
  function uidToAgoraNum(str) {
    var s = String(str || "rv"), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (Math.abs(h) % 2147483646) + 1;
  }
  function dmThreadId(a, b) { return [String(a), String(b)].sort().join("__"); }

  function mapLuckyErrorArabic(rawMsg) {
    var s = String(rawMsg || "").toLowerCase();
    if (s.indexOf("feature_disabled") >= 0 || s.indexOf("\u0645\u0639\u0637\u0644\u0629") >= 0) return "\u0645\u064a\u0632\u0629 \u0647\u062f\u0627\u064a\u0627 \u0627\u0644\u062d\u0638 \u0645\u062a\u0648\u0642\u0641\u0629 \u0645\u0624\u0642\u062a\u0627\u064b \u0645\u0646 \u0627\u0644\u0625\u062f\u0627\u0631\u0629.";
    if (s.indexOf("insufficient") >= 0 || s.indexOf("\u0631\u0635\u064a\u062f") >= 0) return "\u0631\u0635\u064a\u062f\u0643 \u0627\u0644\u062d\u0627\u0644\u064a \u063a\u064a\u0631 \u0643\u0627\u0641\u064d \u0644\u0625\u0631\u0633\u0627\u0644 \u0647\u0630\u0647 \u0627\u0644\u0647\u062f\u064a\u0629.";
    if (s.indexOf("daily_limit") >= 0 || s.indexOf("\u0627\u0644\u062d\u062f \u0627\u0644\u064a\u0648\u0645\u064a") >= 0) return "\u062a\u062c\u0627\u0648\u0632\u062a \u0627\u0644\u062d\u062f \u0627\u0644\u064a\u0648\u0645\u064a \u0644\u0644\u0625\u0646\u0641\u0627\u0642 (20,000 \u0639\u0645\u0644\u0629 \u0628\u062a\u0648\u0642\u064a\u062a UTC).";
    if (s.indexOf("quote") >= 0 || s.indexOf("\u062a\u063a\u064a\u0631") >= 0) return "\u062a\u063a\u064a\u0651\u0631 \u0633\u0639\u0631 \u0627\u0644\u0647\u062f\u064a\u0629 \u0623\u0648 \u0625\u0639\u062f\u0627\u062f\u0627\u062a\u0647\u0627\u060c \u064a\u0631\u062c\u0649 \u0645\u0631\u0627\u062c\u0639\u0629 \u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u062c\u062f\u064a\u062f \u0648\u062a\u0623\u0643\u064a\u062f \u0627\u0644\u0625\u0631\u0633\u0627\u0644.";
    if (s.indexOf("recipient") >= 0 || s.indexOf("\u0627\u0644\u0645\u0633\u062a\u0644\u0645") >= 0) return "\u0627\u0644\u0645\u0633\u062a\u0644\u0645 \u063a\u064a\u0631 \u0645\u062a\u0648\u0627\u062c\u062f \u062f\u0627\u062e\u0644 \u0627\u0644\u063a\u0631\u0641\u0629 \u062d\u0627\u0644\u064a\u0627\u064b \u0623\u0648 \u063a\u064a\u0631 \u0645\u0624\u0647\u0644.";
    if (s.indexOf("self") >= 0) return "\u0647\u062f\u0627\u064a\u0627 \u0627\u0644\u062d\u0638 \u0644\u0646\u0641\u0633\u0643 \u062a\u064f\u0631\u0633\u0644 \u0643\u0647\u062f\u064a\u0629 \u0639\u0627\u062f\u064a\u0629.";
    if (s.indexOf("auth") >= 0 || s.indexOf("token") >= 0 || s.indexOf("401") >= 0) return "\u0627\u0646\u062a\u0647\u062a \u062c\u0644\u0633\u062a\u0643\u060c \u064a\u0631\u062c\u0649 \u0625\u0639\u0627\u062f\u0629 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644.";
    if (s.indexOf("conflict") >= 0) return "\u062d\u062f\u062b \u062a\u0639\u0627\u0631\u0636 \u0641\u064a \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0637\u0644\u0628\u060c \u064a\u0631\u062c\u0649 \u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629.";
    if (s.indexOf("rate") >= 0 || s.indexOf("429") >= 0) return "\u0637\u0644\u0628\u0627\u062a \u0645\u062a\u0643\u0631\u0631\u0629 \u0628\u0633\u0631\u0639\u0629 \u0643\u0628\u064a\u0631\u0629\u060c \u0627\u0646\u062a\u0638\u0631 \u062b\u0648\u0627\u0646\u064d \u062b\u0645 \u062d\u0627\u0648\u0644 \u0645\u062c\u062f\u062f\u0627\u064b.";
    return rawMsg || "\u062a\u0639\u0630\u0631 \u0625\u062a\u0645\u0627\u0645 \u0627\u0644\u0639\u0645\u0644\u064a\u0629 \u0628\u0633\u0628\u0628 \u0645\u0634\u0643\u0644\u0629 \u0641\u064a \u0627\u0644\u0627\u062a\u0635\u0627\u0644\u060c \u064a\u0645\u0643\u0646\u0643 \u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 \u0627\u0644\u0633\u062c\u0644 \u0642\u0628\u0644 \u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629.";
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    if (!t) return;
    t.textContent = String(msg || "");
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2700);
  }

  function hideSplash() {
    var sp = $("splash-screen");
    if (!sp) return;
    sp.style.opacity = "0";
    setTimeout(function () {
      sp.classList.add("hidden");
      sp.style.display = "none";
    }, 180);
  }

  function updateOverlayLock() {
    var roomOpen = $("room-view") && $("room-view").classList.contains("open");
    var dmOpen = $("chat-view") && $("chat-view").classList.contains("open");
    var lock = !!(roomOpen || dmOpen);
    document.body.classList.toggle("overlay-open", lock);
    var appEl = $("app"), navEl = document.querySelector(".bottom-nav");
    if (appEl) appEl.style.display = lock ? "none" : "";
    if (navEl) navEl.style.display = lock ? "none" : "";
  }

  function normWord(w) {
    return String(w).replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[\u0623\u0625\u0622]/g, "\u0627").toLowerCase();
  }
  var BAD_SET = {};
  CONFIG.badWords.forEach(function (w) { BAD_SET[normWord(w)] = true; });
  function clean(text) {
    return String(text == null ? "" : text).replace(
      /(https?:\/\/\S+|www\.\S+)|([\u0600-\u06FFA-Za-z0-9_]+)/g,
      function (m, url, word) { return url ? m : (BAD_SET[normWord(word)] ? "***" : m); }
    );
  }

  var actionTimestamps = [];
  function allowActionRateLimit() {
    var t = now();
    actionTimestamps = actionTimestamps.filter(function (x) { return t - x < CONFIG.rateLimitWindowMs; });
    if (actionTimestamps.length >= CONFIG.rateLimitMaxActions) {
      toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628\u0627\u062a \u0643\u062b\u064a\u0631\u0629 \u062e\u0644\u0627\u0644 \u0648\u0642\u062a \u0642\u0635\u064a\u0631\u060c \u0627\u0646\u062a\u0638\u0631 \u062b\u0648\u0627\u0646\u064d \u23f3");
      return false;
    }
    actionTimestamps.push(t);
    return true;
  }

  function readImageFileAsDataUrl(file, maxSize, quality) {
    maxSize = maxSize || 180; quality = quality || 0.55;
    return new Promise(function (resolve, reject) {
      if (!file || !file.type || file.type.indexOf("image/") !== 0) { reject(new Error("\u0627\u062e\u062a\u0631 \u0645\u0644\u0641 \u0635\u0648\u0631\u0629 \u0635\u062d\u064a\u062d")); return; }
      if (file.size > 6 * 1024 * 1024) { reject(new Error("\u062d\u062c\u0645 \u0627\u0644\u0635\u0648\u0631\u0629 \u0643\u0628\u064a\u0631 \u062c\u062f\u0627\u064b (\u0627\u0644\u062d\u062f \u0627\u0644\u0623\u0642\u0635\u0649 6 \u0645\u064a\u062c\u0627\u0628\u0627\u064a\u062a)")); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var w = img.width || maxSize, h = img.height || maxSize;
          if (w > h) { if (w > maxSize) { h = Math.round((h * maxSize) / w); w = maxSize; } }
          else { if (h > maxSize) { w = Math.round((w * maxSize) / h); h = maxSize; } }
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, w); canvas.height = Math.max(1, h);
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          try { resolve(canvas.toDataURL("image/jpeg", quality)); } catch (e) { resolve(String(reader.result || "")); }
        };
        img.onerror = function () { resolve(String(reader.result || "")); };
        img.src = String(reader.result || "");
      };
      reader.onerror = function () { reject(new Error("\u062a\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629")); };
      reader.readAsDataURL(file);
    });
  }

  /* ===== نظام مستوى الثروة (0 → 100): قيمة الثروة = الكوينز المنفقة (هدايا الحظ كل 10 = 1) ===== */
  var WEALTH_STEPS = [[0, 3, 40000], [4, 6, 80000], [7, 7, 200000], [8, 9, 400000], [10, 19, 600000], [20, 29, 1000000], [30, 39, 1500000], [40, 49, 2500000], [50, 59, 4000000], [60, 69, 6000000], [70, 79, 9000000], [80, 89, 14000000], [90, 99, 20000000]];
  var WEALTH_LV = (function () {
    var v = [0];
    for (var k = 0; k < 100; k++) {
      var step = 0;
      for (var i = 0; i < WEALTH_STEPS.length; i++) if (k >= WEALTH_STEPS[i][0] && k <= WEALTH_STEPS[i][1]) step = WEALTH_STEPS[i][2];
      v.push(v[k] + step);
    }
    return v; /* v[k] = قيمة الثروة المطلوبة للوصول لمستوى k */
  })();
  function computeLevelFromXp(xp) {
    xp = Math.max(0, Number(xp || 0));
    var lo = 0, hi = 100;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (WEALTH_LV[mid] <= xp) lo = mid; else hi = mid - 1; }
    return lo;
  }
  function getCharmLevel(charm) { return Math.max(1, Math.min(CONFIG.maxLevel, Math.floor(Math.max(0, Number(charm || 0)) / 100) + 1)); }

  function getActiveGifts() {
    if (S && Array.isArray(S.customGifts)) return S.customGifts;
    return DEFAULT_GIFTS;
  }
  function getGiftMaps() {
    var byId = {}, byEmoji = {};
    getActiveGifts().forEach(function (g) { byId[g.id] = g; byEmoji[g.e] = g; });
    return { byId: byId, byEmoji: byEmoji };
  }
  function getEffectiveVip(u) {
    if (!u) return 0;
    var lv = Number(u.vip || 0);
    var exp = Number(u.vipExpiresAt || 0);
    if (lv > 0 && exp > 0 && now() > exp) return 0;
    return lv;
  }

  async function getIdTokenOrNull() {
    if (!cloud.on || !cloud.auth || !cloud.auth.currentUser || UI.isGuest) return null;
    try { return await cloud.auth.currentUser.getIdToken(false); } catch (e) { return null; }
  }

  async function callEconomyApi(endpoint, payload) {
    var token = await getIdTokenOrNull();
    if (!token || !ECONOMY_API_BASE) return { ok: false, error: "ابدأ التطبيق أولاً بحساب مسجل" };
    var response = null, lastErr = null;
    for (var attempt = 0; attempt < 2 && !response; attempt++) {
      try {
        response = await fetch(ECONOMY_API_BASE + "/" + endpoint, {
          method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
          body: JSON.stringify(payload || {})
        });
      } catch (err) { lastErr = err; if (attempt === 0) await new Promise(function (ok) { setTimeout(ok, 700); }); }
    }
    if (!response) {
      try { console.error("[economy] network/CORS error on /" + endpoint, lastErr); } catch (e) { /* */ }
      return { ok: false, network: true, error: "تعذر الاتصال بخادم المحفظة (" + endpoint + ") — تحقق من السيرفر أو CORS" };
    }
    var data = null;
    try { data = await response.json(); } catch (e) { data = null; }
    if (!data) {
      try { console.error("[economy] non-JSON reply from /" + endpoint + " HTTP " + response.status); } catch (e) { /* */ }
      if (response.status === 404) return { ok: false, error: "السيرفر على Vercel نسخته قديمة وما فيهوش /" + endpoint + " — اعمل Redeploy لآخر نسخة" };
      return { ok: false, error: "رد غير صالح من خادم المحفظة (HTTP " + response.status + " على /" + endpoint + ")" };
    }
    if (!response.ok || !data.ok) return { ok: false, code: data.code, error: (data.error ? data.error : "تعذر تنفيذ العملية") + " [Vercel /" + endpoint + " HTTP " + response.status + "]" };
    return data;
  }

  function applyRawGifts(rawGifts) {
    rawGifts = rawGifts || {};
      var remoteGifts = Object.keys(rawGifts).map(function (key) {
        var g = rawGifts[key] || {};
        return {
          id: String(g.id || key), e: String(g.e || g.emoji || "\ud83c\udf81"), n: String(g.n || g.name || "\u0647\u062f\u064a\u0629"),
          p: Math.max(0, Number(g.p != null ? g.p : g.price || 0)), vipMin: Math.max(0, Number(g.vipMin || 0)),
          image: String(g.gifUrl || g.image || ""), active: g.active !== false, category: String(g.cat || g.category || "\u0639\u0627\u0645"), order: Number(g.order || 0), luck: (g.luck && typeof g.luck === "object") ? g.luck : null,
          sound: String(g.sound || ""), full: g.full !== false,
          type: String(g.type || ((g.luck && g.luck.enabled) ? "lucky" : "normal")),
          recvPct: Math.min(100, Math.max(0, Number(g.recvPct != null ? g.recvPct : 100)))
        };
      }).filter(function (g) { return g.active; });
      if (S) { S.customGifts = remoteGifts; saveLocal(); }
      if (S) S.boxGifts = remoteGifts.slice().sort(function (a, b) { return a.order - b.order; });
  }
  function pullGiftsFromServer(cb) {
    return callEconomyApi("gifts", {}).then(function (r) { if (r && r.ok && r.gifts) applyRawGifts(r.gifts); if (cb) cb(r); }).catch(function () { if (cb) cb(null); });
  }

  async function initializeMyWallet() {
    if (UI.isGuest || !S || !S.me || !S.me.id) return;
    var result = await callEconomyApi("initWallet", {});
    if (result.ok) {
      S.me.coins = Math.max(0, Number(result.balance || 0));
      saveLocal(); renderTop();
      if (UI.page === "profile") renderProfile();
      if (UI.roomId) renderRoom();
    }
  }

  function getTotalSpendableCoins() {
    var paid = Math.max(0, Number(S && S.me && S.me.coins || 0));
    var bonus = Math.max(0, Number(S && S.me && S.me.senderBonusBalance || 0));
    return paid + bonus;
  }

  function isStandaloneApp() {
    return (global.matchMedia && global.matchMedia("(display-mode: standalone)").matches) || !!global.navigator.standalone;
  }
  var deferredInstallPrompt = null;
  var waitingServiceWorker = null;

  function updateInstallBarVisibility() {
    var bar = $("install-app-bar");
    if (!bar) return;
    if (isStandaloneApp()) bar.classList.add("hidden");
    else bar.classList.remove("hidden");
  }

  async function triggerAutoInstall() {
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        var choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === "accepted") toast("\u062a\u0645 \u0628\u062f\u0621 \u062a\u062b\u0628\u064a\u062a REAL VOICE \u0639\u0644\u0649 \u062c\u0648\u0627\u0644\u0643 \u2705");
        else toast("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062a\u062b\u0628\u064a\u062a");
      } catch (e) { toast("\u062a\u0639\u0630\u0631 \u062a\u0634\u063a\u064a\u0644 \u0646\u0627\u0641\u0630\u0629 \u0627\u0644\u062a\u062b\u0628\u064a\u062a"); }
      deferredInstallPrompt = null;
      updateInstallBarVisibility();
      return;
    }
    openSheet(
      "<h3>\ud83d\udcf2 \u062a\u062b\u0628\u064a\u062a \u062a\u0637\u0628\u064a\u0642 REAL VOICE</h3>" +
      "<div class='actlist'>" +
        "<button type='button'><b>\u0623\u0646\u062f\u0631\u0648\u064a\u062f (Chrome):</b> \u0627\u0641\u062a\u062d \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u062a\u0635\u0641\u062d (\u22ee) \u0648\u0627\u062e\u062a\u0631 <b>\u00ab\u062a\u062b\u0628\u064a\u062a \u0627\u0644\u062a\u0637\u0628\u064a\u0642\u00bb</b> \u0623\u0648 <b>\u00ab\u0625\u0636\u0627\u0641\u0629 \u0625\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629\u00bb</b>.</button>" +
        "<button type='button'><b>\u0622\u064a\u0641\u0648\u0646 (Safari):</b> \u0627\u0636\u063a\u0637 \u0632\u0631 \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629 (\u2b06\ufe0f) \u062b\u0645 <b>\u00ab\u0625\u0636\u0627\u0641\u0629 \u0625\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629\u00bb</b>.</button>" +
      "</div>" +
      "<button class='btn block' id='ins-close' type='button'>\u062d\u0633\u0646\u0627\u064b</button>"
    );
    if ($("ins-close")) $("ins-close").onclick = closeSheet;
  }

  function initPwaInstall() {
    try {
      updateInstallBarVisibility();
      window.addEventListener("beforeinstallprompt", function (e) {
        e.preventDefault();
        deferredInstallPrompt = e;
        updateInstallBarVisibility();
      });
      window.addEventListener("appinstalled", function () {
        deferredInstallPrompt = null;
        updateInstallBarVisibility();
        toast("\u062a\u0645 \u062a\u062b\u0628\u064a\u062a REAL VOICE \u0628\u0646\u062c\u0627\u062d \u2705");
      });
      if ($("install-app-btn")) $("install-app-btn").onclick = triggerAutoInstall;
      if ($("update-app-btn")) {
        $("update-app-btn").onclick = function () {
          if (waitingServiceWorker) waitingServiceWorker.postMessage({ type: "SKIP_WAITING" });
          else location.reload();
        };
      }
    } catch (e) { /* */ }
  }

  /* ========= \u0627\u0644\u0635\u0648\u062a (Agora RTC) + \u0627\u0644\u0645\u0648\u0633\u064a\u0642\u0649 \u0627\u0644\u0645\u062a\u0632\u0627\u0645\u0646\u0629 ========= */
  var voice = {
    client: null, localTrack: null, channel: null, role: null, uidNum: 0,
    joining: false, connectionState: VOICE_STATES.DISCONNECTED,
    speakingNums: {}, localSpeaking: false, localLevelTimer: null
  };
  var musicState = { roomAudio: null, currentUrl: "", currentTitle: "", playing: false };

  function setVoiceConnectionState(stateVal, customLabel) {
    voice.connectionState = stateVal;
    var dot = $("voice-status-dot"), txt = $("voice-status-text");
    if (!dot || !txt) return;
    dot.classList.remove("live", "warn", "bad");
    if (stateVal === VOICE_STATES.CONNECTED) {
      dot.classList.add("live");
      txt.textContent = customLabel || "\u0645\u062a\u0635\u0644 \u0628\u0627\u0644\u0635\u0648\u062a \u2014 \u0627\u0644\u062c\u0645\u064a\u0639 \u064a\u0633\u0645\u0639 \u0628\u0639\u0636\u0647 \ud83d\udd0a";
    } else if (stateVal === VOICE_STATES.CONNECTING) {
      dot.classList.add("warn");
      txt.textContent = customLabel || "\u062c\u0627\u0631\u064a \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u0627\u0644\u0635\u0648\u062a...";
    } else if (stateVal === VOICE_STATES.RECONNECTING) {
      dot.classList.add("warn");
      txt.textContent = customLabel || "\u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0645\u0624\u0642\u062a\u0627\u064b \u2014 \u062c\u0627\u0631\u064a \u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0627\u062a\u0635\u0627\u0644...";
    } else if (stateVal === VOICE_STATES.FAILED) {
      dot.classList.add("bad");
      txt.textContent = customLabel || "\u0641\u0634\u0644 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0627\u0644\u0635\u0648\u062a\u064a";
    } else {
      txt.textContent = customLabel || "\u063a\u064a\u0631 \u0645\u062a\u0635\u0644 \u0628\u0627\u0644\u0635\u0648\u062a";
    }
  }

  function computeMusicPositionSec(mObj) {
    if (!mObj || !mObj.url) return 0;
    var basePos = Math.max(0, Number(mObj.positionSec || 0));
    if (!mObj.playing) return basePos;
    var refTs = Number(mObj.updatedAt || now());
    var elapsedSec = Math.max(0, (now() - refTs) / 1000);
    return basePos + elapsedSec;
  }

  function syncRoomMusicPlayer(room) {
    var mm = $("music-mini");
    if (!room || !room.music || !room.music.url || !room.music.playing) {
      if (musicState.roomAudio) { try { musicState.roomAudio.pause(); } catch (e) { /* */ } }
      musicState.playing = false;
      if (mm) {
        var pm = room && room.music && room.music.url ? room.music : null;
        mm.classList.toggle("hidden", !pm);
        if (pm && $("music-mini-title")) $("music-mini-title").textContent = "⏸ " + (pm.title || "أغنية");
      }
      return;
    }
    var mObj = room.music;
    if (!musicState.roomAudio) {
      musicState.roomAudio = new Audio();
      musicState.roomAudio.addEventListener("ended", function () {
        var curR = getRoom(UI.roomId || UI.floatingRoomId);
        if (!curR) return;
        var pl = Array.isArray(curR.playlist) && curR.playlist.length ? curR.playlist : DEFAULT_TRACKS;
        var curIdx = pl.findIndex(function (t) { return t.url === curR.music.url; });
        var nextTrack = curIdx >= 0 && curIdx + 1 < pl.length ? pl[curIdx + 1] : null;
        if (canControlRoomMusic(curR)) {
          if (nextTrack) {
            setRoomMusicRemote(curR.id, { url: nextTrack.url, title: nextTrack.title, artist: nextTrack.artist || "", playing: true, positionSec: 0, updatedAt: now() });
          } else {
            setRoomMusicRemote(curR.id, { url: "", title: "", artist: "", playing: false, positionSec: 0, updatedAt: now() });
          }
        }
      });
    }
    var vol = typeof UI.musicVolume === "number" ? UI.musicVolume : 0.7;
    try { musicState.roomAudio.volume = Math.max(0, Math.min(1, vol)); } catch (e) { /* */ }

    if (musicState.currentUrl !== mObj.url) {
      musicState.roomAudio.src = mObj.url;
      musicState.currentUrl = mObj.url;
      musicState.roomAudio.onerror = function () { toast("\u062a\u0639\u0630\u0631 \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0645\u0642\u0637\u0639 \u0627\u0644\u0635\u0648\u062a\u064a \u2014 \u062a\u062d\u0642\u0642 \u0645\u0646 \u0635\u062d\u0629 \u0627\u0644\u0631\u0627\u0628\u0637"); };
    }

    var targetPos = computeMusicPositionSec(mObj);
    try {
      if (musicState.roomAudio.readyState >= 1 && Math.abs((musicState.roomAudio.currentTime || 0) - targetPos) > 2.2) {
        musicState.roomAudio.currentTime = targetPos;
      }
    } catch (e) { /* */ }

    musicState.roomAudio.muted = !!UI.roomSpeakerMuted;
    musicState.currentTitle = (mObj.title || "\u0623\u063a\u0646\u064a\u0629") + (mObj.artist ? " \u2014 " + mObj.artist : "");
    musicState.playing = true;
    if (mm) {
      mm.classList.remove("hidden");
      $("music-mini-title").textContent = "\ud83c\udfb5 " + musicState.currentTitle;
    }
    if (musicState.roomAudio.paused) musicState.roomAudio.play().catch(function () { /* */ });
  }

  function canControlRoomMusic(room) {
    if (!room) return false;
    if (room.owner === S.me.id) return true;
    return Array.isArray(room.mods) && room.mods.indexOf(S.me.id) >= 0;
  }

  function setRoomMusicRemote(roomId, musicObj) {
    if (!roomId) return;
    var r = getRoom(roomId);
    if (!canControlRoomMusic(r)) { toast("\u062a\u0634\u063a\u064a\u0644 \u0648\u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0645\u0648\u0633\u064a\u0642\u0649 \u0645\u062a\u0627\u062d \u0644\u0645\u0627\u0644\u0643 \u0627\u0644\u063a\u0631\u0641\u0629 \u0648\u0627\u0644\u0645\u0634\u0631\u0641\u064a\u0646 \u0641\u0642\u0637"); return; }
    if (r) r.music = musicObj;
    if (cloud.on && cloud.db && !UI.isGuest) cloud.db.ref("rooms/" + roomId + "/music").set(musicObj).catch(function () { /* */ });
    if (r && (UI.roomId === roomId || UI.floatingRoomId === roomId)) syncRoomMusicPlayer(r);
  }

  function showAudioUnlockBar(show) { var bar = $("audio-unlock-bar"); if (bar) bar.classList.toggle("hidden", !show); }
  function roomVol() { var v = Number(UI.roomVolume); return isFinite(v) ? Math.max(0, Math.min(400, v)) : 100; }
  function applyMicVolume() {
    var v = Number(UI.micVolume); if (!isFinite(v)) v = 100;
    if (voice.localTrack) { try { voice.localTrack.setVolume(Math.max(0, Math.min(400, v))); } catch (e) { /* */ } }
  }
  function applyRoomSpeakerMuteState() {
    var muted = !!UI.roomSpeakerMuted;
    if (voice.client && Array.isArray(voice.client.remoteUsers)) {
      voice.client.remoteUsers.forEach(function (u) {
        if (u && u.audioTrack) { try { u.audioTrack.setVolume(muted ? 0 : roomVol()); } catch (e) { /* */ } }
      });
    }
    if (musicState.roomAudio) { try { musicState.roomAudio.muted = muted; } catch (e) { /* */ } }
    var spkDock = $("room-speaker-dock"); if (spkDock) spkDock.textContent = muted ? "\ud83d\udd07" : "\ud83d\udd0a"; if (spkDock) spkDock.classList.toggle("is-muted", !!muted);
    var spkBtn = $("room-speaker-btn");
    if (spkBtn) {
      spkBtn.classList.toggle("spk-muted", muted);
      spkBtn.textContent = muted ? "\ud83d\udd07 \u0645\u0643\u062a\u0648\u0645" : "\ud83d\udd0a \u0627\u0644\u0633\u0645\u0627\u0639\u0629";
    }
  }
  /* الصوت يتسمع فقط من اللي قاعد على مقعد (وغير مكتوم). أي حد اتشال من المقعد صوته يتقطع عند الكل */
  function seatedAgoraMap(room) {
    var m = {};
    if (room && Array.isArray(room.seats)) room.seats.forEach(function (s) { if (s && s.uid && !s.muted) m[uidToAgoraNum(s.uid)] = true; });
    return m;
  }
  function isRemoteAllowedToSpeak(user) {
    var room = getRoom(UI.roomId || UI.floatingRoomId);
    if (!room || !Array.isArray(room.seats)) return true; /* لسه البيانات ماوصلتش: reconcile هيصلحها بعدين */
    return !!seatedAgoraMap(room)[user.uid];
  }
  function reconcileRemoteAudio() {
    if (!voice.client || !Array.isArray(voice.client.remoteUsers)) return;
    var room = getRoom(UI.roomId || UI.floatingRoomId);
    if (!room || !Array.isArray(room.seats)) return;
    var ok = seatedAgoraMap(room);
    voice.client.remoteUsers.forEach(function (u) {
      if (!u) return;
      if (ok[u.uid]) {
        if (u.hasAudio) {
          if (u.audioTrack) { try { u.audioTrack.setVolume(UI.roomSpeakerMuted ? 0 : roomVol()); u.audioTrack.play(); } catch (e) { /* */ } }
          else subscribeAndPlayRemoteUser(u, "audio");
        }
      } else if (u.audioTrack) {
        try { u.audioTrack.stop(); } catch (e) { /* */ }
        try { var pr = voice.client.unsubscribe(u, "audio"); if (pr && pr.catch) pr.catch(function () { /* */ }); } catch (e) { /* */ }
        if (voice.speakingNums) delete voice.speakingNums[u.uid];
      }
    });
  }
  async function subscribeAndPlayRemoteUser(user, mediaType) {
    if (!voice.client || !user || (!UI.roomId && !UI.floatingRoomId)) return;
    if (mediaType === "audio" && !isRemoteAllowedToSpeak(user)) return;
    for (var attempt = 0; attempt < 3; attempt++) {
      try {
        await voice.client.subscribe(user, mediaType);
        if (mediaType === "audio" && user.audioTrack) {
          user.audioTrack.setVolume(UI.roomSpeakerMuted ? 0 : roomVol());
          try { user.audioTrack.play(); showAudioUnlockBar(false); } catch (e) { showAudioUnlockBar(true); }
        }
        return;
      } catch (e) {
        try { console.warn("[voice] subscribe فشل (محاولة " + (attempt + 1) + ")", e); } catch (x) { /* */ }
        await new Promise(function (ok) { setTimeout(ok, 500 * (attempt + 1)); });
      }
    }
  }
  /* المتصفح/الـ WebView بيمنع تشغيل الصوت قبل أول لمسة — أول لمسة بتفك الحظر */
  (function () {
    function unlock() { try { resumeAllRemoteAudioTracks(); if (musicState && musicState.roomAudio && musicState.roomAudio.paused && musicState.playing) musicState.roomAudio.play().catch(function () { /* */ }); } catch (e) { /* */ } }
    ["touchstart", "pointerdown", "click", "keydown"].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) unlock(); });
  })();
  function resumeAllRemoteAudioTracks() {
    if (!voice.client || !Array.isArray(voice.client.remoteUsers)) return;
    voice.client.remoteUsers.forEach(function (u) {
      if (u && u.hasAudio) {
        if (u.audioTrack) {
          try { u.audioTrack.setVolume(UI.roomSpeakerMuted ? 0 : roomVol()); u.audioTrack.play(); showAudioUnlockBar(false); } catch (e) { showAudioUnlockBar(true); }
        } else { subscribeAndPlayRemoteUser(u, "audio"); }
      }
    });
  }
  function startLocalVoiceMeter() {
    stopLocalVoiceMeter();
    voice.localLevelTimer = setInterval(function () {
      var active = false;
      if (voice.localTrack && !UI.micMuted && !voice.localTrack.muted && voice.client && voice.client.connectionState === "CONNECTED") {
        try {
          var lvl = typeof voice.localTrack.getVolumeLevel === "function" ? voice.localTrack.getVolumeLevel() : 0;
          active = lvl > 0.025;
        } catch (e) { active = false; }
      }
      if (active !== voice.localSpeaking) { voice.localSpeaking = active; updateSpeakingIndicators(); }
    }, 150);
  }
  function stopLocalVoiceMeter() {
    if (voice.localLevelTimer) { clearInterval(voice.localLevelTimer); voice.localLevelTimer = null; }
    voice.localSpeaking = false;
  }
  function setupAgoraClient() {
    if (voice.client || !global.AgoraRTC) return;
    try {
      AgoraRTC.onAutoplayFailed = function () { showAudioUnlockBar(true); };
      voice.client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
      voice.client.enableAudioVolumeIndicator();
      voice.client.on("connection-state-change", function (curState) {
        if (curState === "CONNECTING") setVoiceConnectionState(VOICE_STATES.CONNECTING);
        else if (curState === "CONNECTED") {
          setVoiceConnectionState(VOICE_STATES.CONNECTED);
          syncMicHardwareState();
        }
        else if (curState === "RECONNECTING") setVoiceConnectionState(VOICE_STATES.RECONNECTING);
        else if (curState === "DISCONNECTED") setVoiceConnectionState(VOICE_STATES.DISCONNECTED);
      });
      voice.client.on("user-published", async function (user, mediaType) { await subscribeAndPlayRemoteUser(user, mediaType); updateSpeakingIndicators(); });
      voice.client.on("user-unpublished", function (user) {
        if (user && user.audioTrack) { try { user.audioTrack.stop(); } catch (e) { /* */ } }
        if (user) delete voice.speakingNums[user.uid];
        updateSpeakingIndicators();
      });
      voice.client.on("user-left", function (user) { if (user) delete voice.speakingNums[user.uid]; updateSpeakingIndicators(); });
      voice.client.on("volume-indicator", function (volumes) {
        var active = {};
        (volumes || []).forEach(function (v) { if (v.level > 1.5) active[v.uid === 0 ? voice.uidNum : v.uid] = true; });
        voice.speakingNums = active;
        updateSpeakingIndicators();
      });
    } catch (e) { setVoiceConnectionState(VOICE_STATES.FAILED, "\u062a\u0639\u0630\u0631 \u062a\u0647\u064a\u0626\u0629 \u0645\u062d\u0631\u0643 \u0627\u0644\u0635\u0648\u062a"); }
  }
  async function fetchRtcToken(channelName, uidNum, roleName) {
    var idToken = await getIdTokenOrNull();
    var headers = { "Content-Type": "application/json" };
    if (idToken) headers["Authorization"] = "Bearer " + idToken;

    if (RTC_TOKEN_ENDPOINT && !UI.isGuest && idToken) {
      try {
        var cRes = await fetch(RTC_TOKEN_ENDPOINT, {
          method: "POST",
          headers: headers,
          body: JSON.stringify({ channelName: channelName, uid: uidNum, role: roleName || "publisher" })
        });
        var cData = await cRes.json();
        if (cRes.ok && cData.token && cData.appId) return cData;
        try { console.error("[voice] /rtc-token رفض:", cRes.status, cData); } catch (x) { /* */ }
        voice.lastError = (cData && cData.error) || ("HTTP " + cRes.status);
      } catch (e) { voice.lastError = "تعذر الوصول للسيرفر"; try { console.error("[voice] /rtc-token network", e); } catch (x) { /* */ } }
    }

    var url = new URL(FALLBACK_TOKEN_URL);
    url.searchParams.set("channelName", channelName);
    url.searchParams.set("uid", String(uidNum));
    url.searchParams.set("role", roleName || "publisher");
    var res = await fetch(url.toString(), { method: "GET", headers: idToken ? { "Authorization": "Bearer " + idToken } : {} });
    var data = await res.json();
    if (!res.ok || !data.token || !data.appId) throw new Error(data.error || "\u0641\u0634\u0644 \u062c\u0644\u0628 \u062a\u0635\u0631\u064a\u062d \u0627\u0644\u0635\u0648\u062a \u0645\u0646 \u0627\u0644\u062e\u0627\u062f\u0645");
    return data;
  }

  /* ===== 💼 لوحة وكيل الشحن: بيبعت عملات من رصيد الوكالة لأي مستخدم بالـ ID ===== */
  async function openAgentPanel() {
    var old = $("agent-sheet"); if (old) old.remove();
    var o = document.createElement("div"); o.id = "agent-sheet";
    o.style.cssText = "position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.7);display:flex;align-items:flex-end;justify-content:center";
    o.innerHTML = '<div style="width:100%;max-width:480px;max-height:90vh;overflow:auto;background:#1a1a24;color:#fff;border-radius:20px 20px 0 0;padding:18px;direction:rtl;font-family:inherit">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">💼 وكيل الشحن</b><button id="ag-x" type="button" style="background:none;border:0;color:#fff;font-size:22px">✕</button></div>' +
      '<div style="margin:12px 0;padding:14px;border-radius:14px;background:linear-gradient(135deg,#3b2a6b,#6b3fa0);text-align:center"><div style="opacity:.8;font-size:13px">رصيد الوكالة</div><div id="ag-bal" style="font-size:28px;font-weight:800">...</div></div>' +
      '<input id="ag-to" inputmode="numeric" placeholder="ID المستخدم" style="width:100%;padding:12px;border-radius:12px;border:1px solid #444;background:#111;color:#fff;margin-bottom:8px;box-sizing:border-box">' +
      '<div id="ag-who" style="min-height:20px;font-size:13px;opacity:.85;margin-bottom:8px"></div>' +
      '<input id="ag-n" type="number" inputmode="numeric" placeholder="كمية العملات" style="width:100%;padding:12px;border-radius:12px;border:1px solid #444;background:#111;color:#fff;margin-bottom:10px;box-sizing:border-box">' +
      '<button id="ag-go" type="button" style="width:100%;padding:13px;border:0;border-radius:12px;background:#f5b700;color:#222;font-weight:800;font-size:16px">إرسال العملات</button>' +
      '<div style="margin-top:14px;font-weight:700">آخر العمليات</div><div id="ag-log" style="font-size:13px;opacity:.9"></div></div>';
    document.body.appendChild(o);
    var close = function () { o.remove(); };
    o.onclick = function (e) { if (e.target === o) close(); };
    $("ag-x").onclick = close;
    function fillLog(d) {
      $("ag-bal").textContent = fmtCoins(d.balance) + " 🪙";
      $("ag-log").innerHTML = (d.logs || []).filter(function (l) { return l.type === "send"; }).map(function (l) {
        return '<div style="padding:7px 0;border-bottom:1px solid #333">' + esc(l.toName || l.toSid || "") + ' (' + esc(l.toSid || "") + ') — <b>' + fmtCoins(l.amount) + '</b> 🪙 <span style="opacity:.6">' + new Date(l.t).toLocaleString("ar-EG") + '</span></div>';
      }).join("") || '<div style="opacity:.6;padding:6px 0">مفيش عمليات لسه</div>';
    }
    var me = await callEconomyApi("agent/me", {});
    if (!me.ok) { toast(me.error || "تعذر تحميل لوحة الوكيل"); close(); return; }
    fillLog(me);
    var tmr = null;
    $("ag-to").oninput = function () {
      clearTimeout(tmr); $("ag-who").textContent = "";
      var v = this.value.trim(); if (v.length < 5) return;
      tmr = setTimeout(async function () {
        var r = await callEconomyApi("agent/lookup", { to: v });
        $("ag-who").textContent = r.ok ? ("✅ " + (r.user.name || "مستخدم") + " — " + r.user.specialId) : ("❌ " + (r.error || "مش لاقيه"));
      }, 400);
    };
    $("ag-go").onclick = async function () {
      var to = $("ag-to").value.trim(), n = Math.floor(Number($("ag-n").value) || 0);
      if (!to || n < 1) { toast("اكتب ID وكمية صحيحة"); return; }
      if (!global.confirm("إرسال " + fmtCoins(n) + " عملة إلى " + ($("ag-who").textContent || to) + " ؟")) return;
      var btn = this; btn.disabled = true;
      var r = await callEconomyApi("agent/send", { to: to, amount: n });
      btn.disabled = false;
      if (!r.ok) { toast(r.error || "تعذر الإرسال"); return; }
      toast("تم الإرسال ✅"); $("ag-n").value = "";
      var m2 = await callEconomyApi("agent/me", {}); if (m2.ok) fillLog(m2);
    };
  }
  async function stopLocalMic() {
    stopLocalVoiceMeter();
    if (voice.localTrack) {
      try { if (voice.client && voice.client.connectionState === "CONNECTED") await voice.client.unpublish([voice.localTrack]); } catch (e) { /* */ }
      try { voice.localTrack.stop(); voice.localTrack.close(); } catch (e) { /* */ }
      voice.localTrack = null;
    }
  }
  function isMyMicMutedNow(room, idx) {
    return !!UI.micMuted || !!(room && room.seats && room.seats[idx] && room.seats[idx].muted);
  }
  /* كتم حقيقي: نوقف إرسال الصوت للسيرفر (unpublish) فلا أحد يسمعك */
  async function muteLocalMic() {
    voice.localSpeaking = false;
    if (!voice.localTrack) return;
    try { await voice.localTrack.setMuted(true); } catch (e) { /* */ }
    try {
      if (voice.client && voice.client.connectionState === "CONNECTED" && (voice.client.localTracks || []).indexOf(voice.localTrack) >= 0) {
        await voice.client.unpublish([voice.localTrack]);
      }
    } catch (e) { /* */ }
  }
  /* فك الكتم: نفعّل التراك ونعيد نشره فيسمعك الجميع */
  async function publishLocalMic() {
    if (!voice.client || voice.client.connectionState !== "CONNECTED") return false;
    var room = getRoom(UI.roomId || UI.floatingRoomId);
    var mySeatIdx = room ? seatIndexOf(room, S.me.id) : -1;
    if (mySeatIdx < 0) { await stopLocalMic(); return false; }
    if (isMyMicMutedNow(room, mySeatIdx)) { await muteLocalMic(); return false; }
    try {
      if (!voice.localTrack) voice.localTrack = await AgoraRTC.createMicrophoneAudioTrack({ AEC: true, ANS: true, AGC: true });
      try { await voice.localTrack.setEnabled(true); } catch (e) { /* */ }
      try { await voice.localTrack.setMuted(false); } catch (e) { /* */ }
      applyMicVolume();
      if ((voice.client.localTracks || []).indexOf(voice.localTrack) < 0) await voice.client.publish([voice.localTrack]);
      startLocalVoiceMeter();
      resumeAllRemoteAudioTracks();
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0645\u064a\u0643\u0631\u0648\u0641\u0648\u0646 \u2014 \u062a\u0623\u0643\u062f \u0645\u0646 \u0625\u0639\u0637\u0627\u0621 \u0635\u0644\u0627\u062d\u064a\u0629 \u0627\u0644\u0645\u064a\u0643\u0631\u0648\u0641\u0648\u0646"); return false; }
  }
  /* يُنفَّذ بالتسلسل (قفل) كي لا تتداخل ضغطات الكتم/فك الكتم السريعة */
  var micSyncBusy = false, micSyncAgain = false;
  async function syncMicHardwareState() {
    if (micSyncBusy) { micSyncAgain = true; return; }
    micSyncBusy = true;
    try {
      do {
        micSyncAgain = false;
        var room = getRoom(UI.roomId || UI.floatingRoomId);
        if (!room) break;
        var mySeatIdx = seatIndexOf(room, S.me.id);
        if (mySeatIdx < 0) { await stopLocalMic(); }
        else if (isMyMicMutedNow(room, mySeatIdx)) { await muteLocalMic(); }
        else { await publishLocalMic(); }
        updateSpeakingIndicators();
      } while (micSyncAgain);
    } finally { micSyncBusy = false; }
  }
  async function waitForAgora(ms) {
    var t0 = Date.now();
    while (!global.AgoraRTC && Date.now() - t0 < ms) await new Promise(function (ok) { setTimeout(ok, 200); });
    return !!global.AgoraRTC;
  }
  async function joinVoiceChannel(channelName, desiredRole, attemptNo) {
    attemptNo = attemptNo || 0;
    if (voice.joining) return false;
    if (voice.channel === channelName && voice.client && voice.client.connectionState === "CONNECTED") return true;
    if (!(await waitForAgora(4000))) { setVoiceConnectionState(VOICE_STATES.FAILED, "مكتبة الصوت (Agora) لم تتحمل — تأكد من الإنترنت"); return false; }
    setupAgoraClient();
    if (!voice.client) { setVoiceConnectionState(VOICE_STATES.FAILED, "تعذر تهيئة الصوت"); return false; }
    voice.joining = true; voice.lastError = "";
    setVoiceConnectionState(VOICE_STATES.CONNECTING, "جاري الاتصال بالصوت...");
    var failed = false;
    try {
      try { AgoraRTC.setLogLevel(2); } catch (e) { /* */ }
      var targetUid = uidToAgoraNum(S.me.id);
      voice.uidNum = targetUid;
      if (voice.client.connectionState !== "DISCONNECTED") await leaveVoiceChannel(true);
      if (!UI.roomId && !UI.floatingRoomId) { voice.joining = false; return false; }
      var tokenData = await fetchRtcToken(channelName, targetUid, "publisher");
      await voice.client.join(AGORA_APP_ID, channelName, tokenData.token, tokenData.uid || targetUid);
      voice.channel = channelName;
      voice.role = desiredRole || "publisher";
      if (Array.isArray(voice.client.remoteUsers)) {
        for (var i = 0; i < voice.client.remoteUsers.length; i++) {
          var ru = voice.client.remoteUsers[i];
          if (ru && ru.hasAudio) await subscribeAndPlayRemoteUser(ru, "audio");
        }
      }
      var room = getRoom(channelName);
      if (room && seatIndexOf(room, S.me.id) >= 0) await publishLocalMic();
      applyRoomSpeakerMuteState();
      setVoiceConnectionState(VOICE_STATES.CONNECTED, "متصل بالصوت — الجميع يسمع بعضه 🔊");
      return true;
    } catch (e) {
      failed = true;
      try { console.error("[voice] join فشل:", e); } catch (x) { /* */ }
      var why = voice.lastError || (e && (e.code || e.message)) || "";
      setVoiceConnectionState(VOICE_STATES.FAILED, "فشل الاتصال الصوتي" + (why ? " (" + why + ")" : "") + " — بنعيد المحاولة");
      return false;
    } finally {
      voice.joining = false;
      /* إعادة محاولة تلقائية (3 مرات) طالما لسه في الغرفة */
      if (failed && attemptNo < 3 && (UI.roomId === channelName || UI.floatingRoomId === channelName)) {
        setTimeout(function () { if (UI.roomId === channelName || UI.floatingRoomId === channelName) joinVoiceChannel(channelName, desiredRole, attemptNo + 1); }, 1500 * (attemptNo + 1));
      }
    }
  }
  async function leaveVoiceChannel(keepMusic) {
    showAudioUnlockBar(false);
    stopLocalVoiceMeter();
    if (!keepMusic) {
      if (musicState.roomAudio) {
        try { musicState.roomAudio.pause(); musicState.roomAudio.src = ""; } catch (e) { /* */ }
        musicState.roomAudio = null;
      }
      musicState.currentUrl = "";
      musicState.playing = false;
      var mm = $("music-mini");
      if (mm) mm.classList.add("hidden");
    }
    await stopLocalMic();
    if (voice.client) {
      try {
        (voice.client.remoteUsers || []).forEach(function (u) {
          if (u && u.audioTrack) { try { u.audioTrack.stop(); } catch (e) { /* */ } }
        });
      } catch (e) { /* */ }
      try { if (voice.client.connectionState !== "DISCONNECTED") await voice.client.leave(); } catch (e) { /* */ }
    }
    voice.channel = null;
    voice.role = null;
    voice.speakingNums = {};
    var spkEl = $("room-active-speaker");
    if (spkEl) spkEl.textContent = "";
    setVoiceConnectionState(VOICE_STATES.DISCONNECTED, "\u063a\u064a\u0631 \u0645\u062a\u0635\u0644 \u0628\u0627\u0644\u0635\u0648\u062a");
  }
  function updateSpeakingIndicators() {
    var room = getRoom(UI.roomId);
    if (!room) return;
    var activeNames = [];
    var seatEls = document.querySelectorAll("#room-seats .seat");
    room.seats.forEach(function (s, idx) {
      var el = seatEls[idx];
      if (!el) return;
      if (!s.uid) { el.classList.remove("speak"); return; }
      var u = resolveLiveUser(s.uid);
      var muted = s.muted || s.selfMuted || (s.uid === S.me.id && UI.micMuted);
      var isSelfSpeaking = (s.uid === S.me.id && !muted && voice.localSpeaking);
      var isRemoteSpeaking = (!muted && !!voice.speakingNums[uidToAgoraNum(s.uid)]);
      var isSpk = !muted && (isSelfSpeaking || isRemoteSpeaking);
      el.classList.toggle("speak", isSpk);
      if (isSpk) activeNames.push(u.name || "\u0645\u0633\u062a\u062e\u062f\u0645");
    });
    var spkEl = $("room-active-speaker");
    if (spkEl) spkEl.textContent = activeNames.length ? ("\ud83c\udfa4 \u064a\u062a\u062d\u062f\u062b \u0627\u0644\u0622\u0646: " + activeNames.slice(0, 2).join("\u060c ")) : "";
  }

  /* ========= \u0627\u0644\u062d\u0627\u0644\u0629 \u0648\u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629 ========= */
  var cloud = { on: false, db: null, auth: null, usersMap: {}, roomMsgs: {}, synced: false, connected: true, lastInitError: "" };
  var S = null;
  var UI = {
    page: "home", filter: "all", rfilter: "public", ftab: "friends", pftab: "overview",
    query: "", findQ: "", pfSocialQ: "", roomId: null, roomSessionStart: 0, floatingRoomId: null, dmId: null,
    micMuted: false, roomSpeakerMuted: false, musicVolume: 0.7, micVolume: 100, roomVolume: 100, giftSel: "heart", giftTarget: "",
    authReady: false, authSigningIn: false, isGuest: false, googleUser: null,
    onboardPhoto: "", onboardGender: "\u0630\u0643\u0631", loadingRooms: false,
    pfSocialLimit: CONFIG.socialPageSize,
    dmLimits: {},
    activeDmListenerLimits: {},
    inFlightActions: {},
    pendingSeatActionAt: 0
  };
  global.S = null;
  global.UI = UI;

  var listenersMap = {};
  var seenGiftEventIds = {};
  var giftRankEvents = {};
  var giftRankListeners = {};
  var dmRecorder = null, dmChunks = [], isRecordingDm = false;
  var renderRafId = null;

  function isActionLocked(key) { return !!UI.inFlightActions[key]; }
  function setActionLock(key, locked) {
    if (locked) UI.inFlightActions[key] = true;
    else delete UI.inFlightActions[key];
  }

  function scheduleRenderAll() {
    if (renderRafId) return;
    renderRafId = requestAnimationFrame(function () {
      renderRafId = null;
      renderTop();
      renderCurrentPage();
    });
  }

  function setAuthError(msg) {
    var box = $("auth-error-box");
    if (!box) return;
    if (msg) { box.textContent = msg; box.classList.remove("hidden"); }
    else { box.textContent = ""; box.classList.add("hidden"); }
  }
  function setOnboardError(msg) {
    var box = $("onboard-error-box");
    if (!box) return;
    if (msg) { box.textContent = msg; box.classList.remove("hidden"); }
    else { box.textContent = ""; box.classList.add("hidden"); }
  }
  function onDb(key, ref, ev, fn, errFn) {
    if (errFn) ref.on(ev, fn, errFn); else ref.on(ev, fn);
    (listenersMap[key] = listenersMap[key] || []).push({ ref: ref, ev: ev, fn: fn });
  }
  function offDb(key) {
    (listenersMap[key] || []).forEach(function (x) { try { x.ref.off(x.ev, x.fn); } catch (e) { /* */ } });
    listenersMap[key] = [];
  }
  function cleanupAllListeners() {
    Object.keys(listenersMap).forEach(function (k) { offDb(k); });
    UI.activeDmListenerLimits = {};
    cloud.synced = false;
    cloud.usersMap = {};
    cloud.roomMsgs = {};
    giftRankListeners = {}; giftRankEvents = {};
  }

  function makeSeats(n) {
    var arr = [];
    for (var i = 0; i < n; i++) arr.push({ uid: null, locked: false, muted: false, vip: i === 0 });
    return arr;
  }

  function baseEmptyState(userId, isGuestVal) {
    var id = userId || "guest_session";
    return {
      isGuest: !!isGuestVal,
      me: {
        id: id, num: uidToAgoraNum(id), specialId: "", name: "", gender: "\u0630\u0643\u0631", age: "", email: "",
        photo: "", coverPhoto: "", bio: "\u0645\u0631\u062d\u0628\u0627\u064b \u0628\u0643 \u0641\u064a REAL VOICE",
        xp: 0, level: 1, charm: 0, charmLevel: 1,
        coins: 0, senderBonusBalance: 0, recipientRewardBalance: 0,
        vip: 0, vipExpiresAt: 0,
        verified: false, isAdmin: false, followersCount: 0, followingCount: 0, friendsCount: 0,
        gifts: 0, receivedGifts: {}, receivedGiftLog: {}, joined: now()
      },
      users: [], rooms: [], customGifts: DEFAULT_GIFTS.slice(),
      luckyCatalog: DEFAULT_LUCKY_CATALOG.slice(),
      luckyOdds: DEFAULT_LUCKY_ODDS.slice(),
      appSettings: { luckyGiftsEnabled: false, allowCreateRoom: true, giftsEnabled: true },
      reports: [],
      friends: [], requests: [], sentReq: [], blocked: [], blockedBy: [], follows: [], followersList: [],
      relMeta: { friends: {}, followers: {}, following: {}, received: {}, sent: {}, blocked: {} },
      dms: {}, unread: {}, notifs: [], banners: [],
      settings: { notif: true, sound: true, lightTheme: false, hideFromSearch: false, privateAccount: false, stopMusicOnLeave: true }
    };
  }

  function resetInMemoryStateForSession(userId, isGuestVal) {
    S = baseEmptyState(userId, isGuestVal);
    global.S = S;
    UI.dmId = null; UI.roomId = null; UI.floatingRoomId = null; UI.dmLimits = {}; UI.activeDmListenerLimits = {};
    UI.pfSocialQ = ""; UI.pfSocialLimit = CONFIG.socialPageSize; UI.pendingSeatActionAt = 0;
    if ($("chat-view")) $("chat-view").classList.remove("open");
    if ($("room-view")) $("room-view").classList.remove("open");
    updateOverlayLock();
    renderFloatingOrb();
    applyThemeMode();
  }

  function applyThemeMode() { document.body.classList.remove("light-theme"); if (S && S.settings) S.settings.lightTheme = false; }

  function getUserStorageKey(userId, isGuestVal) {
    if (isGuestVal) return CONFIG.guestStorageKey + "_" + String(userId || "anon");
    return CONFIG.storageKeyPrefix + String(userId || "anon");
  }

  function loadUserLocalCache(userId, isGuestVal) {
    resetInMemoryStateForSession(userId, isGuestVal);
    try {
      var raw = localStorage.getItem(getUserStorageKey(userId, isGuestVal));
      if (!raw) return;
      var p = JSON.parse(raw);
      if (p && p.me && p.me.id === userId) {
        S = Object.assign({}, baseEmptyState(userId, isGuestVal), p, {
          me: Object.assign({}, baseEmptyState(userId, isGuestVal).me, p.me, { id: userId, num: uidToAgoraNum(userId) }),
          settings: Object.assign({}, baseEmptyState(userId, isGuestVal).settings, p.settings || {})
        });
        global.S = S;
        applyThemeMode();
      }
    } catch (e) { /* */ }
  }

  function saveLocal() {
    if (!S || !S.me || !S.me.id) return;
    try {
      localStorage.setItem(getUserStorageKey(S.me.id, UI.isGuest), JSON.stringify(S, function (k, v) {
        return (k === "users" || k === "rooms" || k === "boxGifts" || k === "dms") ? undefined : v;
      }));
    } catch (e) { /* */ }
  }

  function isValidOtherUid(otherId) { return !!(otherId && typeof otherId === "string" && S && S.me && otherId !== S.me.id); }
  function isFriendWith(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.friends) && S.friends.indexOf(otherId) >= 0; }
  function isFollowingUser(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.follows) && S.follows.indexOf(otherId) >= 0; }
  function isFollowedByUser(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.followersList) && S.followersList.indexOf(otherId) >= 0; }
  function hasBlockedUser(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.blocked) && S.blocked.indexOf(otherId) >= 0; }
  function isBlockedByUser(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.blockedBy) && S.blockedBy.indexOf(otherId) >= 0; }
  function isBlockedEitherWay(otherId) { return hasBlockedUser(otherId) || isBlockedByUser(otherId); }
  function hasSentFriendReq(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.sentReq) && S.sentReq.indexOf(otherId) >= 0; }
  function hasReceivedFriendReq(otherId) { return isValidOtherUid(otherId) && Array.isArray(S.requests) && S.requests.indexOf(otherId) >= 0; }

  function getRelationshipStatus(otherId) {
    if (!otherId || otherId === S.me.id) return { state: "self", following: false, followedBy: false, label: "\u0623\u0646\u062a" };
    if (hasBlockedUser(otherId)) return { state: "blocked_by_me", following: false, followedBy: false, label: "\u0645\u062d\u0638\u0648\u0631" };
    if (isBlockedByUser(otherId)) return { state: "blocked_by_them", following: false, followedBy: false, label: "\u063a\u064a\u0631 \u0645\u062a\u0627\u062d" };
    var following = isFollowingUser(otherId), followedBy = isFollowedByUser(otherId), state = "none", label = "\u0644\u0627 \u062a\u0648\u062c\u062f \u0639\u0644\u0627\u0642\u0629";
    if (isFriendWith(otherId)) { state = "friends"; label = "\u0635\u062f\u064a\u0642"; }
    else if (hasSentFriendReq(otherId)) { state = "request_sent"; label = "\u0637\u0644\u0628 \u0635\u062f\u0627\u0642\u0629 \u0645\u0631\u0633\u0644"; }
    else if (hasReceivedFriendReq(otherId)) { state = "request_received"; label = "\u0637\u0644\u0628 \u0635\u062f\u0627\u0642\u0629 \u0648\u0627\u0631\u062f"; }
    else if (following && followedBy) label = "\u0645\u062a\u0627\u0628\u0639\u0629 \u0645\u062a\u0628\u0627\u062f\u0644\u0629";
    else if (following) label = "\u0623\u0646\u062a \u062a\u062a\u0627\u0628\u0639\u0647";
    else if (followedBy) label = "\u064a\u062a\u0627\u0628\u0639\u0643";
    return { state: state, following: following, followedBy: followedBy, label: label };
  }

  function getMyFollowersCount() { return Array.isArray(S.followersList) ? S.followersList.filter(function (id) { return !isBlockedEitherWay(id); }).length : 0; }
  function getMyFollowingCount() { return Array.isArray(S.follows) ? S.follows.filter(function (id) { return !isBlockedEitherWay(id); }).length : 0; }
  function getMyFriendsCount() { return Array.isArray(S.friends) ? S.friends.filter(function (id) { return !isBlockedEitherWay(id); }).length : 0; }

  function updateProfileRelationshipCounts() {
    var fCount = getMyFollowersCount(), ingCount = getMyFollowingCount(), frCount = getMyFriendsCount(), blkCount = Array.isArray(S.blocked) ? S.blocked.length : 0;
    S.me.followersCount = fCount; S.me.followingCount = ingCount; S.me.friendsCount = frCount;
    if ($("pf-followers-count")) $("pf-followers-count").textContent = String(fCount);
    if ($("pf-following-count")) $("pf-following-count").textContent = String(ingCount);
    if ($("pf-friends-count")) $("pf-friends-count").textContent = String(frCount);
    if ($("pf-blocked-count")) $("pf-blocked-count").textContent = String(blkCount);
    if ($("req-count")) $("req-count").textContent = S.requests.length ? "(" + S.requests.length + ")" : "";
    if ($("sent-count")) $("sent-count").textContent = S.sentReq.length ? "(" + S.sentReq.length + ")" : "";
  }

  function pushNotification(item) {
    if (!S || !S.settings || S.settings.notif === false) return;
    if (item && item.actorId && isBlockedEitherWay(item.actorId)) return;
    var entry = { id: uid(), type: item.type || "info", text: item.text || "\u0625\u0634\u0639\u0627\u0631 \u062c\u062f\u064a\u062f", t: now(), read: false };
    S.notifs.unshift(entry);
    if (S.notifs.length > 50) S.notifs = S.notifs.slice(0, 50);
    if (S.settings.sound !== false) toast("\ud83d\udd14 " + entry.text);
    if (cloud.on && cloud.db && !UI.isGuest && S.me && S.me.id) {
      cloud.db.ref("notifications/" + S.me.id).push(entry).catch(function () { /* */ });
    }
  }

  function save() {
    saveLocal();
    if (!S || !S.me || !S.me.id || UI.isGuest) return;
    var xpVal = Math.max(Number(S.me.xp || 0), Number(((cloud.usersMap || {})[S.me.id] || {}).xp || 0)), charmVal = Number(S.me.charm || 0);
    S.me.xp = xpVal;
    var lv = computeLevelFromXp(xpVal), cLv = getCharmLevel(charmVal);
    var followersTotal = getMyFollowersCount(), followingTotal = getMyFollowingCount(), friendsTotal = getMyFriendsCount();
    var activeVip = getEffectiveVip(S.me);

    S.me.level = lv; S.me.charmLevel = cLv;
    S.me.followersCount = followersTotal; S.me.followingCount = followingTotal; S.me.friendsCount = friendsTotal;
    if (!S.me.receivedGifts || typeof S.me.receivedGifts !== "object") S.me.receivedGifts = {};

    var publicProfilePayload = {
      id: S.me.id, num: S.me.num, specialId: S.me.specialId || formatSpecialId(CONFIG.initialSpecialIdNumber),
      name: S.me.name || "\u0645\u0633\u062a\u062e\u062f\u0645", username: S.me.name || "\u0645\u0633\u062a\u062e\u062f\u0645",
      gender: S.me.gender || "\u0630\u0643\u0631", age: S.me.age || "",
      photo: S.me.photo || "", coverPhoto: S.me.coverPhoto || "", bio: S.me.bio || "", country: S.me.country || "WW",
      xp: xpVal, level: lv, charm: charmVal, charmLevel: cLv,
      vip: activeVip, vipExpiresAt: Number(S.me.vipExpiresAt || 0), verified: !!S.me.verified,
      followersCount: followersTotal, followingCount: followingTotal, friendsCount: friendsTotal,
      receivedGifts: S.me.receivedGifts, receivedGiftLog: S.me.receivedGiftLog || {}, gifts: Number(S.me.gifts || 0),
      activeProfileFrame: (cloud.usersMap[S.me.id] || {}).activeProfileFrame || S.me.activeProfileFrame || null,
      activeEntrance: (cloud.usersMap[S.me.id] || {}).activeEntrance || S.me.activeEntrance || null,
      hideFromSearch: !!(S.settings && S.settings.hideFromSearch),
      online: true, updatedAt: serverTs()
    };

    cloud.usersMap[S.me.id] = Object.assign({}, cloud.usersMap[S.me.id] || {}, publicProfilePayload);

    if (cloud.on && cloud.db) {
      var updates = {};
      updates["publicProfiles/" + S.me.id] = publicProfilePayload;
      updates["users/" + S.me.id + "/name"] = publicProfilePayload.name;
      updates["users/" + S.me.id + "/photo"] = publicProfilePayload.photo;
      updates["users/" + S.me.id + "/bio"] = publicProfilePayload.bio;
      updates["users/" + S.me.id + "/gender"] = publicProfilePayload.gender;
      updates["users/" + S.me.id + "/age"] = publicProfilePayload.age;
      if (S.me.specialId) updates["users/" + S.me.id + "/specialId"] = S.me.specialId;
      updates["users/" + S.me.id + "/online"] = true;
      updates["users/" + S.me.id + "/updatedAt"] = serverTs();
      cloud.db.ref().update(updates).catch(function () { /* */ });
    }
  }

  function resolveLiveUser(id) {
    if (!id) return { id: "", num: 0, specialId: formatSpecialId(CONFIG.initialSpecialIdNumber), name: "\u0645\u0633\u062a\u062e\u062f\u0645", gender: "", age: "", photo: "", coverPhoto: "", bio: "", online: false, level: 1, vip: 0, verified: false, followersCount: 0, followingCount: 0, friendsCount: 0, receivedGifts: {}, exists: false };
    if (id === S.me.id) {
      return Object.assign({}, cloud.usersMap[id] || {}, S.me, {
        level: computeLevelFromXp(S.me.xp || 0), vip: getEffectiveVip(S.me),
        followersCount: getMyFollowersCount(), followingCount: getMyFollowingCount(), friendsCount: getMyFriendsCount(),
        me: true, exists: true
      });
    }
    var fromCloud = cloud.usersMap[id], fromLocal = null;
    for (var i = 0; i < (S.users || []).length; i++) {
      if (S.users[i].id === id) { fromLocal = S.users[i]; break; }
    }
    var exists = !!(fromCloud || fromLocal);
    var base = Object.assign({
      id: id, num: uidToAgoraNum(id), specialId: "", name: exists ? "\u0645\u0633\u062a\u062e\u062f\u0645" : "\u062d\u0633\u0627\u0628 \u063a\u064a\u0631 \u0645\u062a\u0627\u062d",
      gender: "", age: "", photo: "", coverPhoto: "", bio: "", online: false, level: 1, vip: 0, verified: false,
      followersCount: 0, followingCount: 0, friendsCount: 0, receivedGifts: {}
    }, fromLocal || {}, fromCloud || {});
    base.vip = getEffectiveVip(base);
    base.exists = exists;
    if (!base.name) base.name = exists ? "\u0645\u0633\u062a\u062e\u062f\u0645" : "\u062d\u0633\u0627\u0628 \u063a\u064a\u0631 \u0645\u062a\u0627\u062d";
    return base;
  }

  function ensureCloudReadyForWrite() {
    if (UI.isGuest) { toast("\u0647\u0630\u0647 \u0627\u0644\u0645\u064a\u0632\u0629 \u062a\u062a\u0637\u0644\u0628 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u062d\u0633\u0627\u0628 \u0627\u0644\u062a\u0637\u0628\u064a\u0642"); return false; }
    if (!cloud.on || !cloud.db) { toast("\u0642\u0627\u0639\u062f\u0629 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u063a\u064a\u0631 \u0645\u062a\u0635\u0644\u0629 \u062d\u0627\u0644\u064a\u0627\u064b"); return false; }
    if (!cloud.connected) { toast("\u0644\u0627 \u064a\u0648\u062c\u062f \u0627\u062a\u0635\u0627\u0644 \u0628\u0627\u0644\u0625\u0646\u062a\u0631\u0646\u062a \u2014 \u062a\u062d\u0642\u0642 \u0645\u0646 \u0627\u0644\u0634\u0628\u0643\u0629"); return false; }
    return true;
  }

  function getOrCreateGuestId() {
    try {
      var existing = localStorage.getItem(CONFIG.guestSessionIdKey);
      if (existing && /^guest_[A-Za-z0-9_]+$/.test(existing)) return existing;
      var created = "guest_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
      localStorage.setItem(CONFIG.guestSessionIdKey, created);
      return created;
    } catch (e) {
      return "guest_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    }
  }

  function isGuestSession() {
    try { return !UI.googleUser && localStorage.getItem(CONFIG.guestModeKey) === "1"; } catch (e) { return false; }
  }
  function setGuestSession(enabled) {
    UI.isGuest = !!enabled;
    try {
      if (enabled) localStorage.setItem(CONFIG.guestModeKey, "1");
      else localStorage.removeItem(CONFIG.guestModeKey);
    } catch (e) { /* */ }
  }
  function isOnboardDoneForUser(userId, isGuestVal) {
    if (!userId) return false;
    try {
      var flag = localStorage.getItem(CONFIG.onboardDoneKeyPrefix + (isGuestVal ? "guest_" : "") + userId) === "1";
      return flag || !!(S && S.me && S.me.id === userId && S.me.name && String(S.me.name).trim());
    } catch (e) { return false; }
  }
  function setOnboardDoneForUser(userId, isGuestVal, v) {
    if (!userId) return;
    try {
      var k = CONFIG.onboardDoneKeyPrefix + (isGuestVal ? "guest_" : "") + userId;
      if (v) localStorage.setItem(k, "1");
      else localStorage.removeItem(k);
    } catch (e) { /* */ }
  }

  function showAuthGate(show, step) {
    var g = $("auth-gate");
    if (!g) return;
    g.classList.toggle("hidden", !show);
    if (!show) return;
    var loginBox = $("auth-step-login");
    var obBox = $("auth-step-onboard");
    var hasActiveSession = !!UI.googleUser || isGuestSession();
    var targetStep = step || (hasActiveSession ? "onboard" : "login");
    if (loginBox) loginBox.classList.toggle("hidden", targetStep !== "login");
    if (obBox) obBox.classList.toggle("hidden", targetStep !== "onboard");
    if (targetStep === "onboard") {
      setOnboardError("");
      if ($("ob-name")) $("ob-name").value = (S && S.me && S.me.name) || "";
      if ($("ob-age")) $("ob-age").value = (S && S.me && S.me.age) || "";
      UI.onboardPhoto = (S && S.me && S.me.photo) || "";
      UI.onboardGender = (S && S.me && S.me.gender) || "\u0630\u0643\u0631";
      renderOnboardPreview();
      document.querySelectorAll(".gender-pill").forEach(function (p) {
        p.classList.toggle("active", p.getAttribute("data-gender") === UI.onboardGender);
      });
    }
  }

  function renderOnboardPreview() {
    var prev = $("ob-av-preview");
    if (!prev) return;
    var nm = ($("ob-name") && $("ob-name").value.trim()) || (S && S.me && S.me.name) || "RV";
    if (UI.onboardPhoto) prev.innerHTML = '<img src="' + esc(UI.onboardPhoto) + '" alt="" />';
    else prev.textContent = initials(nm);
  }

  function initCloud() {
    cloud.lastInitError = "";
    if (!global.firebase || !FIREBASE_CONFIG.apiKey) {
      cloud.on = false;
      cloud.lastInitError = "\u0645\u0643\u062a\u0628\u0629 Firebase \u063a\u064a\u0631 \u0645\u062a\u0648\u0641\u0631\u0629";
      return false;
    }
    try {
      var app = firebase.apps.length ? firebase.app() : firebase.initializeApp(FIREBASE_CONFIG);
      cloud.db = firebase.database(app);
      cloud.auth = firebase.auth(app);
      cloud.on = true;
      cloud.db.ref(".info/connected").on("value", function (snap) {
        cloud.connected = !!snap.val();
      });
      return true;
    } catch (e) {
      cloud.on = false;
      cloud.lastInitError = e && e.message ? e.message : "\u062e\u0637\u0623 \u0641\u064a \u062a\u0647\u064a\u0626\u0629 Firebase";
      return false;
    }
  }

  async function ensureSequentialSpecialId(userId) {
    if (!userId) return formatSpecialId(CONFIG.initialSpecialIdNumber);
    if (S.me.specialId && /^\d{7}$/.test(S.me.specialId) && Number(S.me.specialId) >= CONFIG.initialSpecialIdNumber) {
      return S.me.specialId;
    }
    if (!cloud.on || !cloud.db || UI.isGuest) {
      if (!S.me.specialId || Number(S.me.specialId) < CONFIG.initialSpecialIdNumber) {
        S.me.specialId = formatSpecialId(CONFIG.initialSpecialIdNumber);
      }
      return S.me.specialId;
    }

    try {
      var existingSnap = await cloud.db.ref("users/" + userId + "/specialId").once("value");
      var existingVal = existingSnap.val();
      if (typeof existingVal === "string" && /^\d{7}$/.test(existingVal.trim()) && Number(existingVal.trim()) >= CONFIG.initialSpecialIdNumber) {
        S.me.specialId = existingVal.trim();
        await cloud.db.ref("publicProfiles/" + userId + "/specialId").set(S.me.specialId);
        return S.me.specialId;
      }

      var profilesSnap = await cloud.db.ref("publicProfiles").once("value");
      var allProfiles = profilesSnap.val() || {};
      var maxExistingNum = CONFIG.initialSpecialIdNumber - 1;
      var usedIdsSet = {};
      Object.keys(allProfiles).forEach(function (k) {
        var sid = String((allProfiles[k] && allProfiles[k].specialId) || "").trim();
        if (/^\d{7}$/.test(sid)) {
          usedIdsSet[sid] = true;
          var numVal = Number(sid);
          if (numVal > maxExistingNum) maxExistingNum = numVal;
        }
      });

      var limitReached = false;
      var assigned = null;
      await cloud.db.ref("system/userIdCounter/lastAssignedId").transaction(function (curr) {
        var baseNum = typeof curr === "number" && isFinite(curr) ? Math.floor(curr) : (CONFIG.initialSpecialIdNumber - 1);
        if (maxExistingNum > baseNum) baseNum = maxExistingNum;
        if (baseNum >= CONFIG.maxSpecialIdNumber) { limitReached = true; return baseNum; }
        var candidateNum = Math.max(CONFIG.initialSpecialIdNumber, baseNum + 1);
        var candidateStr = formatSpecialId(candidateNum);
        while (usedIdsSet[candidateStr] && candidateNum < CONFIG.maxSpecialIdNumber) {
          candidateNum++;
          candidateStr = formatSpecialId(candidateNum);
        }
        if (candidateNum > CONFIG.maxSpecialIdNumber || usedIdsSet[candidateStr]) {
          limitReached = true;
          return baseNum;
        }
        assigned = candidateStr;
        return candidateNum;
      });

      if (!limitReached && assigned) {
        S.me.specialId = assigned;
        await cloud.db.ref("users/" + userId + "/specialId").set(assigned);
        await cloud.db.ref("publicProfiles/" + userId + "/specialId").set(assigned);
      }
      return S.me.specialId || formatSpecialId(CONFIG.initialSpecialIdNumber);
    } catch (e) {
      if (!S.me.specialId || Number(S.me.specialId) < CONFIG.initialSpecialIdNumber) {
        S.me.specialId = formatSpecialId(CONFIG.initialSpecialIdNumber);
      }
      return S.me.specialId;
    }
  }

  /* \u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u0629 \u062a\u0644\u0642\u0627\u0626\u064a\u0629 \u0644\u0643\u0644 \u0645\u0633\u062a\u062e\u062f\u0645 \u062c\u062f\u064a\u062f \u0648\u062a\u0638\u0647\u0631 \u0644\u062c\u0645\u064a\u0639 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645\u064a\u0646 */
  async function ensureAutoPersonalRoom(userId, userName) {
    if (!userId || UI.isGuest || !cloud.on || !cloud.db) return null;
    try {
      var idxSnap = await cloud.db.ref("userRoomIndex/" + userId).once("value");
      var existingRoomId = idxSnap.val();
      if (existingRoomId) {
        var rmSnap = await cloud.db.ref("rooms/" + existingRoomId).once("value");
        if (rmSnap.exists()) return existingRoomId;
      }

      var myRoomsSnap = await cloud.db.ref("rooms").orderByChild("owner").equalTo(userId).limitToFirst(1).once("value");
      var myRoomsVal = myRoomsSnap.val();
      if (myRoomsVal) {
        var foundId = Object.keys(myRoomsVal)[0];
        if (foundId) {
          await cloud.db.ref("userRoomIndex/" + userId).set(foundId).catch(function () { /* */ });
          return foundId;
        }
      }

      var roomId = "room_" + userId;
      var reservation = await cloud.db.ref("userRoomIndex/" + userId).transaction(function (curr) {
        return curr == null ? roomId : undefined;
      });
      if (!reservation.committed) return reservation.snapshot.val();

      var cleanName = clean(userName || S.me.name || "\u0639\u0636\u0648 \u062c\u062f\u064a\u062f").trim();
      var roomPayload = {
        name: "\u063a\u0631\u0641\u0629 " + cleanName,
        desc: "\u0623\u0647\u0644\u0627\u064b \u0628\u0643\u0645 \u0641\u064a \u063a\u0631\u0641\u0629 " + cleanName + " \u0627\u0644\u0635\u0648\u062a\u064a\u0629 \ud83c\udf99\ufe0f",
        cat: "chat",
        owner: userId,
        seatCount: 10,
        seats: makeSeats(10),
        micApprovalMode: false,
        priv: false,
        passcode: "",
        locked: false,
        adminOrder: 1000,
        created: serverTs(),
        color: uidToAgoraNum(userId) % COVERS.length,
        icon: uidToAgoraNum(userId) % COVER_ICONS.length,
        roomPhoto: S.me.photo || ""
      };
      await cloud.db.ref("rooms/" + roomId).set(roomPayload);
      await cloud.db.ref("users/" + userId + "/autoRoomCreated").set(true).catch(function () { /* */ });
      var norm = normalizeRoom(roomId, Object.assign({}, roomPayload, { created: now() }));
      S.rooms = dedupeRoomsList([norm].concat(S.rooms || []));
      saveLocal();
      return roomId;
    } catch (e) {
      return null;
    }
  }

  function normalizeRoom(id, r) {
    r = r || {};
    var existing = getRoom(id);
    var n = Number(r.seatCount) || (Array.isArray(r.seats) ? r.seats.length : (existing && existing.seats ? existing.seats.length : 9)) || 9;
    var seats = [];
    for (var i = 0; i < n; i++) {
      var s = (r.seats && r.seats[i]) || {};
      var prevS = (existing && existing.seats && existing.seats[i]) || {};
      seats.push({
        uid: s.uid != null ? s.uid : null,
        locked: s.locked != null ? !!s.locked : !!prevS.locked,
        muted: s.muted != null ? !!s.muted : !!prevS.muted,
        selfMuted: !!s.selfMuted,
        vip: s.vip != null ? !!s.vip : (prevS.vip != null ? !!prevS.vip : i === 0)
      });
    }

    var myId = S && S.me ? S.me.id : null;
    var isCurrentActiveRoom = myId && (UI.roomId === id || UI.floatingRoomId === id);
    if (isCurrentActiveRoom && existing && Array.isArray(existing.seats)) {
      var localMySeatIdx = -1;
      for (var k = 0; k < existing.seats.length; k++) {
        if (existing.seats[k] && existing.seats[k].uid === myId) { localMySeatIdx = k; break; }
      }
      var cloudHasMe = seats.some(function (x) { return x && x.uid === myId; });
      if (localMySeatIdx >= 0 && localMySeatIdx < seats.length && !cloudHasMe) {
        var recentLocalAction = (now() - (UI.pendingSeatActionAt || 0)) < 2500;
        var slotFreeInCloud = !seats[localMySeatIdx].uid && !seats[localMySeatIdx].locked;
        /* لو اتشال من المقعد من حد تاني: لا نرجّعه محلياً (كان ده سبب استمرار الصوت بعد الإزالة) */
        if (recentLocalAction) {
          seats[localMySeatIdx].uid = myId;
          seats[localMySeatIdx].muted = !!existing.seats[localMySeatIdx].muted;
        }
      }
    }

    var seenSeatUids = {};
    for (var j = 0; j < seats.length; j++) {
      var uOnSeat = seats[j].uid;
      if (uOnSeat) {
        if (seenSeatUids[uOnSeat]) { seats[j].uid = null; seats[j].muted = false; }
        else seenSeatUids[uOnSeat] = true;
      }
    }

    var listenersArr = Array.isArray(r.listeners) ? r.listeners : Object.keys(r.listeners || {}).filter(function (k) { return r.listeners[k]; });
    listenersArr = listenersArr.filter(function (lid) { return !seenSeatUids[lid]; });
    var handArr = Array.isArray(r.handRequests) ? r.handRequests : Object.keys(r.handRequests || {}).filter(function (k) { return r.handRequests[k]; });
    var modsArr = Array.isArray(r.mods) ? r.mods : Object.keys(r.mods || {}).filter(function (k) { return r.mods[k]; });
    var bansArr = Array.isArray(r.bans) ? r.bans : Object.keys(r.bans || {}).filter(function (k) { return r.bans[k]; });

    return {
      id: id, name: r.name || (existing && existing.name) || "\u063a\u0631\u0641\u0629",
      adminOrder: Number(r.adminOrder != null ? r.adminOrder : (existing && existing.adminOrder != null ? existing.adminOrder : 1000)),
      desc: r.desc != null ? r.desc : ((existing && existing.desc) || ""),
      cat: r.cat || "chat", owner: r.owner || "", mods: modsArr, seats: seats,
      listeners: listenersArr, handRequests: handArr,
      micApprovalMode: r.micApprovalMode != null ? !!r.micApprovalMode : !!(existing && existing.micApprovalMode),
      bans: bansArr, priv: !!r.priv, passcode: r.passcode || (existing && existing.passcode) || "",
      locked: !!r.locked, pinned: r.pinned != null ? r.pinned : ((existing && existing.pinned) || ""),
      created: typeof r.created === "number" ? r.created : ((existing && existing.created) || now()),
      color: r.color != null ? r.color : 0, icon: r.icon != null ? r.icon : 0,
      roomPhoto: r.roomPhoto || (existing && existing.roomPhoto) || "",
      music: r.music || null,
      yt: (r.yt && typeof r.yt === "object") ? r.yt : null, ytPrevSeatCount: Number(r.ytPrevSeatCount) || 0,
      playlist: Array.isArray(r.playlist) ? r.playlist : ((existing && existing.playlist) || DEFAULT_TRACKS.slice()),
      seatHearts: r.seatHearts || {}, giftTotal: Number(r.giftTotal || 0), giftSenders: (r.giftSenders && typeof r.giftSenders === "object") ? r.giftSenders : {},
      msgs: (r.msgs ? (Array.isArray(r.msgs) ? r.msgs : Object.keys(r.msgs).map(function (k) { return r.msgs[k]; })).filter(Boolean) : null) || cloud.roomMsgs[id] || (existing && existing.msgs) || []
    };
  }

  function dedupeRoomsList(roomArr) {
    var seen = {}, out = [];
    (roomArr || []).forEach(function (rm) {
      if (!rm || !rm.id || seen[rm.id]) return;
      seen[rm.id] = true;
      out.push(rm);
    });
    return out;
  }

  function attachDmThreadListener(myId, peerId, customLimit) {
    if (!cloud.on || !cloud.db || !peerId || isBlockedEitherWay(peerId) || UI.isGuest) return;
    var limit = customLimit || UI.dmLimits[peerId] || CONFIG.dmInitialLimit;
    UI.dmLimits[peerId] = limit;
    var tid = dmThreadId(myId, peerId);
    if (UI.activeDmListenerLimits[tid] === limit) return;
    UI.activeDmListenerLimits[tid] = limit;
    var key = "dm_" + tid;
    offDb(key);
    onDb(key, cloud.db.ref("dms/" + tid).limitToLast(limit), "value", function (ms) {
      if (isBlockedEitherWay(peerId)) return;
      var v = ms.val() || {};
      var arr = Object.keys(v).map(function (k) { return Object.assign({ key: k }, v[k]); });
      arr.sort(function (a, b) { return (a.t || 0) - (b.t || 0); });
      var prevLen = (S.dms[peerId] || []).length;
      S.dms[peerId] = arr;
      if (arr.length > prevLen && UI.dmId !== peerId) {
        var last = arr[arr.length - 1];
        if (last && last.from !== myId && !isBlockedEitherWay(last.from)) {
          S.unread[peerId] = (S.unread[peerId] || 0) + 1;
          var senderU = resolveLiveUser(last.from);
          pushNotification({ type: "dm", actorId: last.from, text: "\u0631\u0633\u0627\u0644\u0629 \u062c\u062f\u064a\u062f\u0629 \u0645\u0646 " + senderU.name });
          if (document.visibilityState === "visible") toast("\ud83d\udcac \u0631\u0633\u0627\u0644\u0629 \u062e\u0627\u0635\u0629 \u062c\u062f\u064a\u062f\u0629 \u0645\u0646 " + senderU.name);
        }
      }
      if (UI.dmId === peerId) markThreadMessagesRead(peerId);
      saveLocal();
      if (UI.page === "messages") renderMessages();
      if (UI.dmId === peerId) renderDM();
      renderTop();
    });
  }

  function extractRelationKeys(obj) {
    if (!obj || typeof obj !== "object") return [];
    return Object.keys(obj).filter(function (k) { return !!obj[k]; });
  }

  function attachRealtimeListeners(myId) {
    if (!cloud.on || !cloud.db || cloud.synced || UI.isGuest) return;
    cloud.synced = true;
    UI.loadingRooms = true;
    initializeMyWallet();

    onDb("wallet_balance", cloud.db.ref("economy/wallets/" + myId), "value", function (snap) {
      var w = snap.val() || {};
      var bal = typeof w === "object" ? Number(w.balance != null ? w.balance : (w.coins != null ? w.coins : 0)) : Number(w || 0);
      var sBonus = typeof w === "object" ? Number(w.senderBonusBalance || 0) : 0;
      var rReward = typeof w === "object" ? Number(w.recipientRewardBalance || 0) : 0;
      S.me.coins = Math.max(0, Number.isFinite(bal) ? bal : 0);
      S.me.senderBonusBalance = Math.max(0, Number.isFinite(sBonus) ? sBonus : 0);
      S.me.recipientRewardBalance = Math.max(0, Number.isFinite(rReward) ? rReward : 0);
      var dm = typeof w === "object" ? Number(w.diamonds || 0) : 0;
      S.me.diamonds = Math.max(0, Number.isFinite(dm) ? dm : 0);
      if ($("pf-wallet-diamonds")) $("pf-wallet-diamonds").textContent = fmtCoins(S.me.diamonds);
      saveLocal();
      renderTop();
      var totalSpendable = getTotalSpendableCoins();
      if ($("pf-wallet-coins")) $("pf-wallet-coins").textContent = fmtCoins(totalSpendable);
      if ($("pf-lucky-reward-bal")) $("pf-lucky-reward-bal").textContent = fmtCoins(S.me.recipientRewardBalance);
      if ($("room-wallet-balance")) $("room-wallet-balance").textContent = fmtCoins(totalSpendable);
      if (UI.page === "profile") renderProfile();
    });

    var topupLoaded = false;
    onDb("topups", cloud.db.ref("userTopups/" + myId), "value", function (snap) {
      var v = snap.val() || {};
      if (topupLoaded) Object.keys(v).forEach(function (id) {
        var was = S.topups && S.topups[id], now2 = v[id] || {};
        if (was && was.status === "pending" && now2.status === "approved") toast("✅ تم شحن " + fmtCoins(now2.coins) + " عملة في محفظتك");
        if (was && was.status === "pending" && now2.status === "rejected") toast("❌ تم رفض طلب الشحن — راجع الإدارة");
      });
      S.topups = v; topupLoaded = true;
    });
    onDb("frames", cloud.db.ref("profileFrames/catalog"), "value", function (snap) {
      S.frameCatalog = snap.val() || {};
      if (UI.page === "profile") renderFrameStore();
    });

    onDb("app", cloud.db.ref("app_settings"), "value", function (snap) {
      var st = snap.val() || {};
      S.appSettings = Object.assign({ luckyGiftsEnabled: false, allowCreateRoom: true, giftsEnabled: true }, st);
      try { sysMaybeWelcome(); } catch (e) { /* */ }
      var mBanner = $("maintenance-banner");
      if (mBanner) {
        if (st.maintenanceMode) {
          mBanner.textContent = st.maintenanceMessage || "\u0627\u0644\u062a\u0637\u0628\u064a\u0642 \u0642\u064a\u062f \u0627\u0644\u0635\u064a\u0627\u0646\u0629 \u062d\u0627\u0644\u064a\u0627\u064b";
          mBanner.classList.remove("hidden");
        } else {
          mBanner.classList.add("hidden");
        }
      }
      saveLocal();
      if (UI.page === "profile") { try { renderEntranceStore(); renderEntranceBag(); } catch (e) { /* */ } }
    });

    startAdminConfigListeners();

    onDb("app", cloud.db.ref("luckyGifts/catalog"), "value", function (snap) {
      var val = snap.val();
      if (val && typeof val === "object") {
        var arr = Object.keys(val).map(function (k) { return Object.assign({ id: k }, val[k]); })
          .filter(function (x) { return x && x.active !== false; })
          .sort(function (a, b) { return Number(a.sortOrder || 99) - Number(b.sortOrder || 99); });
        if (arr.length) {
          S.luckyCatalog = arr;
          saveLocal();
        }
      }
    });

    try {
      var pubRef = cloud.db.ref("publicProfiles/" + myId);
      pubRef.child("online").onDisconnect().set(false);
      pubRef.update({ online: true, specialId: S.me.specialId || "" }).catch(function () { /* */ });
      var uRef = cloud.db.ref("users/" + myId);
      uRef.child("online").onDisconnect().set(false);
      uRef.update({ online: true }).catch(function () { /* */ });
    } catch (e) { /* */ }

    var giftsHandler = function (giftSnap) { applyRawGifts(giftSnap.val() || {}); };
    try {
      cloud.db.ref("gifts").on("value", giftsHandler, function () { pullGiftsFromServer(); });
      (listenersMap["app"] = listenersMap["app"] || []).push({ ref: cloud.db.ref("gifts"), ev: "value", fn: giftsHandler });
    } catch (e) { pullGiftsFromServer(); }
    setTimeout(function () { if (S && !(S.customGifts && S.customGifts.length)) pullGiftsFromServer(); }, 3500);
    try { attachGiftBanner(); } catch (e) { /* */ }

    onDb("app", cloud.db.ref("agentBadges"), "value", function (bs) { cloud.agentBadges = bs.val() || {}; try { if (UI.page === "profile") renderProfile(); } catch (e) { /* */ } });
    onDb("app", cloud.db.ref("publicProfiles"), "value", function (ps) {
      var val = ps.val() || {};
      cloud.usersMap = val;
      S.users = Object.keys(val).filter(function (k) { return k !== S.me.id; }).map(function (k) {
        return Object.assign({ id: k }, val[k]);
      });
      saveLocal();
      scheduleRenderAll();
    });

    var myUserBase = cloud.db.ref("users/" + myId);

    onDb("app", myUserBase, "value", function (us) {
      var priv = us.val() || {};
      if (typeof priv.vip === "number") S.me.vip = priv.vip;
      if (typeof priv.vipExpiresAt === "number") S.me.vipExpiresAt = priv.vipExpiresAt;
      if (typeof priv.charm === "number") S.me.charm = Math.max(Number(S.me.charm || 0), priv.charm);
      if (typeof priv.xp === "number") S.me.xp = Math.max(Number(S.me.xp || 0), priv.xp);
      if (typeof priv.isAdmin === "boolean") S.me.isAdmin = priv.isAdmin;
      S.me.isAgent = priv.isAgent === true;
      if (typeof priv.verified === "boolean") S.me.verified = priv.verified;
      if (typeof priv.specialId === "string" && /^\d{7}$/.test(priv.specialId.trim()) && Number(priv.specialId.trim()) >= CONFIG.initialSpecialIdNumber) {
        S.me.specialId = priv.specialId.trim();
      }
      if (priv.receivedGifts && typeof priv.receivedGifts === "object") S.me.receivedGifts = Object.assign({}, priv.receivedGifts);
      if (priv.receivedGiftLog && typeof priv.receivedGiftLog === "object") S.me.receivedGiftLog = Object.assign({}, priv.receivedGiftLog);
      saveLocal();
      scheduleRenderAll();
    });

    onDb("my_profile_frames", myUserBase.child("profileFrames"), "value", function (snap) {
      S.me.profileFrames = snap.val() || {};
      saveLocal();
      if (UI.page === "profile") renderProfile();
    });
    onDb("my_active_profile_frame", myUserBase.child("activeProfileFrame"), "value", function (snap) {
      S.me.activeProfileFrame = snap.val() || null;
      cloud.usersMap[myId] = Object.assign({}, cloud.usersMap[myId] || {}, { activeProfileFrame: S.me.activeProfileFrame });
      saveLocal(); scheduleRenderAll();
    });
    onDb("my_entrances", myUserBase.child("entrances"), "value", function (snap) {
      S.me.entrances = snap.val() || {};
      saveLocal();
      if (UI.page === "profile") renderProfile();
    });
    onDb("my_active_entrance", myUserBase.child("activeEntrance"), "value", function (snap) {
      S.me.activeEntrance = snap.val() || null;
      cloud.usersMap[myId] = Object.assign({}, cloud.usersMap[myId] || {}, { activeEntrance: S.me.activeEntrance });
      saveLocal();
      if (UI.page === "profile") renderProfile();
    });

    onDb("rel_followers", myUserBase.child("followers"), "value", function (snap) {
      var data = snap.val() || {};
      var prevFollowers = S.followersList || [];
      var newFollowers = extractRelationKeys(data);
      newFollowers.forEach(function (fId) {
        if (prevFollowers.indexOf(fId) < 0 && !isBlockedEitherWay(fId)) {
          pushNotification({ type: "follow", actorId: fId, text: "\u0628\u062f\u0623 " + resolveLiveUser(fId).name + " \u0628\u0645\u062a\u0627\u0628\u0639\u062a\u0643 \u2728" });
        }
      });
      S.relMeta.followers = data; S.followersList = newFollowers;
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_following", myUserBase.child("following"), "value", function (snap) {
      var data = snap.val() || {};
      S.relMeta.following = data; S.follows = extractRelationKeys(data);
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_friends", myUserBase.child("friends"), "value", function (snap) {
      var data = snap.val() || {};
      S.relMeta.friends = data; S.friends = extractRelationKeys(data);
      S.friends.forEach(function (fid) {
        if (!isBlockedEitherWay(fid)) {
          if (!S.dms[fid]) S.dms[fid] = [];
          attachDmThreadListener(myId, fid);
        }
      });
      if (UI.dmId && !isFriendWith(UI.dmId)) closeDM();
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_req_in", myUserBase.child("friendRequestsReceived"), "value", function (snap) {
      var data = snap.val() || {};
      var prevReqs = S.requests || [];
      var newReqs = extractRelationKeys(data);
      newReqs.forEach(function (reqId) {
        if (prevReqs.indexOf(reqId) < 0 && !isBlockedEitherWay(reqId)) {
          pushNotification({ type: "friend_req", actorId: reqId, text: "\u0637\u0644\u0628 \u0635\u062f\u0627\u0642\u0629 \u062c\u062f\u064a\u062f \u0645\u0646 " + resolveLiveUser(reqId).name });
        }
      });
      S.relMeta.received = data; S.requests = newReqs;
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_req_out", myUserBase.child("friendRequestsSent"), "value", function (snap) {
      var data = snap.val() || {};
      S.relMeta.sent = data; S.sentReq = extractRelationKeys(data);
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_blocked", myUserBase.child("blockedUsers"), "value", function (snap) {
      var data = snap.val() || {};
      S.relMeta.blocked = data; S.blocked = extractRelationKeys(data);
      if (UI.dmId && isBlockedEitherWay(UI.dmId)) closeDM();
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("rel_blocked_by", myUserBase.child("blockedBy"), "value", function (snap) {
      var data = snap.val() || {};
      S.blockedBy = extractRelationKeys(data);
      if (UI.dmId && isBlockedEitherWay(UI.dmId)) closeDM();
      updateProfileRelationshipCounts(); saveLocal(); scheduleRenderAll();
    });

    onDb("app", cloud.db.ref("rooms"), "value", function (rs) {
      UI.loadingRooms = false; UI.roomsSynced = true;
      var val = rs.val() || {};
      var list = Object.keys(val).map(function (rid) { return normalizeRoom(rid, val[rid]); });
      S.rooms = dedupeRoomsList(list);
      syncGiftRankListeners(S.rooms);
      if (UI.roomId) {
        var cur = getRoom(UI.roomId);
        if (!cur || (Array.isArray(cur.bans) && cur.bans.indexOf(S.me.id) >= 0) || isBlockedEitherWay(cur.owner)) {
          leaveRoom(true);
        } else {
          syncMicHardwareState();
          reconcileRemoteAudio();
          syncRoomMusicPlayer(cur);
          renderRoom();
        }
      } else if (UI.floatingRoomId) {
        var fRoom = getRoom(UI.floatingRoomId);
        if (!fRoom) { UI.floatingRoomId = null; renderFloatingOrb(); }
        else { syncMicHardwareState(); reconcileRemoteAudio(); syncRoomMusicPlayer(fRoom); }
      }
      renderFloatingOrb();
      if (UI.page === "home") renderHome();
      else if (UI.page === "rooms") renderRooms();
      else if (UI.page === "friends") renderFriends();
    });

    onDb("app", cloud.db.ref("userDms/" + myId), "value", function (ds) {
      var threads = ds.val() || {};
      Object.keys(threads).forEach(function (peerId) {
        if (!threads[peerId]) return;
        if (!isBlockedEitherWay(peerId) && isFriendWith(peerId)) {
          if (!S.dms[peerId]) S.dms[peerId] = [];
          attachDmThreadListener(myId, peerId);
        }
      });
    });

    try { sysAttach(myId); } catch (e) { /* */ }

    onDb("app", cloud.db.ref("banners"), "value", function (bs) {
      var bv = bs.val();
      if (Array.isArray(bv)) S.banners = bv.filter(Boolean);
      else if (bv && typeof bv === "object") S.banners = Object.keys(bv).map(function (k) { return bv[k]; }).filter(Boolean);
      saveLocal();
      renderHomeBanners();
    });
  }

  async function syncUserCloudProfile(targetId) {
    var myId = targetId;
    if (!myId) return;
    S.me.id = myId; S.me.num = uidToAgoraNum(myId);
    if (!cloud.on || !cloud.db || UI.isGuest) {
      await ensureSequentialSpecialId(myId);
      return;
    }
    try {
      var results = await Promise.all([
        cloud.db.ref("users/" + myId).once("value"),
        cloud.db.ref("publicProfiles/" + myId).once("value")
      ]);
      var priv = results[0].val() || {}, pub = results[1].val() || {};
      S.me = Object.assign({}, S.me, pub, priv, {
        id: myId, num: uidToAgoraNum(myId),
        name: (pub.name || priv.name || S.me.name || ""),
        email: (priv.email || S.me.email || ""),
        photo: (pub.photo || priv.photo || S.me.photo || ""),
        coverPhoto: (pub.coverPhoto || priv.coverPhoto || S.me.coverPhoto || ""),
        bio: (pub.bio || priv.bio || S.me.bio || ""),
        receivedGifts: Object.assign({}, priv.receivedGifts || pub.receivedGifts || {})
      });
      if (S.me.name && String(S.me.name).trim()) setOnboardDoneForUser(myId, false, true);
    } catch (e) { /* */ }
    await ensureSequentialSpecialId(myId);
    attachRealtimeListeners(myId);
  }

  async function handleAuthenticatedUser(gUser) {
    try {
      await handleAuthenticatedUserInner(gUser);
    } catch (err) {
      if (global.console) console.error("auth flow error:", err);
      try { UI.authReady = true; showAuthGate(false); scheduleRenderAll(); } catch (e2) { /* */ }
    } finally {
      hideSplash();
    }
  }

  async function handleAuthenticatedUserInner(gUser) {
    if (!gUser || !gUser.uid) return;
    setAuthError(""); setGuestSession(false); UI.googleUser = gUser;
    var uidVal = gUser.uid;
    loadUserLocalCache(uidVal, false);
    S.me.id = uidVal; S.me.num = uidToAgoraNum(uidVal);
    if (gUser.email) S.me.email = gUser.email;
    if (gUser.displayName && !S.me.name) S.me.name = clean(gUser.displayName);
    if (gUser.photoURL && !S.me.photo) S.me.photo = gUser.photoURL;

    await syncUserCloudProfile(uidVal);
    if (gUser.isAnonymous && (!S.me.name || !String(S.me.name).trim())) {
      UI.authReady = false;
      showAuthGate(true, "onboard");
      return;
    }
    if (!S.me.name || !String(S.me.name).trim()) {
      S.me.name = clean(gUser.displayName || (gUser.email ? gUser.email.split("@")[0] : "\u0645\u0633\u062a\u062e\u062f\u0645"));
    }
    setOnboardDoneForUser(uidVal, false, true);
    UI.authReady = true;
    showAuthGate(false);
    save();
    /* \u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u0629 \u062a\u0644\u0642\u0627\u0626\u064a\u0629 \u0644\u0644\u0645\u0633\u062a\u062e\u062f\u0645 \u0627\u0644\u062c\u062f\u064a\u062f \u0648\u062a\u0638\u0647\u0631 \u0644\u062c\u0645\u064a\u0639 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645\u064a\u0646 */
    ensureAutoPersonalRoom(uidVal, S.me.name);
    scheduleRenderAll();
    hideSplash();
    ckAutoOpen();
  }

  async function signInWithGoogleApp() {
    setAuthError("");
    if (UI.authSigningIn) return;
    if (!cloud.on || !cloud.auth) initCloud();
    if (!cloud.on || !cloud.auth) {
      setAuthError("\u062a\u0639\u0630\u0631 \u062a\u0647\u064a\u0626\u0629 Firebase \u0641\u064a \u0627\u0644\u0635\u0641\u062d\u0629: " + (cloud.lastInitError || "\u062a\u062d\u0642\u0642 \u0645\u0646 \u062a\u062d\u0645\u064a\u0644 \u0633\u0643\u0631\u0628\u062a\u0627\u062a Firebase"));
      return;
    }

    UI.authSigningIn = true;
    var btn = $("google-login-btn");
    if (btn) { btn.disabled = true; btn.style.opacity = ".55"; }
    try {
      var provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      var res;
      var isNativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
      if (isNativeApp) {
        var FA = window.Capacitor.Plugins && window.Capacitor.Plugins.FirebaseAuthentication;
        if (!FA) throw { code: "native/no-plugin", message: "FirebaseAuthentication plugin missing" };
        var nres = await FA.signInWithGoogle({ skipNativeAuth: true });
        var idToken = nres && nres.credential && nres.credential.idToken;
        if (!idToken) throw { code: "native/no-token", message: "no idToken" };
        res = await cloud.auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(idToken));
      } else {
        res = await cloud.auth.signInWithPopup(provider);
      }
      if (res && res.user) await handleAuthenticatedUser(res.user);
    } catch (e) {
      var code = e && e.code ? e.code : "";
      if (code === "auth/popup-blocked" || code === "auth/popup-closed-by-user" || code === "auth/operation-not-supported-in-this-environment") {
        try {
          var providerRedir = new firebase.auth.GoogleAuthProvider();
          providerRedir.setCustomParameters({ prompt: "select_account" });
          await cloud.auth.signInWithRedirect(providerRedir);
          return;
        } catch (redirErr) { e = redirErr; code = redirErr && redirErr.code ? redirErr.code : code; }
      }
      setAuthError("\u062a\u0639\u0630\u0631 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0628\u062d\u0633\u0627\u0628 Google (" + (code || "error") + "): " + (e && e.message ? e.message : "\u062e\u0637\u0623"));
    } finally {
      UI.authSigningIn = false;
      if (btn) { btn.disabled = false; btn.style.opacity = ""; }
    }
  }

  async function startWithoutGoogle() {
    setAuthError("");
    if (UI.authSigningIn) return;
    if (!cloud.on || !cloud.auth) initCloud();
    UI.authSigningIn = true;
    var btn = $("guest-login-btn");
    if (btn) { btn.disabled = true; btn.textContent = "\u062c\u0627\u0631\u064a \u0628\u062f\u0621 \u0627\u0644\u062a\u0637\u0628\u064a\u0642..."; }
    try {
      if (cloud.on && cloud.auth) {
        var current = cloud.auth.currentUser;
        if (!current) await cloud.auth.signInAnonymously();
        else await handleAuthenticatedUser(current);
      } else {
        await signInAsGuest();
      }
    } catch (e) {
      await signInAsGuest();
    } finally {
      UI.authSigningIn = false;
      if (btn) { btn.disabled = false; btn.textContent = "\u0627\u0644\u062f\u062e\u0648\u0644 \u0643\u0632\u0627\u0626\u0631"; }
    }
  }

  async function signInAsGuest() {
    setAuthError(""); UI.googleUser = null; setGuestSession(true);
    var guestId = getOrCreateGuestId();
    loadUserLocalCache(guestId, true);
    S.me.id = guestId; S.me.num = uidToAgoraNum(guestId); S.me.specialId = formatSpecialId(CONFIG.initialSpecialIdNumber);
    hideSplash();
    if (isOnboardDoneForUser(guestId, true)) {
      UI.authReady = true; showAuthGate(false); saveLocal(); scheduleRenderAll();
      toast("\u062a\u0645 \u0627\u0644\u062f\u062e\u0648\u0644 \u0643\u0632\u0627\u0626\u0631");
    } else {
      showAuthGate(true, "onboard");
    }
  }

  async function signOutApp() {
    closeSheet();
    if (UI.roomId || UI.floatingRoomId) await leaveRoom(true);
    if (UI.dmId) closeDM();
    if (cloud.on && cloud.db && !UI.isGuest && S && S.me && S.me.id) {
      try {
        await cloud.db.ref("publicProfiles/" + S.me.id + "/online").set(false);
        await cloud.db.ref("users/" + S.me.id + "/online").set(false);
      } catch (e) { /* */ }
    }
    cleanupAllListeners();
    var prevId = S && S.me ? S.me.id : null, wasGuest = UI.isGuest;
    try {
      if (prevId) localStorage.removeItem(getUserStorageKey(prevId, wasGuest));
      if (wasGuest) localStorage.removeItem(CONFIG.guestSessionIdKey);
    } catch (e) { /* */ }
    UI.googleUser = null; UI.authReady = false; setGuestSession(false);
    resetInMemoryStateForSession("guest_session", false); renderAll();
    if (cloud.on && cloud.auth && cloud.auth.currentUser) {
      try { await cloud.auth.signOut(); } catch (e) { /* */ }
    }
    showAuthGate(true, "login");
    toast("\u062a\u0645 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062e\u0631\u0648\u062c \u0628\u0646\u062c\u0627\u062d");
  }

  function completeOnboarding() {
    var nameInput = $("ob-name"), ageInput = $("ob-age");
    var nm = clean((nameInput && nameInput.value) || "").trim();
    var ag = ageInput ? String(ageInput.value || "").trim() : "";
    if (!nm) { setOnboardError("\u0645\u0646 \u0641\u0636\u0644\u0643 \u0627\u0643\u062a\u0628 \u0627\u0633\u0645\u0643 \u0623\u0648\u0644\u0627\u064b"); toast("\u0645\u0646 \u0641\u0636\u0644\u0643 \u0627\u0643\u062a\u0628 \u0627\u0633\u0645\u0643 \u0623\u0648\u0644\u0627\u064b"); return; }
    setOnboardError("");
    S.me.name = nm; S.me.age = ag; S.me.gender = UI.onboardGender || "\u0630\u0643\u0631";
    if (UI.onboardPhoto) S.me.photo = UI.onboardPhoto;
    setOnboardDoneForUser(S.me.id, UI.isGuest, true);
    UI.authReady = true; showAuthGate(false);
    if (UI.isGuest) saveLocal();
    else {
      attachRealtimeListeners(S.me.id);
      save();
      ensureAutoPersonalRoom(S.me.id, nm);
      ckAutoOpen();
    }
    scheduleRenderAll(); toast("\u062a\u0645 \u062d\u0641\u0638 \u0628\u064a\u0627\u0646\u0627\u062a\u0643 \u0648\u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u062a\u0643 \u0628\u0646\u062c\u0627\u062d \u2705");
  }

  function getRoom(id) {
    if (!id || !S || !Array.isArray(S.rooms)) return null;
    for (var i = 0; i < S.rooms.length; i++) if (S.rooms[i].id === id) return S.rooms[i];
    return null;
  }

  function findUserCurrentRoom(userId) {
    if (!userId || isBlockedEitherWay(userId) || !S || !Array.isArray(S.rooms)) return null;
    for (var i = 0; i < S.rooms.length; i++) if (inRoom(S.rooms[i], userId)) return S.rooms[i];
    return null;
  }

  async function verifyTargetAccountExists(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    if (cloud.usersMap && cloud.usersMap[otherId]) return true;
    if (!cloud.on || !cloud.db) return (S.users || []).some(function (u) { return u.id === otherId; });
    try {
      var snap = await cloud.db.ref("publicProfiles/" + otherId + "/id").once("value");
      return !!snap.val();
    } catch (e) { return false; }
  }

  async function sendFriendRequest(otherId) {
    if (!isValidOtherUid(otherId)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646\u0643 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0635\u062f\u0627\u0642\u0629 \u0644\u0646\u0641\u0633\u0643"); return false; }
    if (isBlockedEitherWay(otherId)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0635\u062f\u0627\u0642\u0629 \u0628\u0633\u0628\u0628 \u0648\u062c\u0648\u062f \u062d\u0638\u0631"); return false; }
    if (!allowActionRateLimit()) return false;
    var lockKey = "freq_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (isFriendWith(otherId)) { toast("\u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645 \u0635\u062f\u064a\u0642\u0643 \u0628\u0627\u0644\u0641\u0639\u0644"); return false; }
      if (hasSentFriendReq(otherId)) { toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629 \u0645\u0633\u0628\u0642\u0627\u064b"); return false; }
      if (hasReceivedFriendReq(otherId)) return await acceptFriendRequest(otherId);
      if (!ensureCloudReadyForWrite()) return false;
      var exists = await verifyTargetAccountExists(otherId);
      if (!exists) { toast("\u0647\u0630\u0627 \u0627\u0644\u062d\u0633\u0627\u0628 \u063a\u064a\u0631 \u0645\u0648\u062c\u0648\u062f"); return false; }
      var checks = await Promise.all([
        cloud.db.ref("users/" + otherId + "/blockedUsers/" + S.me.id).once("value"),
        cloud.db.ref("users/" + S.me.id + "/blockedUsers/" + otherId).once("value")
      ]);
      if (checks[0].val() || checks[1].val()) { toast("\u062a\u0639\u0630\u0631 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629 \u0644\u0648\u062c\u0648\u062f \u062d\u0638\u0631"); return false; }
      var ts = serverTs(), ups = {};
      ups["users/" + S.me.id + "/friendRequestsSent/" + otherId] = { uid: otherId, status: "pending", createdAt: ts };
      ups["users/" + otherId + "/friendRequestsReceived/" + S.me.id] = { uid: S.me.id, status: "pending", createdAt: ts };
      await cloud.db.ref().update(ups);
      if (S.sentReq.indexOf(otherId) < 0) S.sentReq.push(otherId);
      saveLocal(); scheduleRenderAll(); toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629 \u0628\u0646\u062c\u0627\u062d \u2705");
      return true;
    } catch (e) { toast("\u0641\u0634\u0644 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function cancelFriendRequest(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    var lockKey = "freq_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ups = {};
      ups["users/" + S.me.id + "/friendRequestsSent/" + otherId] = null;
      ups["users/" + otherId + "/friendRequestsReceived/" + S.me.id] = null;
      await cloud.db.ref().update(ups);
      S.sentReq = (S.sentReq || []).filter(function (x) { return x !== otherId; });
      saveLocal(); scheduleRenderAll(); toast("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0625\u0644\u063a\u0627\u0621 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function rejectFriendRequest(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    var lockKey = "freq_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ups = {};
      ups["users/" + S.me.id + "/friendRequestsReceived/" + otherId] = null;
      ups["users/" + otherId + "/friendRequestsSent/" + S.me.id] = null;
      await cloud.db.ref().update(ups);
      S.requests = (S.requests || []).filter(function (x) { return x !== otherId; });
      saveLocal(); scheduleRenderAll(); toast("\u062a\u0645 \u0631\u0641\u0636 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0631\u0641\u0636 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function acceptFriendRequest(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    if (isBlockedEitherWay(otherId)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646 \u0642\u0628\u0648\u0644 \u0627\u0644\u0637\u0644\u0628 \u0644\u0648\u062c\u0648\u062f \u062d\u0638\u0631"); return false; }
    var lockKey = "freq_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var wasFriend = isFriendWith(otherId), ts = serverTs(), ups = {};
      ups["users/" + S.me.id + "/friends/" + otherId] = { uid: otherId, createdAt: ts };
      ups["users/" + otherId + "/friends/" + S.me.id] = { uid: S.me.id, createdAt: ts };
      ups["users/" + S.me.id + "/friendRequestsReceived/" + otherId] = null;
            ups["users/" + otherId + "/friendRequestsSent/" + S.me.id] = null;
      ups["users/" + otherId + "/friendRequestsReceived/" + S.me.id] = null;
      ups["userDms/" + S.me.id + "/" + otherId] = true;
      ups["userDms/" + otherId + "/" + S.me.id] = true;
      await cloud.db.ref().update(ups);
      if (S.friends.indexOf(otherId) < 0) S.friends.push(otherId);
      S.requests = (S.requests || []).filter(function (x) { return x !== otherId; });
      S.sentReq = (S.sentReq || []).filter(function (x) { return x !== otherId; });
      if (!Array.isArray(S.dms[otherId])) S.dms[otherId] = [];
      if (!wasFriend) {
        cloud.db.ref("dms/" + dmThreadId(S.me.id, otherId)).push({
          from: S.me.id, to: otherId, text: "\u0645\u0631\u062d\u0628\u0627\u064b \ud83d\udc4b \u062a\u0645 \u0642\u0628\u0648\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629.", status: "sent", read: false, t: now()
        }).catch(function () { /* */ });
      }
      attachDmThreadListener(S.me.id, otherId);
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645 \u0642\u0628\u0648\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629 \u2705");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0642\u0628\u0648\u0644 \u0637\u0644\u0628 \u0627\u0644\u0635\u062f\u0627\u0642\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function removeFriend(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    var lockKey = "freq_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ups = {};
      ups["users/" + S.me.id + "/friends/" + otherId] = null;
      ups["users/" + otherId + "/friends/" + S.me.id] = null;
      await cloud.db.ref().update(ups);
      S.friends = (S.friends || []).filter(function (x) { return x !== otherId; });
      if (UI.dmId === otherId) closeDM();
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645\u062a \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0635\u062f\u064a\u0642");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0635\u062f\u064a\u0642"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function followUser(otherId) {
    if (!isValidOtherUid(otherId)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646\u0643 \u0645\u062a\u0627\u0628\u0639\u0629 \u062d\u0633\u0627\u0628\u0643"); return false; }
    if (isBlockedEitherWay(otherId)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646 \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629 \u0644\u0648\u062c\u0648\u062f \u062d\u0638\u0631"); return false; }
    if (isFollowingUser(otherId)) { toast("\u0623\u0646\u062a \u062a\u062a\u0627\u0628\u0639 \u0647\u0630\u0627 \u0627\u0644\u062d\u0633\u0627\u0628 \u0628\u0627\u0644\u0641\u0639\u0644"); return true; }
    if (!allowActionRateLimit()) return false;
    var lockKey = "fol_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ts = serverTs(), ups = {};
      ups["users/" + S.me.id + "/following/" + otherId] = { uid: otherId, createdAt: ts };
      ups["users/" + otherId + "/followers/" + S.me.id] = { uid: S.me.id, createdAt: ts };
      await cloud.db.ref().update(ups);
      if (S.follows.indexOf(otherId) < 0) S.follows.push(otherId);
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645\u062a \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629 \u0628\u0646\u062c\u0627\u062d \u2705");
      return true;
    } catch (e) { toast("\u0641\u0634\u0644 \u062a\u0646\u0641\u064a\u0630 \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function unfollowUser(otherId) {
    if (!isValidOtherUid(otherId) || !isFollowingUser(otherId)) return true;
    var lockKey = "fol_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ups = {};
      ups["users/" + S.me.id + "/following/" + otherId] = null;
      ups["users/" + otherId + "/followers/" + S.me.id] = null;
      await cloud.db.ref().update(ups);
      S.follows = (S.follows || []).filter(function (x) { return x !== otherId; });
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629");
      return true;
    } catch (e) { toast("\u0641\u0634\u0644 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function toggleFollowUser(otherId) {
    return isFollowingUser(otherId) ? await unfollowUser(otherId) : await followUser(otherId);
  }

  async function blockUser(otherId) {
    if (!isValidOtherUid(otherId)) return false;
    if (hasBlockedUser(otherId)) return true;
    var lockKey = "blk_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ts = serverTs(), ups = {};
      ups["users/" + S.me.id + "/blockedUsers/" + otherId] = { uid: otherId, createdAt: ts };
      ups["users/" + otherId + "/blockedBy/" + S.me.id] = { uid: S.me.id, createdAt: ts };
      ups["users/" + S.me.id + "/friends/" + otherId] = null;
      ups["users/" + otherId + "/friends/" + S.me.id] = null;
      ups["users/" + S.me.id + "/following/" + otherId] = null;
      ups["users/" + otherId + "/followers/" + S.me.id] = null;
      ups["users/" + otherId + "/following/" + S.me.id] = null;
      ups["users/" + S.me.id + "/followers/" + otherId] = null;
      ups["users/" + S.me.id + "/friendRequestsSent/" + otherId] = null;
      ups["users/" + otherId + "/friendRequestsReceived/" + S.me.id] = null;
      ups["users/" + otherId + "/friendRequestsSent/" + S.me.id] = null;
      ups["users/" + S.me.id + "/friendRequestsReceived/" + otherId] = null;
      await cloud.db.ref().update(ups);
      if (S.blocked.indexOf(otherId) < 0) S.blocked.push(otherId);
      S.friends = (S.friends || []).filter(function (x) { return x !== otherId; });
      S.follows = (S.follows || []).filter(function (x) { return x !== otherId; });
      S.followersList = (S.followersList || []).filter(function (x) { return x !== otherId; });
      S.requests = (S.requests || []).filter(function (x) { return x !== otherId; });
      S.sentReq = (S.sentReq || []).filter(function (x) { return x !== otherId; });
      delete S.dms[otherId]; delete S.unread[otherId];
      var tid = dmThreadId(S.me.id, otherId);
      offDb("dm_" + tid);
      delete UI.activeDmListenerLimits[tid];
      if (UI.dmId === otherId) closeDM();
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645 \u062d\u0638\u0631 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645 \ud83d\udeab");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u062a\u0646\u0641\u064a\u0630 \u0627\u0644\u062d\u0638\u0631"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  async function unblockUser(otherId) {
    if (!isValidOtherUid(otherId) || !hasBlockedUser(otherId)) return true;
    var lockKey = "blk_" + otherId;
    if (isActionLocked(lockKey)) return false;
    setActionLock(lockKey, true);
    try {
      if (!ensureCloudReadyForWrite()) return false;
      var ups = {};
      ups["users/" + S.me.id + "/blockedUsers/" + otherId] = null;
      ups["users/" + otherId + "/blockedBy/" + S.me.id] = null;
      await cloud.db.ref().update(ups);
      S.blocked = (S.blocked || []).filter(function (x) { return x !== otherId; });
      updateProfileRelationshipCounts(); save(); scheduleRenderAll(); toast("\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062d\u0638\u0631 \u2705");
      return true;
    } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062d\u0638\u0631"); return false; }
    finally { setActionLock(lockKey, false); }
  }

  function confirmBlockUserSheet(otherId, onDone) {
    var u = resolveLiveUser(otherId);
    openSheet(
      "<h3>\ud83d\udeab \u062a\u0623\u0643\u064a\u062f \u062d\u0638\u0631 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645</h3>" +
      "<div class='confirm-box'>\u0647\u0644 \u0623\u0646\u062a \u0645\u062a\u0623\u0643\u062f \u0645\u0646 \u062d\u0638\u0631 <b>" + esc(u.name) + "</b>\u061f \u0633\u064a\u062a\u0645 \u0625\u0646\u0647\u0627\u0621 \u0627\u0644\u0635\u062f\u0627\u0642\u0629 \u0648\u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629 \u0648\u0627\u0644\u0631\u0633\u0627\u0626\u0644 \u0628\u064a\u0646\u0643\u0645\u0627.</div>" +
      "<div style='display:flex;gap:8px'>" +
        "<button class='btn red' style='flex:1' id='confirm-blk-yes' type='button'>\u0646\u0639\u0645\u060c \u062d\u0638\u0631</button>" +
        "<button class='btn ghost' style='flex:1' id='confirm-blk-no' type='button'>\u0625\u0644\u063a\u0627\u0621</button>" +
      "</div>"
    );
    $("confirm-blk-yes").onclick = async function () {
      this.disabled = true;
      var ok = await blockUser(otherId);
      closeSheet();
      if (ok && typeof onDone === "function") onDone();
    };
    $("confirm-blk-no").onclick = closeSheet;
  }

  function confirmUnblockUserSheet(otherId, onDone) {
    var u = resolveLiveUser(otherId);
    openSheet(
      "<h3>\ud83d\udd13 \u062a\u0623\u0643\u064a\u062f \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062d\u0638\u0631</h3>" +
      "<div class='confirm-box' style='background:rgba(34,197,94,.12);border-color:rgba(34,197,94,.35)'>\u0647\u0644 \u0623\u0646\u062a \u0645\u062a\u0623\u0643\u062f \u0645\u0646 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062d\u0638\u0631 \u0639\u0646 <b>" + esc(u.name) + "</b>\u061f</div>" +
      "<div style='display:flex;gap:8px'>" +
        "<button class='btn ok' style='flex:1' id='confirm-unblk-yes' type='button'>\u0646\u0639\u0645\u060c \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062d\u0638\u0631</button>" +
        "<button class='btn ghost' style='flex:1' id='confirm-unblk-no' type='button'>\u062a\u0631\u0627\u062c\u0639</button>" +
      "</div>"
    );
    $("confirm-unblk-yes").onclick = async function () {
      this.disabled = true;
      var ok = await unblockUser(otherId);
      closeSheet();
      if (ok && typeof onDone === "function") onDone();
    };
    $("confirm-unblk-no").onclick = closeSheet;
  }

  function submitUserReport(targetId, reason) {
    if (!targetId || targetId === S.me.id) return;
    var u = resolveLiveUser(targetId);
    var rep = {
      id: uid(), reporterId: S.me.id, reporterName: S.me.name || "\u0645\u0633\u062a\u062e\u062f\u0645",
      targetId: targetId, targetName: u.name || "\u0645\u0633\u062a\u062e\u062f\u0645",
      reason: clean(reason || "\u0645\u062e\u0627\u0644\u0641\u0629 \u0642\u0648\u0627\u0639\u062f \u0627\u0644\u063a\u0631\u0641\u0629").trim(), status: "open", t: now()
    };
    S.reports.unshift(rep);
    if (cloud.on && cloud.db && !UI.isGuest) cloud.db.ref("reports/" + rep.id).set(rep).catch(function () { /* */ });
    saveLocal(); toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0628\u0644\u0627\u063a \u0644\u0644\u0645\u0631\u0627\u062c\u0639\u0629 \u2705");
  }

  function inviteFriendToRoom(friendId, targetRoomId) {
    var room = getRoom(targetRoomId || UI.roomId || UI.floatingRoomId);
    if (!room) { toast("\u0627\u062f\u062e\u0644 \u063a\u0631\u0641\u0629 \u0623\u0648\u0644\u0627\u064b \u0644\u0625\u0631\u0633\u0627\u0644 \u062f\u0639\u0648\u0629"); return; }
    var u = resolveLiveUser(friendId);
    if (isBlockedEitherWay(friendId) || !isFriendWith(friendId)) { toast("\u0627\u0644\u062f\u0639\u0648\u0629 \u0645\u062a\u0627\u062d\u0629 \u0644\u0644\u0623\u0635\u062f\u0642\u0627\u0621 \u0641\u0642\u0637"); return; }
    var payload = {
      from: S.me.id, to: friendId,
      text: "\ud83c\udf99\ufe0f \u064a\u062f\u0639\u0648\u0643 " + (S.me.name || "\u0635\u062f\u064a\u0642\u0643") + " \u0644\u0644\u0627\u0646\u0636\u0645\u0627\u0645 \u0625\u0644\u0649 \u063a\u0631\u0641\u0629 \u00ab" + room.name + "\u00bb",
      inviteRoomId: room.id, inviteRoomName: room.name, status: "sent", read: false, t: now()
    };
    if (!S.dms[friendId]) S.dms[friendId] = [];
    S.dms[friendId].push(payload);
    if (cloud.on && cloud.db && !UI.isGuest) {
      cloud.db.ref("dms/" + dmThreadId(S.me.id, friendId)).push(payload).catch(function () { /* */ });
      cloud.db.ref("userDms/" + S.me.id + "/" + friendId).set(true).catch(function () { /* */ });
      cloud.db.ref("userDms/" + friendId + "/" + S.me.id).set(true).catch(function () { /* */ });
    }
    pushRoomMsg(room, { sys: true, text: "\ud83d\udce9 \u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u062f\u0639\u0648\u0629 \u063a\u0631\u0641\u0629 \u0625\u0644\u0649 " + u.name });
    saveLocal(); toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u062f\u0639\u0648\u0629 \u0627\u0644\u063a\u0631\u0641\u0629 \u0625\u0644\u0649 " + u.name + " \u2705");
  }

  function avatarInnerHTML(u) {
    var photo = u && u.photo ? '<img class="avatar-photo" src="' + esc(u.photo) + '" alt="' + esc(u.name || "avatar") + '" loading="lazy" onerror="this.style.display=\'none\';" />' : '<span>' + esc(initials(u && u.name)) + '</span>';
    var f = u && u.activeProfileFrame;
    var validFrame = f && f.imageUrl && (!Number(f.expiresAt) || Number(f.expiresAt) > Date.now());
    return photo + (validFrame ? '<img class="profile-frame-overlay" src="' + esc(f.imageUrl) + '" alt="" aria-hidden="true" onload="rvFrameFit(this)" />' : '');
  }
  function avatarHTML(u, cls) {
    var vipCls = getEffectiveVip(u) > 0 ? " vip-ring" : "";
    var f = u && u.activeProfileFrame, hasFrame = !!(f && f.imageUrl && (!Number(f.expiresAt) || Number(f.expiresAt) > Date.now()));
    return '<div class="avatar ' + (cls || "") + vipCls + (hasFrame ? " has-profile-frame" : "") + '">' + avatarInnerHTML(u) + "</div>";
  }
  function setAvatarEl(el, u) {
    if (!el) return;
    el.classList.toggle("vip-ring", getEffectiveVip(u) > 0);
    var f = u && u.activeProfileFrame;
    el.classList.toggle("has-profile-frame", !!(f && f.imageUrl && (!Number(f.expiresAt) || Number(f.expiresAt) > Date.now())));
    el.innerHTML = avatarInnerHTML(u);
  }

  /* ===== الدول والأعلام ===== */
  var COUNTRIES = [
    ["WW","جميع العالم"],["EG","مصر"],["SA","السعودية"],["AE","الإمارات"],["KW","الكويت"],["QA","قطر"],["BH","البحرين"],["OM","عُمان"],
    ["JO","الأردن"],["LB","لبنان"],["SY","سوريا"],["IQ","العراق"],["PS","فلسطين"],["YE","اليمن"],["LY","ليبيا"],["TN","تونس"],
    ["DZ","الجزائر"],["MA","المغرب"],["SD","السودان"],["SO","الصومال"],["MR","موريتانيا"],["DJ","جيبوتي"],["KM","جزر القمر"],
    ["TR","تركيا"],["IR","إيران"],["PK","باكستان"],["IN","الهند"],["BD","بنغلاديش"],["AF","أفغانستان"],["ID","إندونيسيا"],["MY","ماليزيا"],
    ["US","أمريكا"],["CA","كندا"],["MX","المكسيك"],["BR","البرازيل"],["AR","الأرجنتين"],["CO","كولومبيا"],["CL","تشيلي"],
    ["GB","بريطانيا"],["FR","فرنسا"],["DE","ألمانيا"],["IT","إيطاليا"],["ES","إسبانيا"],["PT","البرتغال"],["NL","هولندا"],["BE","بلجيكا"],
    ["CH","سويسرا"],["AT","النمسا"],["SE","السويد"],["NO","النرويج"],["DK","الدنمارك"],["FI","فنلندا"],["IE","أيرلندا"],["GR","اليونان"],
    ["PL","بولندا"],["RO","رومانيا"],["UA","أوكرانيا"],["RU","روسيا"],["AL","ألبانيا"],["BA","البوسنة والهرسك"],
    ["CN","الصين"],["JP","اليابان"],["KR","كوريا الجنوبية"],["TH","تايلاند"],["VN","فيتنام"],["PH","الفلبين"],["SG","سنغافورة"],
    ["AU","أستراليا"],["NZ","نيوزيلندا"],["ZA","جنوب أفريقيا"],["NG","نيجيريا"],["KE","كينيا"],["ET","إثيوبيا"],["SN","السنغال"],
    ["GH","غانا"],["TZ","تنزانيا"],["UG","أوغندا"],["CM","الكاميرون"],["ML","مالي"],["NE","النيجر"],["TD","تشاد"],["CY","قبرص"]
  ];
  function countryName(code) {
    code = String(code || "WW").toUpperCase();
    for (var i = 0; i < COUNTRIES.length; i++) if (COUNTRIES[i][0] === code) return COUNTRIES[i][1];
    return "جميع العالم";
  }
  function flagEmoji(code) {
    code = String(code || "WW").toUpperCase();
    if (code === "WW" || !/^[A-Z]{2}$/.test(code)) return "\ud83c\udf0d";
    return String.fromCodePoint(0x1F1E6 + code.charCodeAt(0) - 65, 0x1F1E6 + code.charCodeAt(1) - 65);
  }
  function roomCountryCode(r) {
    var o = r && r.owner ? resolveLiveUser(r.owner) : null;
    return (o && o.country) || "WW";
  }

  function roomSqMediaHTML(r, insideCount) {
    var bg = COVERS[(r.color || 0) % COVERS.length], ic = COVER_ICONS[(r.icon || 0) % COVER_ICONS.length];
    var inner = r.roomPhoto ? '<img src="' + esc(r.roomPhoto) + '" alt="' + esc(r.name || "") + '" loading="lazy" />' : "<span>" + ic + "</span>";
    return '<div class="room-sq-media" style="background:' + bg + '">' +
      '<span class="room-sq-flag" title="' + esc(countryName(roomCountryCode(r))) + '">' + flagEmoji(roomCountryCode(r)) + '</span>' +
      '<span class="room-sq-live-pill">\ud83c\udfa7 ' + insideCount + "</span>" +
      (r.micApprovalMode ? '<span class="room-sq-mode-pill">\u270b \u0628\u0637\u0644\u0628</span>' : "") +
      (r.priv ? '<span class="room-sq-priv-pill">\ud83d\udd12 \u062e\u0627\u0635\u0629</span>' : "") + inner + "</div>";
  }

  function getRoomParticipantIds(room) {
    var seen = {}, ids = [];
    if (!room) return ids;
    (room.seats || []).forEach(function (s) { if (s && s.uid && !seen[s.uid]) { seen[s.uid] = true; ids.push(s.uid); } });
    (room.listeners || []).forEach(function (uidItem) { if (uidItem && !seen[uidItem]) { seen[uidItem] = true; ids.push(uidItem); } });
    return ids;
  }
  function count(room) { return getRoomParticipantIds(room).length; }
  function seatIndexOf(room, id) {
    if (!room || !Array.isArray(room.seats)) return -1;
    for (var i = 0; i < room.seats.length; i++) if (room.seats[i] && room.seats[i].uid === id) return i;
    return -1;
  }
  function inRoom(room, id) { return !!room && (seatIndexOf(room, id) >= 0 || (room.listeners || []).indexOf(id) >= 0); }
  function isRoomModOrOwner(room, userId) {
    if (!room || !userId) return false;
    if (room.owner === userId) return true;
    return Array.isArray(room.mods) && room.mods.indexOf(userId) >= 0;
  }

  function pushRoomMsg(room, msgObj) {
    if (!room) return;
    var m = Object.assign({ key: uid() }, msgObj, { t: now() });
    if (!cloud.on || !cloud.db || UI.isGuest) {
      if (!Array.isArray(room.msgs)) room.msgs = [];
      room.msgs.push(m); if (UI.roomId === room.id) renderRoomChat(); saveLocal(); return;
    }
    cloud.db.ref("rooms/" + room.id + "/msgs").transaction(function (cur) {
      var a = Array.isArray(cur) ? cur : (cur ? Object.keys(cur).map(function (k) { return cur[k]; }) : []);
      a.push(m); return a.slice(-100);
    }).catch(function () { toast("\u062a\u0639\u0630\u0631 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0631\u0633\u0627\u0644\u0629"); });
    if (!Array.isArray(room.msgs)) room.msgs = [];
    room.msgs = room.msgs.concat([m]).slice(-100);
    if (UI.roomId === room.id) renderRoomChat();
  }
  function openSheet(html) {
    var sh = $("sheet"), sc = $("scrim");
    if (!sh || !sc) return;
    sh.classList.remove("gift-sheet", "prof-sheet", "room-info-sheet");
    sh.innerHTML = '<div class="sheet-handle"></div>' + html;
    sh.classList.add("open"); sc.classList.add("open");
  }
  function closeSheet() {
    if ($("sheet")) $("sheet").classList.remove("open");
    if ($("scrim")) $("scrim").classList.remove("open");
  }

  /* ===== زر الرجوع: يقفل أعلى شاشة مفتوحة، ولا يخرج من التطبيق إلا من الرئيسية (ضغطتين) ===== */
  function handleBack() {
    if (ckClose(true)) return true;
    var sh = $("sheet"), cup = $("gift-cup-page");
    if (sh && sh.classList.contains("open")) { closeSheet(); return true; }
    var upg = $("up-page"); if (upg && upg.classList.contains("open")) { closeUserProfile(); return true; }
    if (cup && cup.classList.contains("open")) { cup.classList.remove("open"); return true; }
    var usp = $("us-page"); if (usp && usp.classList.contains("open")) { closeUserSearch(); return true; }
    if (UI.dmId) { closeDM(); return true; }
    if ($("rv-exit-dlg")) { rvExitClose(); return true; }
    if (UI.roomId) { rvExitAsk(); return true; }
    if (UI.page && UI.page !== "home") { showPage("home"); return true; }
    return false;
  }
  /* نافذة زر الرجوع داخل الغرفة: خروج نهائي أو تصغير */
  function rvExitClose() { var d = $("rv-exit-dlg"); if (!d) return; d.classList.add("out"); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 180); }
  function rvExitAsk() {
    if ($("rv-exit-dlg")) return;
    var d = document.createElement("div"); d.id = "rv-exit-dlg";
    d.innerHTML = "<div class='rvx-card'><div class='rvx-title'>إيه اللي تحب تعمله؟</div><div class='rvx-row'>" +
      "<button type='button' class='rvx-btn rvx-leave' data-a='leave'><span class='rvx-ring'><span class='rvx-ic'>✕</span></span><span class='rvx-lb'>خروج من الغرفة</span></button>" +
      "<button type='button' class='rvx-btn rvx-min' data-a='min'><span class='rvx-ring'><span class='rvx-ic'>⧉</span></span><span class='rvx-lb'>تصغير الغرفة</span></button>" +
      "</div><button type='button' class='rvx-cancel' data-a='no'>إلغاء</button></div>";
    d.addEventListener("click", function (e) {
      var b = e.target.closest("[data-a]"), act = b ? b.getAttribute("data-a") : (e.target === d ? "no" : "");
      if (!act) return;
      rvExitClose();
      if (act === "leave") leaveRoom(true); else if (act === "min") minimizeRoom();
    });
    document.body.appendChild(d);
  }
  var backInit = false, exitArmed = false, exitTimer = null;
  function initBackButton() {
    if (backInit) return; backInit = true;
    function armExit() {
      exitArmed = true; toast("اضغط رجوع مرة أخرى للخروج");
      clearTimeout(exitTimer); exitTimer = setTimeout(function () { exitArmed = false; if (!capApp) armSentinel(); }, 2200);
    }
    var capApp = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.App;
    if (capApp && capApp.addListener) {
      capApp.addListener("backButton", function () {
        if (handleBack()) return;
        if (exitArmed) { try { capApp.exitApp(); } catch (e) { /* */ } return; }
        armExit();
      });
      return;
    }
    /* بدون إضافة App: نحتفظ بخطوة تاريخ احتياطية دايمًا قدام المستخدم */
    function armSentinel() { try { history.pushState({ rv: "back" }, ""); } catch (e) { /* */ } }
    armSentinel();
    global.addEventListener("popstate", function () {
      if (handleBack()) { armSentinel(); return; }
      if (exitArmed) return;      /* الضغطة التانية: المتصفح بيخرج من التطبيق */
      armExit();
    });
    global.__armSentinel = armSentinel;
  }

  function showPage(p) {
    UI.page = p;
    var pages = document.querySelectorAll(".page");
    for (var i = 0; i < pages.length; i++) pages[i].classList.toggle("active", pages[i].id === "page-" + p);
    var nb = document.querySelectorAll(".navbtn");
    for (var j = 0; j < nb.length; j++) nb[j].classList.toggle("active", nb[j].getAttribute("data-page") === p);
    var appEl = $("app"); if (appEl) appEl.classList.toggle("home-bg", p === "home");
    window.scrollTo(0, 0);
    pfScrollUntil = 0;
    renderCurrentPage();
  }

  function setTabs(boxId, attr, val) {
    var t = document.querySelectorAll("#" + boxId + " .tab");
    for (var i = 0; i < t.length; i++) t[i].classList.toggle("active", t[i].getAttribute(attr) === val);
  }

  function renderTop() {
    if (!S) return;
    setAvatarEl($("avatar-top"), S.me);
    var pill = $("session-mode-pill");
    if (pill) { var isG = !!(UI.isGuest || (UI.googleUser && UI.googleUser.isAnonymous)); pill.textContent = isG ? "زائر" : "عضو"; pill.classList.toggle("guest", isG); }
    var unread = (S.notifs || []).filter(function (n) { return n && !n.read; }).length;
    var b = $("notif-badge");
    if (b) { b.textContent = unread; b.classList.toggle("hidden", !unread); }
    var mb = $("msg-badge"), tot = 0;
    Object.keys(S.unread || {}).forEach(function (k) { tot += Number(S.unread[k]) || 0; });
    try { tot += sysUnread(); } catch (e) { /* */ }
    if (mb) { mb.textContent = tot; mb.classList.toggle("hidden", !tot); }
    var fb = $("friends-badge");
    if (fb) { fb.textContent = (S.requests || []).length; fb.classList.toggle("hidden", !(S.requests || []).length); }
  }

  function roomCardHTML(r) {
    return '<div class="room-sq" data-room="' + esc(r.id) + '">' + roomSqMediaHTML(r, count(r)) +
      '<div class="room-sq-name">' + esc(r.name || "\u063a\u0631\u0641\u0629") + "</div></div>";
  }
  function bindRoomCards(box) {
    var cs = box.querySelectorAll("[data-room]");
    for (var i = 0; i < cs.length; i++) cs[i].onclick = function () { openRoom(this.getAttribute("data-room")); };
  }
  function fillRooms(boxId, list) {
    var box = $(boxId);
    if (!box) return;
    box.innerHTML = list.length ? list.map(roomCardHTML).join("") : '<div class="gift-showcase-empty">\u0644\u0627 \u062a\u0648\u062c\u062f \u063a\u0631\u0641 \u062d\u0627\u0644\u064a\u0627\u064b</div>';
    bindRoomCards(box);
  }

  var bannerTimer = null;
  function renderHomeBanners() {
    var box = $("top-banners");
    if (!box) return;
    var list = ((S && S.banners) || []).map(function (b) {
      if (typeof b === "string") return { img: b, link: "", title: "" };
      return { img: b.image || b.img || b.url || "", link: b.link || b.href || "", title: b.title || "" };
    }).filter(function (b) { return /^https?:\/\//i.test(b.img) || /^data:image\//i.test(b.img); });
    if (bannerTimer) { clearInterval(bannerTimer); bannerTimer = null; }
    if (!list.length) { box.classList.add("hidden"); box.innerHTML = ""; return; }
    box.classList.remove("hidden");
    box.innerHTML = '<div class="tb-track">' + list.map(function (b, i) {
      return '<div class="tb-slide" data-i="' + i + '"><img src="' + esc(b.img) + '" alt="' + esc(b.title) + '" /></div>';
    }).join("") + '</div>' +
      (list.length > 1 ? '<div class="tb-dots">' + list.map(function (_, i) { return "<i" + (i === 0 ? ' class="on"' : "") + "></i>"; }).join("") + "</div>" : "");
    var track = box.querySelector(".tb-track"), dots = box.querySelectorAll(".tb-dots i");
    function sign() { return global.getComputedStyle(track).direction === "rtl" ? -1 : 1; }
    function cur() { return Math.max(0, Math.min(list.length - 1, Math.round(Math.abs(track.scrollLeft) / ((track.clientWidth + 10) || 1)))); }
    track.onscroll = function () { var c = cur(); for (var k = 0; k < dots.length; k++) dots[k].classList.toggle("on", k === c); };
    track.onclick = function (e) {
      var sl = e.target.closest(".tb-slide"); if (!sl) return;
      var b = list[Number(sl.getAttribute("data-i"))];
      if (b && /^https?:\/\//i.test(b.link)) global.open(b.link, "_blank", "noopener");
    };
    if (list.length > 1) bannerTimer = setInterval(function () {
      var n = (cur() + 1) % list.length;
      try { track.scrollTo({ left: sign() * n * (track.clientWidth + 10), behavior: "smooth" }); } catch (e) { /* */ }
    }, 4500);
  }

  function renderHome() {
    if (!S) return;
    var q = (UI.query || "").trim().toLowerCase();
    var list = (S.rooms || []).filter(function (r) { return !r.priv; });
    if (q) list = list.filter(function (r) { return String(r.name || "").toLowerCase().indexOf(q) >= 0 || String(r.id).toLowerCase().indexOf(q) >= 0; });
    if (UI.filter === "popular") list = list.slice().sort(function (a, b) { return count(b) - count(a); });
    else if (UI.filter === "new") list = list.slice().sort(function (a, b) { return (b.created || b.t || 0) - (a.created || a.t || 0); });
    else if (UI.filter === "friends") list = list.filter(function (r) { return isFriendWith(r.owner) || getRoomParticipantIds(r).some(isFriendWith); });
    else if (UI.filter === "vip") list = list.filter(function (r) { return r.vip || r.cat === "vip"; });
    else if (UI.filter === "games") list = list.filter(function (r) { return r.cat === "games"; });
    renderFlagStrip(list);
    if (UI.country) list = list.filter(function (r) { return roomCountryCode(r) === UI.country; });
    var fi = $("home-flag-info");
    if (fi) {
      if (UI.country) { fi.style.display = ""; fi.innerHTML = "<span>" + flagEmoji(UI.country) + " غرف " + esc(countryName(UI.country)) + " <b>" + list.length + "</b></span><button type='button' id='hf-clear'>✕ عرض الكل</button>"; var hc = $("hf-clear"); if (hc) hc.onclick = function () { UI.country = ""; renderHome(); }; }
      else fi.style.display = "none";
    }
    fillRooms("home-rooms", list);
    if (UI.country && !list.length) { var hr = $("home-rooms"); if (hr) hr.innerHTML = "<div class='hf-empty'><div>" + flagEmoji(UI.country) + "</div>مفيش غرف من " + esc(countryName(UI.country)) + " دلوقتي</div>"; }
    updateMyRoomCard();
    renderHomeBanners();
  }

  /* شريط الأعلام: بيعرض الدول اللي فيها غرف (بعددها) ثم الدول الشائعة، والضغط على علم بيفلتر الغرف */
  var FLAG_DEFAULTS = ["EG", "SA", "IQ", "JO", "KW", "AE", "QA", "BH", "OM", "LB", "SY", "PS", "MA", "DZ", "TN", "LY", "SD", "YE"];
  function renderFlagStrip(list) {
    var box = $("home-flags"); if (!box) return;
    var cnt = {};
    (S.rooms || []).forEach(function (r) { if (r.priv) return; var c = roomCountryCode(r); if (c && c !== "WW") cnt[c] = (cnt[c] || 0) + 1; });
    var codes = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; });
    FLAG_DEFAULTS.forEach(function (c) { if (codes.indexOf(c) < 0) codes.push(c); });
    if (UI.country && codes.indexOf(UI.country) < 0) codes.unshift(UI.country);
    var total = 0; Object.keys(cnt).forEach(function (k) { total += cnt[k]; });
    var h = "<button type='button' class='hf-chip hf-all" + (!UI.country ? " on" : "") + "' data-cc=''><span class='hf-fl'>🌍</span><span class='hf-n'>" + total + "</span></button>";
    codes.forEach(function (c) {
      h += "<button type='button' class='hf-chip" + (UI.country === c ? " on" : "") + (cnt[c] ? "" : " dim") + "' data-cc='" + c + "' title='" + esc(countryName(c)) + "'><span class='hf-fl'>" + flagEmoji(c) + "</span>" + (cnt[c] ? "<span class='hf-n'>" + cnt[c] + "</span>" : "") + "</button>";
    });
    var sc = box.scrollLeft; box.innerHTML = h; box.scrollLeft = sc;
    if (!box._hf) {
      box._hf = 1;
      box.addEventListener("click", function (e) {
        var b = e.target.closest(".hf-chip"); if (!b) return;
        var c = b.getAttribute("data-cc") || "";
        UI.country = (UI.country === c) ? "" : c;
        renderHome();
      });
    }
  }

  function renderRooms() {
    if (!S) return;
    var me = S.me.id;
    var list = (S.rooms || []).filter(function (r) {
      return UI.rfilter === "mine" ? (r.owner === me || (r.mods || []).indexOf(me) >= 0) : !r.priv;
    });
    fillRooms("rooms-list", list);
    updateMyRoomCard();
  }

  function personRow(id, extra) {
    var u = resolveLiveUser(id);
    return '<div class="glass" data-user="' + esc(id) + '" style="display:flex;align-items:center;gap:10px;padding:10px;margin-bottom:8px;cursor:pointer">' +
      avatarHTML(u, "") + '<div style="flex:1;min-width:0"><b>' + esc(u.name) + '</b><div class="meta">' + (extra || "") + "</div></div></div>";
  }
  function relId(x) { return x && typeof x === "object" ? x.id || x.uid : x; }

  function renderFriends() {
    if (!S) return;
    var box = $("friends-list"); if (!box) return;
    $("find-box").classList.toggle("hidden", UI.ftab !== "find");
    var ids = [];
    if (UI.ftab === "friends") ids = (S.friends || []).map(relId);
    else if (UI.ftab === "requests") ids = (S.requests || []).map(relId);
    else if (UI.ftab === "sent") ids = (S.sentReq || []).map(relId);
    else {
      var q = (UI.findQ || "").trim().toLowerCase();
      var all = Object.keys(cloud.usersMap || {}).filter(function (k) { return k !== S.me.id; });
      ids = q ? all.filter(function (k) { var u = resolveLiveUser(k); return String(u.name || "").toLowerCase().indexOf(q) >= 0 || String(u.specialId || "") === q; }).slice(0, 30) : [];
    }
    $("req-count").textContent = (S.requests || []).length ? "(" + S.requests.length + ")" : "";
    $("sent-count").textContent = (S.sentReq || []).length ? "(" + S.sentReq.length + ")" : "";
    box.innerHTML = ids.length ? ids.map(function (id) { return personRow(id, ""); }).join("") : '<div class="gift-showcase-empty">\u0644\u0627 \u064a\u0648\u062c\u062f \u0634\u064a\u0621 \u0647\u0646\u0627 \u0628\u0639\u062f</div>';
    var rows = box.querySelectorAll("[data-user]");
    for (var i = 0; i < rows.length; i++) rows[i].onclick = function () {
      var id = this.getAttribute("data-user");
      if (isFriendWith(id)) openDM(id); else showUserSheet(id);
    };
  }


  /* ===== الملف الشخصي لأي مستخدم + حائط الهدايا ===== */
/* ===== 🏅 REAL VOICE badges: وكلاء الشحن + مستوى الثروة + الجاذبية (SVG/CSS بدون صور) ===== */
var RVB = (function () {
  var uid = 0;
  var CSS = ".rvb{--a:#1d4ed8;--b:#0b1f5c;--c:#7dd3fc;--t:#fff;display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 11px 0 4px;border-radius:999px;font:800 12px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;letter-spacing:.2px;color:var(--t);background:linear-gradient(135deg,var(--a),var(--b));border:1.5px solid var(--c);box-shadow:0 2px 8px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.45);position:relative;overflow:hidden;white-space:nowrap;direction:ltr;vertical-align:middle;text-shadow:0 1px 2px rgba(0,0,0,.45)}" +
    ".rvb svg{width:19px;height:19px;flex:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.55))}" +
    ".rvb:after{content:'';position:absolute;top:0;bottom:0;left:0;width:38%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.6),transparent);transform:translateX(-130%);animation:rvbShine 3.4s ease-in-out infinite}" +
    "@keyframes rvbShine{0%{transform:translateX(-130%)}55%,100%{transform:translateX(330%)}}" +
    ".rvb.ag{height:27px;padding:0 13px 0 5px;font-size:12.5px}.rvb.ag svg{width:22px;height:22px}" +
    ".rvb.lv,.rvb.ch{height:23px;padding:0 10px 0 3px;font-size:12.5px}" +
    ".pf2 .pf2-b.rvh,.up-badges .rvh{background:none!important;box-shadow:none!important;padding:0!important;border:0!important}" +
    ".rvb-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}";
  function ensure() {
    try {
      if (document.getElementById("rvb-css")) return;
      var s = document.createElement("style"); s.id = "rvb-css"; s.textContent = CSS; document.head.appendChild(s);
    } catch (e) { /* */ }
  }
  function g(id, c1, c2) { return "<linearGradient id='" + id + "' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='" + c1 + "'/><stop offset='1' stop-color='" + c2 + "'/></linearGradient>"; }
  /* أيقونات 24x24 */
  function icoCoin() { var i = "rc" + (++uid); return "<svg viewBox='0 0 24 24'><defs>" + g(i, "#fff3a3", "#f59e0b") + "</defs><circle cx='12' cy='12' r='10.5' fill='url(#" + i + ")' stroke='#b45309' stroke-width='1.2'/><circle cx='12' cy='12' r='7.4' fill='none' stroke='#b45309' stroke-width='1' opacity='.7'/><path d='M12 6.6v10.8M14.6 9.2c-.5-.9-1.5-1.3-2.6-1.3-1.5 0-2.6.8-2.6 2 0 2.8 5.4 1.3 5.4 4.1 0 1.2-1.2 2-2.8 2-1.2 0-2.3-.5-2.8-1.5' fill='none' stroke='#92400e' stroke-width='1.5' stroke-linecap='round'/></svg>"; }
  function icoShieldCoin() { var i = "rs" + (++uid); return "<svg viewBox='0 0 24 24'><defs>" + g(i, "#fde68a", "#d97706") + "</defs><path d='M12 1.8l8.6 3v6.2c0 5.2-3.6 9.3-8.6 11.2C7 20.3 3.4 16.2 3.4 11V4.8z' fill='url(#" + i + ")' stroke='#92400e' stroke-width='1.2'/><path d='M12 6l1.7 3.5 3.8.5-2.8 2.6.7 3.8L12 14.6 8.6 16.4l.7-3.8-2.8-2.6 3.8-.5z' fill='#fff7d6' stroke='#b45309' stroke-width='.8'/></svg>"; }
  function icoCrown() { var i = "rk" + (++uid); return "<svg viewBox='0 0 24 24'><defs>" + g(i, "#fff3a3", "#eab308") + "</defs><path d='M2.5 8l4.6 4 4.9-7 4.9 7 4.6-4-1.8 11H4.3z' fill='url(#" + i + ")' stroke='#a16207' stroke-width='1.2' stroke-linejoin='round'/><circle cx='12' cy='4.6' r='1.5' fill='#fff7d6' stroke='#a16207' stroke-width='.8'/><circle cx='2.5' cy='8' r='1.3' fill='#fff7d6' stroke='#a16207' stroke-width='.8'/><circle cx='21.5' cy='8' r='1.3' fill='#fff7d6' stroke='#a16207' stroke-width='.8'/></svg>"; }
  function icoGem(c1, c2) { var i = "rg" + (++uid); return "<svg viewBox='0 0 24 24'><defs>" + g(i, c1, c2) + "</defs><path d='M6.5 3h11l4.5 6L12 22 2 9z' fill='url(#" + i + ")' stroke='rgba(255,255,255,.85)' stroke-width='1.1' stroke-linejoin='round'/><path d='M2 9h20M9 3l-2 6 5 13M15 3l2 6-5 13' fill='none' stroke='rgba(255,255,255,.7)' stroke-width='.8'/></svg>"; }
  function icoFlame() { var i = "rf" + (++uid); return "<svg viewBox='0 0 24 24'><defs>" + g(i, "#fde047", "#dc2626") + "</defs><path d='M12 1.5c.6 3.3 3.2 4.8 4.9 7.4 2.2 3.3 1.5 8.1-1.7 10.7-2 1.6-5 1.8-7.2.4-3-1.9-3.7-6-1.5-9 .5 1.5 1.3 2.3 2.2 2.6C8.3 9.2 9.7 4.7 12 1.5z' fill='url(#" + i + ")' stroke='#7f1d1d' stroke-width='1'/><path d='M12 12.5c1.7 1.6 2.4 3 1.6 4.6-.8 1.5-3.2 1.5-3.9 0-.6-1.3.1-2.6 1.1-3.5.2.7.6 1 1.2 1 0-.7 0-1.4 0-2.1z' fill='#fff7c2'/></svg>"; }
  function icoShield(c1, c2, gem) { var i = "rv" + (++uid); return "<svg viewBox='0 0 24 24'><defs>" + g(i, c1, c2) + "</defs><path d='M12 1.6l8.8 3.2v6.4c0 5.3-3.7 9.4-8.8 11.2-5.1-1.8-8.8-5.9-8.8-11.2V4.8z' fill='url(#" + i + ")' stroke='rgba(255,255,255,.9)' stroke-width='1.3'/><path d='M12 5.2l5.6 2v3.9c0 3.4-2.3 6.1-5.6 7.4-3.3-1.3-5.6-4-5.6-7.4V7.2z' fill='rgba(0,0,0,.28)'/><path d='M12 7.8l2.4 3.4L12 15.6 9.6 11.2z' fill='" + gem + "' stroke='rgba(255,255,255,.9)' stroke-width='.7'/></svg>"; }
  function icoHeart(c1, c2) { var i = "rh" + (++uid); return "<svg viewBox='0 0 24 24'><defs>" + g(i, c1, c2) + "</defs><path d='M12 21.5C5 16.4 2 12.9 2 8.9 2 6 4.2 3.8 7 3.8c1.9 0 3.7 1 5 2.8 1.3-1.8 3.1-2.8 5-2.8 2.8 0 5 2.2 5 5.1 0 4-3 7.5-10 12.6z' fill='url(#" + i + ")' stroke='rgba(255,255,255,.9)' stroke-width='1.3'/><path d='M7 8.2c.4-1.1 1.3-1.7 2.3-1.7' fill='none' stroke='rgba(255,255,255,.85)' stroke-width='1.4' stroke-linecap='round'/></svg>"; }
  function pill(cls, vars, icon, text) {
    var st = ""; for (var k in vars) st += "--" + k + ":" + vars[k] + ";";
    return "<span class='rvb " + cls + "' style='" + st + "'>" + icon + "<span>" + text + "</span></span>";
  }
  /* 5 أشكال لوكيل الشحن/بايع العملات */
  var AGENTS = [
    { key: "seller", name: "Coins Seller" },
    { key: "agent", name: "Charge Agent" },
    { key: "royal", name: "Royal Agent" },
    { key: "diamond", name: "Diamond Agent" },
    { key: "legend", name: "Legend Agent" }
  ];
  function agent(key) {
    ensure();
    switch (key) {
      case "agent": return pill("ag", { a: "#fde68a", b: "#d97706", c: "#fff3a3", t: "#3b2200" }, icoShieldCoin(), "Charge Agent");
      case "royal": return pill("ag", { a: "#7e22ce", b: "#2e0a55", c: "#f5d060", t: "#fff" }, icoCrown(), "Royal Agent");
      case "diamond": return pill("ag", { a: "#22d3ee", b: "#0b4f7a", c: "#e0f9ff", t: "#fff" }, icoGem("#ffffff", "#38bdf8"), "Diamond Agent");
      case "legend": return pill("ag", { a: "#dc2626", b: "#1a0505", c: "#fbbf24", t: "#ffe9a8" }, icoFlame(), "Legend Agent");
      default: return pill("ag", { a: "#2563eb", b: "#0b1f5c", c: "#7dd3fc", t: "#fff" }, icoCoin(), "Coins Seller");
    }
  }
  function admin() { ensure(); return pill("ag", { a: "#3b82f6", b: "#1e3a8a", c: "#bfdbfe", t: "#fff" }, icoShield("#60a5fa", "#1d4ed8", "#e0f2fe"), "Admin"); }
  /* مستوى الثروة: درع بجوهرة، اللون يتغير حسب المدى */
  var LV = [[95, "#fff1a8", "#f59e0b", "#e11d48", "#ffd7e0"], [80, "#fb7185", "#9f1239", "#ef4444", "#ffe4e6"], [60, "#c084fc", "#581c87", "#a855f7", "#f3e8ff"],
    [45, "#60a5fa", "#1e3a8a", "#38bdf8", "#e0f2fe"], [30, "#34d399", "#065f46", "#10b981", "#d1fae5"], [20, "#fde047", "#a16207", "#f59e0b", "#fef9c3"],
    [10, "#e5e7eb", "#6b7280", "#9ca3af", "#ffffff"], [0, "#f0a35e", "#7a3f12", "#cd7f32", "#ffedd5"]];
  function tier(list, n) { for (var i = 0; i < list.length; i++) if (n >= list[i][0]) return list[i]; return list[list.length - 1]; }
  function level(n) {
    ensure(); n = Math.max(0, Math.floor(Number(n) || 0)); var t = tier(LV, n);
    return pill("lv", { a: t[3], b: t[2], c: t[1], t: "#fff" }, icoShield(t[1], t[2], t[4]), n);
  }
  /* الجاذبية: قلب بجوهرة */
  var CH = [[80, "#fff1a8", "#f59e0b", "#fbbf24"], [60, "#f0abfc", "#a21caf", "#d946ef"], [40, "#fb7185", "#be123c", "#e11d48"], [20, "#f9a8d4", "#be185d", "#ec4899"], [0, "#fbcfe8", "#db2777", "#f472b6"]];
  function charm(n) {
    ensure(); n = Math.max(0, Math.floor(Number(n) || 0)); var t = tier(CH, n);
    return pill("ch", { a: t[3], b: t[2], c: t[1], t: "#fff" }, icoHeart(t[1], t[2]), n);
  }
  return { agent: agent, admin: admin, level: level, charm: charm, AGENTS: AGENTS, ensure: ensure };
})();
function agentBadgeOf(id) { try { return ((cloud && cloud.agentBadges) || {})[id] || ""; } catch (e) { return ""; } }

  function ensureUserPageStyle() {
    if ($("up-style")) return;
    var st = document.createElement("style"); st.id = "up-style";
    st.textContent =
      "#up-page{position:fixed;inset:0;z-index:245;background:var(--bg,#070910);color:var(--text,#fff);display:none;flex-direction:column;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:calc(24px + var(--safe-bot,0px))}" +
      "#up-page.open{display:flex}" +
      ".up-hero{position:relative;padding:calc(14px + var(--safe-top,0px)) 16px 18px;background:linear-gradient(160deg,var(--brand,#7c3aed),var(--brand-2,#db2777));background-size:cover;background-position:center}" +
      ".up-hero::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.55));pointer-events:none}" +
      ".up-hero>*{position:relative;z-index:1}" +
      ".up-bar{display:flex;align-items:center;justify-content:space-between}" +
      ".up-x{width:38px;height:38px;border-radius:50%;border:0;background:rgba(0,0,0,.35);color:#fff;font-size:18px;font-weight:800}" +
      ".up-who{display:flex;align-items:center;gap:14px;margin-top:14px}" +
      ".up-who .avatar{width:84px;height:84px;border-radius:50%;font-size:26px;flex:0 0 auto}" +
      ".up-nm{font-size:21px;font-weight:900;display:flex;align-items:center;gap:6px;flex-wrap:wrap}" +
      ".up-id{display:inline-flex;align-items:center;gap:5px;margin-top:6px;border:0;border-radius:999px;padding:4px 10px;background:rgba(0,0,0,.35);color:#fff;font:inherit;font-size:12.5px;font-weight:700}" +
      ".up-badges{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}" +
      ".up-b{border-radius:999px;padding:4px 10px;font-size:12px;font-weight:800;background:rgba(255,255,255,.2);color:#fff;backdrop-filter:blur(4px)}" +
      ".up-b.ad{background:#2563eb}.up-b.vip{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#3b2300}.up-b.vf{background:#10b981}" +
      ".up-bio{margin:14px 16px 0;font-size:14px;line-height:1.7;color:var(--muted,#9aa3b5)}" +
      ".up-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 16px 0}" +
      ".up-st{border-radius:14px;background:var(--card-2,#192034);border:1px solid var(--line,rgba(255,255,255,.08));padding:11px 4px;text-align:center}" +
      ".up-st b{display:block;font-size:18px}.up-st span{font-size:12px;color:var(--muted,#9aa3b5)}" +
      ".up-wal{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 16px 0}" +
      ".up-wc{border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:4px;font-weight:800}" +
      ".up-wc b{font-size:26px}.up-wc span{font-size:13px;opacity:.85}" +
      ".up-wc.c{background:linear-gradient(135deg,#fde68a,#f59e0b);color:#3b2300}.up-wc.d{background:linear-gradient(135deg,#a7f3d0,#38bdf8);color:#04283a}" +
      ".up-act{display:flex;gap:8px;margin:14px 16px 0}" +
      ".up-act button{flex:1;border:0;border-radius:14px;padding:12px 6px;font:inherit;font-size:14px;font-weight:800;color:#fff;background:var(--card-2,#192034)}" +
      ".up-act button.pri{background:linear-gradient(135deg,var(--brand,#7c3aed),var(--brand-2,#db2777))}" +
      ".up-sec{display:flex;align-items:center;justify-content:space-between;margin:20px 16px 10px}" +
      ".up-sec h3{margin:0;font-size:17px}.up-cnt{border-radius:999px;padding:3px 10px;font-size:12px;font-weight:800;background:rgba(251,191,36,.18);color:#fbbf24}" +
      ".up-wall{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 12px}" +
      ".up-g{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 4px 8px;border-radius:14px;background:var(--card-2,#192034);border:1px solid var(--line,rgba(255,255,255,.08));text-align:center}" +
      ".up-g .q{position:absolute;top:5px;left:5px;border-radius:999px;padding:1px 7px;font-size:11px;font-weight:900;background:#ef4444;color:#fff}" +
      ".up-g .e{height:54px;display:flex;align-items:center;justify-content:center;font-size:38px;line-height:1}.up-g .e img{max-width:58px;max-height:54px;object-fit:contain}" +
      ".up-g .n{font-size:12px;font-weight:700;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".up-empty{grid-column:1/-1;text-align:center;color:var(--muted,#9aa3b5);padding:30px 0;font-size:14px}";
    document.head.appendChild(st);
  }

  function getGiftWallItems(u) {
    var rg = u && u.receivedGifts && typeof u.receivedGifts === "object" ? u.receivedGifts : {}, maps = getGiftMaps();
    return Object.keys(rg).map(function (k) {
      var v = rg[k], isObj = v && typeof v === "object";
      var cnt = isObj ? Number(v.count || v.qty || v.n || 0) : Number(v || 0);
      var g = maps.byId[k] || maps.byEmoji[k] || (isObj ? v : null) || {};
      return { e: g.e || g.emoji || "🎁", n: g.n || g.name || "", image: g.image || "", c: cnt, p: Number(g.p) || 0 };
    }).filter(function (x) { return x.c > 0; }).sort(function (a, b) { return (b.p * b.c) - (a.p * a.c) || b.c - a.c; });
  }

  function closeUserProfile() {
    var pg = $("up-page"); if (pg) pg.classList.remove("open");
    UI.upId = null; if (UI.upTimer) { clearInterval(UI.upTimer); UI.upTimer = null; }
  }

  /* ===== بروفايل المستخدم — تصميم بنفسجي 3D + تتبع الغرفة ===== */
  function pvShort(n) {
    n = Number(n) || 0;
    if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, "") + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return String(Math.floor(n));
  }
  function roomOfUser(id) {
    var l = (S && S.rooms) || [];
    for (var i = 0; i < l.length; i++) if (inRoom(l[i], id)) return l[i];
    return null;
  }
  function pvRoomChip(id, u) {
    var r = roomOfUser(id);
    if (!r) return "";
    var fem = u && u.gender === "\u0623\u0646\u062b\u0649";
    var thumb = r.roomPhoto ? "<img src='" + esc(r.roomPhoto) + "' alt=''>" : "<span>\ud83c\udf99\ufe0f</span>";
    var priv = !!r.priv;
    return "<button type='button' class='pv-room' id='pv-room' data-rid='" + esc(r.id) + "'>" +
      "<span class='pv-room-th'>" + thumb + "</span>" +
      "<span class='pv-room-tx'><b>" + (priv ? "\u063a\u0631\u0641\u0629 \u062e\u0627\u0635\u0629" : esc(r.name || "REAL VOICE")) + "</b>" +
      "<small>" + (fem ? "\u0647\u064a \u0641\u064a \u0627\u0644\u063a\u0631\u0641\u0629" : "\u0647\u0648 \u0641\u064a \u0627\u0644\u063a\u0631\u0641\u0629") + " \u2022 \u0627\u0636\u063a\u0637 \u0644\u0644\u0627\u0646\u0636\u0645\u0627\u0645</small></span>" +
      "<span class='pv-eq'><i></i><i></i><i></i></span></button>";
  }
  function pvUpdateRoomChip() {
    var id = UI.upId, pg = $("up-page"); if (!id || !pg || !pg.classList.contains("open")) return;
    var box = $("pv-room-box"); if (!box) return;
    var html = pvRoomChip(id, resolveLiveUser(id));
    if (box.__h !== html) { box.innerHTML = html; box.__h = html; pvBindRoom(); }
  }
  function pvBindRoom() {
    var b = $("pv-room"); if (!b) return;
    b.onclick = function () {
      var rid = b.getAttribute("data-rid"), r = getRoom(rid); if (!r) return;
      if (r.priv && !isRoomModOrOwner(r, S.me.id)) { toast("\u0647\u0630\u0647 \u063a\u0631\u0641\u0629 \u062e\u0627\u0635\u0629"); return; }
      closeUserProfile(); openRoom(rid);
    };
  }
  function ensurePvStyle() {
    if ($("pv-style")) return;
    var st = document.createElement("style"); st.id = "pv-style";
    st.textContent = [
      "#up-page{background:#0b0519!important;padding-bottom:0!important}",
      ".pv-hero{position:relative;height:52vh;min-height:360px;max-height:520px;background:linear-gradient(160deg,#5b21b6,#2e1065 60%,#0b0519);background-size:cover;background-position:center top;flex:0 0 auto}",
      ".pv-hero::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,6,50,.35) 0%,rgba(20,6,50,0) 30%,rgba(20,6,50,.15) 55%,rgba(14,6,36,.92) 100%);pointer-events:none}",
      ".pv-hero>*{position:absolute;z-index:2}",
      ".pv-top{left:0;right:0;top:calc(10px + var(--safe-top,0px));display:flex;justify-content:space-between;padding:0 12px}",
      ".pv-ib{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.28);background:rgba(40,16,90,.55);backdrop-filter:blur(8px);color:#fff;font-size:18px;font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.35)}",
      "#pv-room-box{left:0;top:30%;max-width:78%}",
      ".pv-room{display:flex;align-items:center;gap:9px;border:0;color:#fff;font:inherit;padding:7px 12px 7px 8px;border-radius:0 999px 999px 0;background:linear-gradient(135deg,rgba(124,58,237,.92),rgba(59,18,140,.92));box-shadow:0 8px 22px rgba(80,30,200,.55),inset 0 1px 0 rgba(255,255,255,.4);backdrop-filter:blur(6px);animation:pvSlide .45s ease-out}",
      "@keyframes pvSlide{from{transform:translateX(-60%);opacity:0}to{transform:none;opacity:1}}",
      ".pv-room-th{width:40px;height:40px;border-radius:12px;overflow:hidden;flex:0 0 auto;background:#1e0b4a;display:flex;align-items:center;justify-content:center;border:1.5px solid rgba(255,255,255,.55)}",
      ".pv-room-th img{width:100%;height:100%;object-fit:cover}",
      ".pv-room-tx{display:flex;flex-direction:column;text-align:right;min-width:0}.pv-room-tx b{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}.pv-room-tx small{font-size:10.5px;opacity:.85}",
      ".pv-eq{display:flex;align-items:flex-end;gap:2px;height:16px}.pv-eq i{width:3px;background:#a5f3fc;border-radius:2px;animation:pvEq .8s ease-in-out infinite}.pv-eq i:nth-child(1){height:60%}.pv-eq i:nth-child(2){height:100%;animation-delay:.2s}.pv-eq i:nth-child(3){height:45%;animation-delay:.4s}",
      "@keyframes pvEq{0%,100%{transform:scaleY(.4)}50%{transform:scaleY(1)}}",
      ".pv-av{right:18px;top:36%}",
      ".pv-av .avatar{width:96px!important;height:96px!important;min-width:96px!important;border-radius:50%!important;border:3px solid #fff!important;box-shadow:0 0 0 3px #8b5cf6,0 10px 26px rgba(124,58,237,.7),0 0 30px rgba(168,85,247,.6)!important;overflow:visible}",
      ".pv-av .avatar>.avatar-photo{width:100%;height:100%;border-radius:50%;object-fit:cover}",
      ".pv-on{position:absolute;left:4px;bottom:4px;width:18px;height:18px;border-radius:50%;background:#22c55e;border:3px solid #fff;box-shadow:0 0 10px #22c55e;z-index:7}.pv-on.off{background:#94a3b8;box-shadow:none}",
      ".pv-info{right:16px;left:16px;bottom:14px;text-align:right}",
      ".pv-nm{font-size:25px;font-weight:900;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.7);line-height:1.2;word-break:break-word}",
      ".pv-row{display:flex;align-items:center;gap:7px;justify-content:flex-start;flex-wrap:wrap;margin-top:8px;direction:rtl}",
      ".pv-pill{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:800;color:#fff;background:rgba(255,255,255,.18);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.22)}",
      ".pv-pill.f{background:linear-gradient(135deg,#ec4899,#f472b6)}.pv-pill.m{background:linear-gradient(135deg,#3b82f6,#60a5fa)}",
      ".pv-id{border:0;font:inherit;cursor:pointer;background:rgba(0,0,0,.35)}",
      ".pv-lv{display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap;direction:rtl}.pv-lv .rvb{transform:scale(.9);transform-origin:right center}",
      ".pv-sheet{position:relative;z-index:3;margin-top:-22px;border-radius:28px 28px 0 0;padding:16px 14px calc(104px + var(--safe-bot,0px));background:linear-gradient(180deg,#2b1166 0%,#170a3a 38%,#0b0519 100%);border-top:1.5px solid rgba(196,160,255,.55);box-shadow:0 -10px 34px rgba(124,58,237,.45)}",
      ".pv-stats{display:grid;grid-template-columns:repeat(4,1fr);border-radius:20px;padding:12px 4px;background:linear-gradient(160deg,rgba(139,92,246,.5),rgba(76,29,149,.55));border:1px solid rgba(196,160,255,.45);box-shadow:0 10px 22px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.35),inset 0 -8px 16px rgba(30,8,80,.5)}",
      ".pv-st{text-align:center;border-left:1px solid rgba(255,255,255,.14)}.pv-st:last-child{border-left:0}.pv-st b{display:block;color:#fff;font-size:20px;font-weight:900;text-shadow:0 2px 6px rgba(0,0,0,.45)}.pv-st span{font-size:11.5px;color:#d8c8ff}",
      ".pv-bio{margin:14px 4px 0;font-size:13.5px;line-height:1.7;color:#cdbdf2;text-align:right}",
      ".pv-cards{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px;perspective:700px}",
      ".pv-card{position:relative;height:92px;border-radius:18px;padding:10px 12px;overflow:hidden;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;color:#fff;transform:rotateX(5deg);box-shadow:0 14px 22px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.45),inset 0 -10px 18px rgba(0,0,0,.3);border:1.5px solid rgba(255,255,255,.35)}",
      ".pv-card.vip{background:linear-gradient(135deg,#7e22ce,#3b0764 70%,#a855f7)}.pv-card.rich{background:linear-gradient(135deg,#2563eb,#1e3a8a 70%,#60a5fa)}",
      ".pv-card::before{content:'';position:absolute;left:8px;top:50%;transform:translateY(-50%);font-size:50px;line-height:1;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))}",
      ".pv-card.vip::before{content:'\\1F451'}.pv-card.rich::before{content:'\\1F48E'}",
      ".pv-card::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.25) 48%,transparent 62%);transform:translateX(-120%);animation:pvShine 4s ease-in-out infinite}",
      "@keyframes pvShine{0%{transform:translateX(-120%)}50%,100%{transform:translateX(120%)}}",
      ".pv-card small{font-size:12.5px;font-weight:800;color:#f3e8ff}.pv-card b{font-size:30px;font-weight:900;line-height:1.1;text-shadow:0 3px 8px rgba(0,0,0,.5)}",
      ".pv-h{display:flex;justify-content:space-between;align-items:center;margin:20px 4px 10px;color:#fff;font-size:16px;font-weight:900}.pv-h span{font-size:12px;font-weight:700;color:#c4b5fd}",
      ".pv-hon{display:flex;gap:8px;flex-wrap:wrap;direction:rtl;margin:0 4px}",
      ".pv-hb{display:flex;align-items:center;justify-content:center;min-width:38px;height:38px;padding:0 8px;border-radius:12px;font-size:12px;font-weight:800;color:#fff;background:linear-gradient(160deg,rgba(139,92,246,.6),rgba(59,18,140,.7));border:1px solid rgba(196,160,255,.5);box-shadow:0 5px 10px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.4)}",
      ".pv-car{display:flex;align-items:center;gap:12px;margin:0 4px;padding:10px;border-radius:18px;background:linear-gradient(160deg,rgba(139,92,246,.35),rgba(30,8,80,.6));border:1px solid rgba(196,160,255,.35);box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}",
      ".pv-car img{width:112px;height:72px;object-fit:cover;border-radius:12px;box-shadow:0 8px 16px rgba(0,0,0,.45)}.pv-car b{color:#fff;font-size:14px}",
      ".pv-empty{text-align:center;color:#a99bd0;padding:18px 0;font-size:13px}",
      ".pv-wall{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}",
      "#up-page .up-g{background:linear-gradient(160deg,rgba(139,92,246,.35),rgba(30,8,80,.6));border:1px solid rgba(196,160,255,.3)}#up-page .up-g .n{color:#ede9fe}",
      ".pv-bar{position:fixed;left:0;right:0;bottom:0;z-index:5;display:flex;gap:10px;padding:12px 14px calc(14px + var(--safe-bot,0px));background:linear-gradient(180deg,rgba(11,5,25,0),rgba(11,5,25,.96) 40%)}",
      ".pv-btn{flex:1;height:52px;border:0;border-radius:26px;font:inherit;font-size:16px;font-weight:900;display:flex;align-items:center;justify-content:center;gap:8px;color:#fff;box-shadow:0 10px 20px rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.4),inset 0 -5px 10px rgba(0,0,0,.25);transition:transform .12s}.pv-btn:active{transform:translateY(2px) scale(.98)}",
      ".pv-btn.fol{background:linear-gradient(135deg,#a855f7,#6d28d9)}.pv-btn.fol.on{background:linear-gradient(135deg,#475569,#1e293b)}.pv-btn.msg{background:linear-gradient(135deg,#c4b5fd,#8b5cf6);color:#2e1065}.pv-btn.gift{background:linear-gradient(135deg,#f472b6,#a855f7)}"
    ].join("");
    document.head.appendChild(st);
  }

  function openUserProfile(id) {
    if (!S || !S.me || !id) return;
    ensureUserPageStyle(); ensurePvStyle(); try { RVB.ensure(); } catch (e) { /* */ }
    var pg = $("up-page");
    if (!pg) { pg = document.createElement("div"); pg.id = "up-page"; document.body.appendChild(pg); }
    var me = S.me.id, mine = id === me, u = resolveLiveUser(id), r = UI.roomId ? getRoom(UI.roomId) : null;
    UI.upId = id;
    var img = /^(https?:|data:image\/)/.test(String(u.coverPhoto || "")) ? u.coverPhoto : (/^(https?:|data:image\/)/.test(String(u.photo || "")) ? u.photo : "");
    var cov = img ? " style='background-image:url(\"" + esc(img) + "\")'" : "";
    var lvl = computeLevelFromXp(u.xp || 0), ch = getCharmLevel(u.charm || 0), vip = getEffectiveVip(u);
    var agb = agentBadgeOf(id), fem = u.gender === "\u0623\u0646\u062b\u0649";
    var hon = "";
    if (agb) hon += "<span class='pv-hb'>" + RVB.agent(agb) + "</span>";
    if (u.isAdmin) hon += "<span class='pv-hb'>" + RVB.admin() + "</span>";
    if (u.verified) hon += "<span class='pv-hb'>\u2705 \u0645\u0648\u062b\u0642</span>";
    if (vip) hon += "<span class='pv-hb'>\ud83d\udc51 VIP" + vip + "</span>";
    hon += "<span class='pv-hb'>" + RVB.level(lvl) + "</span><span class='pv-hb'>" + RVB.charm(ch) + "</span>";
    var items = getGiftWallItems(u), total = 0; items.forEach(function (x) { total += x.c; });
    var canGift = !!(r && inRoom(r, id) && (mine || !isBlockedEitherWay(id)));
    var ae = u.activeEntrance && typeof u.activeEntrance === "object" ? u.activeEntrance : null;
    var following = !mine && isFollowingUser(id);
    var genderPill = (u.gender || u.age) ? "<span class='pv-pill " + (fem ? "f" : "m") + "'>" + (u.age ? esc(u.age) + " " : "") + (fem ? "\u2640" : "\u2642") + "</span>" : "";
    var html =
      "<div class='pv-hero'" + cov + ">" +
        "<div class='pv-top'><button type='button' class='pv-ib' id='up-close'>\u2192</button><button type='button' class='pv-ib' id='up-more'>\u22ee</button></div>" +
        "<div id='pv-room-box'></div>" +
        "<div class='pv-av'>" + avatarHTML(u, "") + "<span class='pv-on" + (u.online ? "" : " off") + "'></span></div>" +
        "<div class='pv-info'><div class='pv-nm'>" + esc(u.name) + (mine ? " <small style='font-size:13px;opacity:.8'>(\u0623\u0646\u0627)</small>" : "") + "</div>" +
          "<div class='pv-row'>" + genderPill + "<button type='button' class='pv-pill pv-id' id='up-copy'>ID " + esc(u.specialId || "\u2014") + " \ud83d\udccb</button></div>" +
        "</div>" +
      "</div>" +
      "<div class='pv-sheet'>" +
        "<div class='pv-stats'>" +
          "<div class='pv-st'><b id='pv-fc'>" + Number(u.followersCount || 0) + "</b><span>\u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0648\u0646</span></div>" +
          "<div class='pv-st'><b>" + Number(u.followingCount || 0) + "</b><span>\u0645\u062a\u0627\u0628\u0639\u0648\u0646</span></div>" +
          "<div class='pv-st'><b>" + pvShort(u.charm || 0) + "</b><span>\u0627\u0644\u062c\u0627\u0630\u0628\u064a\u0629</span></div>" +
          "<div class='pv-st'><b>" + Number(u.friendsCount || 0) + "</b><span>\u0627\u0644\u0623\u0635\u062f\u0642\u0627\u0621</span></div>" +
        "</div>" +
        "<div class='pv-bio'>" + (u.bio ? esc(u.bio) : "\u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645 \u063a\u0627\u0645\u0636 \u0648 \u0644\u0645 \u064a\u0643\u062a\u0628 \u0627\u064a \u062a\u0628\u064a\u0627\u0646\u0627\u062a.") + "</div>" +
        "<div class='pv-cards'>" +
          "<div class='pv-card vip'><small>\u0645\u0633\u062a\u0648\u0649 VIP</small><b>LV." + vip + "</b></div>" +
          "<div class='pv-card rich'><small>\u0645\u0633\u062a\u0648\u0649 \u0627\u0644\u062b\u0631\u0648\u0629</small><b>LV." + lvl + "</b></div>" +
        "</div>" +
        (mine ? "<div class='up-wal'><div class='up-wc c'><span>\ud83e\ude99 \u0639\u0645\u0644\u0627\u062a\u064a</span><b>" + fmtCoins(getTotalSpendableCoins()) + "</b></div><div class='up-wc d'><span>\ud83d\udc8e \u0627\u0644\u0645\u0627\u0633\u0627\u062a</span><b>" + fmtCoins(Math.floor(Number(S.me.diamonds || 0))) + "</b></div></div>" : "") +
        "<div class='pv-h'>\u0634\u0631\u0641</div><div class='pv-hon'>" + hon + "</div>" +
        "<div class='pv-h'>\u0627\u0644\u0633\u064a\u0627\u0631\u0629</div>" +
        (ae && (ae.imageUrl || ae.name) ? "<div class='pv-car'>" + (ae.imageUrl ? "<img src='" + esc(ae.imageUrl) + "' alt=''>" : "") + "<b>" + esc(ae.name || "\u062f\u062e\u0648\u0644\u064a\u0629") + "</b></div>" : "<div class='pv-empty'>\u0644\u0627 \u062a\u0648\u062c\u062f \u0633\u064a\u0627\u0631\u0629 \u0645\u0641\u0639\u0651\u0644\u0629</div>") +
        "<div class='pv-h'>\ud83c\udf81 \u062d\u0627\u0626\u0637 \u0627\u0644\u0647\u062f\u0627\u064a\u0627<span>" + total + " \u0647\u062f\u064a\u0629</span></div>" +
        "<div class='pv-wall'>" + (items.length ? items.map(function (x) {
          return "<div class='up-g'><span class='q'>x" + x.c + "</span><div class='e'>" + (x.image ? "<img src='" + esc(x.image) + "' alt=''>" : esc(x.e)) + "</div><div class='n'>" + esc(x.n) + "</div></div>";
        }).join("") : "<div class='pv-empty' style='grid-column:1/-1'>" + (mine ? "\u0644\u0645 \u062a\u0633\u062a\u0644\u0645 \u0647\u062f\u0627\u064a\u0627 \u0628\u0639\u062f" : "\u0644\u0645 \u064a\u0633\u062a\u0644\u0645 \u0647\u062f\u0627\u064a\u0627 \u0628\u0639\u062f") + "</div>") + "</div>" +
      "</div>" +
      "<div class='pv-bar'>" +
        (mine ? (canGift ? "<button type='button' class='pv-btn gift' id='up-gift'>\ud83c\udf81 \u0647\u062f\u064a\u0629 \u0644\u0646\u0641\u0633\u064a</button>" : "") :
          "<button type='button' class='pv-btn fol" + (following ? " on" : "") + "' id='up-follow'>" + (following ? "\u062a\u062a\u0627\u0628\u0639\u0647 \u2713" : "\u0645\u062a\u0627\u0628\u0639\u0629 +") + "</button>" +
          "<button type='button' class='pv-btn msg' id='up-dm'>\ud83d\udcac \u0631\u0633\u0627\u0644\u0629</button>" +
          (canGift ? "<button type='button' class='pv-btn gift' id='up-gift' style='flex:0 0 56px'>\ud83c\udf81</button>" : "")) +
      "</div>";
    pg.innerHTML = html; pg.scrollTop = 0; pg.classList.add("open");
    var bx = $("pv-room-box"); if (bx) { var ch0 = pvRoomChip(id, u); bx.innerHTML = ch0; bx.__h = ch0; pvBindRoom(); }
    if (UI.upTimer) clearInterval(UI.upTimer);
    UI.upTimer = setInterval(pvUpdateRoomChip, 3000);

    function h(bid, fn) { var el = $(bid); if (el) el.onclick = fn; }
    h("up-close", closeUserProfile);
    h("up-copy", function () { try { navigator.clipboard.writeText(String(u.specialId || "")); toast("\u062a\u0645 \u0646\u0633\u062e \u0627\u0644\u0640 ID"); } catch (e) { /* */ } });
    h("up-gift", function () { UI.giftTarget = id; setTimeout(giftSheet, 30); });
    h("up-dm", function () { closeUserProfile(); openDM(id); });
    h("up-more", function () { showUserSheet(id); });
    h("up-follow", async function () {
      var btn = this, was = isFollowingUser(id);
      btn.disabled = true;
      try { await toggleFollowUser(id); } catch (e) { /* */ }
      btn.disabled = false;
      var now2 = isFollowingUser(id);
      btn.classList.toggle("on", now2); btn.textContent = now2 ? "\u062a\u062a\u0627\u0628\u0639\u0647 \u2713" : "\u0645\u062a\u0627\u0628\u0639\u0629 +";
      var fc = $("pv-fc"); if (fc && now2 !== was) fc.textContent = Math.max(0, Number(fc.textContent || 0) + (now2 ? 1 : -1));
    });
  }

  /* تصميم الـ ID (إطار ملكي) — بيظهر لكل المستخدمين في حسابي وفي بروفايل الغرفة */
  var ID_FRAME_URL = "https://res.cloudinary.com/plxoihz0/image/upload/v1796013486/royal-frame-512.png";
  function idFrameHTML(btnId, specialId) {
    return "<button type='button' class='idf' id='" + btnId + "' title='نسخ ID'><img class='idf-img' src='" + ID_FRAME_URL + "' alt='' onerror=\"this.style.display='none';this.parentNode.classList.add('noimg')\">" +
      "<span class='idf-tx'>ID: " + esc(specialId || "—") + " 📋</span></button>";
  }
  function showUserSheet(id, seatIdx) {
    var u = resolveLiveUser(id), me = S.me.id, r = UI.roomId ? getRoom(UI.roomId) : null;
    var mine = id === me, mod = !!(r && isRoomModOrOwner(r, me));
    var si = r ? (seatIdx != null ? seatIdx : seatIndexOf(r, id)) : -1;
    var seat = r && si >= 0 ? r.seats[si] : null;
    var lvl = computeLevelFromXp(u.xp), ch = getCharmLevel(u.charm), vip = getEffectiveVip(u);
    var rel = mine ? null : getRelationshipStatus(id);
    var blockedByThem = !!(rel && rel.state === "blocked_by_them"), blockedByMe = !!(rel && rel.state === "blocked_by_me");
    var canMod = !!(r && mod && !mine && id !== r.owner);
    var isOwnerU = !!(r && r.owner === id), isModU = !!(r && !isOwnerU && Array.isArray(r.mods) && r.mods.indexOf(id) >= 0);
    function circ(bid, ico, label, cls) { return "<button id='" + bid + "' type='button' class='rpf-circ " + (cls || "") + "'><i>" + ico + "</i><span>" + label + "</span></button>"; }
    function chip(bid, ico, label, cls) { return "<button id='" + bid + "' type='button' class='rpf-chip " + (cls || "") + "'>" + ico + " " + label + "</button>"; }
    var canInteract = !mine && !blockedByMe && !blockedByThem;
    /* الصف الأساسي (من اليمين لليسار): @ ، محادثة/صديق ، هدية ، متابعة */
    var actions = "";
    if (r && !mine && inRoom(r, id)) actions += circ("us-mention", "@", "@Ta", "c-at");
    if (canInteract) {
      if (rel.state === "friends") actions += circ("us-dm", "💬", "محادثة", "c-chat");
      else if (rel.state === "request_sent") actions += circ("us-cancelreq", "⏳", "إلغاء الطلب", "c-chat");
      else if (rel.state === "request_received") actions += circ("us-accept", "✅", "قبول", "c-ok") + circ("us-reject", "✖️", "رفض", "c-no");
      else actions += circ("us-addfriend", "➕", "إضافة", "c-chat");
    }
    if (r && (mine || (!blockedByMe && !blockedByThem)) && (mine || inRoom(r, id))) actions += circ("us-gift", "🎁", "هدية", "c-gift");
    if (canInteract) actions += "<button id='us-follow' type='button' class='rpf-follow" + (rel.following ? " on" : "") + "'>" + (rel.following ? "✓ تتابعه" : "+ متابعة") + "</button>";
    else if (mine && seat) actions += "<button id='us-leave' type='button' class='rpf-follow'>⬇️ نزول من المايك</button>";
    /* الإجراءات الثانوية */
    var sec = "";
    if (!UI.upId) sec += chip("us-profile", "👤", "الملف الشخصي");
    if (canInteract && rel.state === "friends") sec += chip("us-unfriend", "💔", "إزالة صديق");
    if (canMod && seat) sec += chip("us-mute", seat.muted ? "🔊" : "🔇", seat.muted ? "فك الكتم" : "كتم") + chip("us-kick", "⬇️", "إنزال");
    if (canMod) sec += chip("us-ban", "⛔", "حظر من الغرفة", "danger");
    if (!mine) {
      if (blockedByMe) sec += chip("us-unblk", "🔓", "إلغاء الحظر");
      else if (!blockedByThem) sec += chip("us-blk", "🚫", "حظر", "danger");
    }
    var roleChips = (isOwnerU ? "<span class='rpf-role o'>👑 مالك الغرفة</span>" : "") + (isModU ? "<span class='rpf-role m'>🛡️ مشرف</span>" : "") + (seat ? "<span class='rpf-role s'>🎙️ على المقعد " + (si + 1) + "</span>" : "") + (agentBadgeOf(id) ? RVB.agent(agentBadgeOf(id)) : "") + RVB.level(lvl) + RVB.charm(ch);
    openSheet("<div class='rpf'>" +
      "<div class='rpf-hero'>" +
        (!mine ? "<button id='us-report' type='button' class='rpf-report'>🚩 إبلاغ</button>" : "") +
        "<div class='rpf-av'>" + avatarHTML(u, "lg") + "</div>" +
        "<div class='rpf-name'>" + esc(u.name) + (mine ? " <small>(أنا)</small>" : "") + "</div>" +
        idFrameHTML("us-copy", u.specialId) +
        (roleChips ? "<div class='rpf-roles'>" + roleChips + "</div>" : "") +
      "</div>" +
      "<div class='rpf-stats'>" +
        "<div class='rpf-stat s1'><b>" + lvl + "</b><span>⭐ المستوى</span></div>" +
        "<div class='rpf-stat s2'><b>" + ch + "</b><span>💎 الجاذبية</span></div>" +
        "<div class='rpf-stat s3'><b>" + (vip ? vip : "—") + "</b><span>👑 VIP</span></div>" +
      "</div>" +
      (u.bio ? "<div class='rpf-bio'>" + esc(u.bio) + "</div>" : "") +
      (sec ? "<div class='rpf-sec'>" + sec + "</div>" : "") +
      (actions ? "<div class='rpf-actions'>" + actions + "</div>" : "") +
    "</div>");
    $("sheet").classList.add("prof-sheet");
    function h(bid, fn) { var el = $(bid); if (el) el.onclick = fn; }
    h("us-mention", function () { closeSheet(); var d = $("room-dock-input"), inp = $("room-input"); if (!d || !inp) return; d.style.display = "flex"; inp.value = "@" + (u.name || "") + " " + inp.value; setTimeout(function () { inp.focus(); }, 60); });
    h("us-copy", function () { try { navigator.clipboard.writeText(String(u.specialId || "")); toast("تم نسخ الـ ID"); } catch (e) { /* */ } });
    h("us-profile", function () { closeSheet(); setTimeout(function () { openUserProfile(id); }, 40); });
    h("us-gift", function () { UI.giftTarget = id; closeSheet(); setTimeout(giftSheet, 60); });
    h("us-dm", function () { closeSheet(); openDM(id); });
    h("us-unfriend", function () { if (global.confirm("إزالة " + u.name + " من الأصدقاء؟")) { closeSheet(); removeFriend(id); } });
    h("us-cancelreq", function () { closeSheet(); cancelFriendRequest(id); });
    h("us-accept", function () { closeSheet(); acceptFriendRequest(id); });
    h("us-reject", function () { closeSheet(); rejectFriendRequest(id); });
    h("us-addfriend", function () { closeSheet(); sendFriendRequest(id); });
    h("us-follow", function () { closeSheet(); toggleFollowUser(id); });
    h("us-leave", function () { closeSheet(); leaveSeat(); });
    h("us-mute", function () { closeSheet(); roomRef(r.id).child("seats/" + si + "/muted").set(!seat.muted); });
    h("us-kick", function () { closeSheet(); roomRef(r.id).child("seats/" + si).update({ uid: null, muted: false }).then(function () { roomRef(r.id).child("seats/" + si + "/selfMuted").set(null).catch(function () { /* */ }); }); });
    h("us-ban", function () {
      if (!global.confirm("حظر " + u.name + " من هذه الغرفة؟")) return;
      closeSheet();
      if (!ensureCloudReadyForWrite()) return;
      var ups = {};
      ups["rooms/" + r.id + "/bans/" + id] = true;
      ups["rooms/" + r.id + "/listeners/" + id] = null;
      if (si >= 0) { ups["rooms/" + r.id + "/seats/" + si + "/uid"] = null; ups["rooms/" + r.id + "/seats/" + si + "/muted"] = false; }
      cloud.db.ref().update(ups).then(function () { toast("تم حظر المستخدم من الغرفة"); }).catch(function () { toast("تعذر تنفيذ الحظر"); });
    });
    h("us-report", function () {
      var reason = global.prompt("سبب البلاغ:", "مخالفة قواعد الغرفة");
      if (reason === null) return;
      closeSheet(); submitUserReport(id, reason);
    });
    h("us-blk", function () { confirmBlockUserSheet(id, renderCurrentPage); });
    h("us-unblk", function () { confirmUnblockUserSheet(id, renderCurrentPage); });
  }

  /* ===== 🔔 إشعارات النظام (شحن / ترحيب / تنبيهات من الإدارة) ===== */
  var SYS = { mine: {}, bc: {}, welcomed: false };
  var SYS_ICON = { topup: "💰", welcome: "👋", alert: "⚠️", info: "🔔" };
  function sysSeenKey() { return "rv_sys_seen_" + (S && S.me ? S.me.id : ""); }
  function sysSeen() { try { return Number(global.localStorage.getItem(sysSeenKey())) || 0; } catch (e) { return 0; } }
  function sysList() {
    var out = [];
    [SYS.mine, SYS.bc].forEach(function (m, i) {
      Object.keys(m || {}).forEach(function (k) {
        var v = m[k]; if (!v || typeof v !== "object" || !(v.title || v.body)) return;
        out.push({ id: (i ? "b_" : "m_") + k, title: String(v.title || ""), body: String(v.body || ""), type: String(v.type || "info"), t: Number(v.createdAt) || 0 });
      });
    });
    out.sort(function (a, b) { return b.t - a.t; });
    return out;
  }
  function sysUnread() { var s = sysSeen(); return sysList().filter(function (x) { return x.t > s; }).length; }
  function sysTime(ts) {
    if (!ts) return "";
    try { return new Date(ts).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; }
  }
  function sysRefreshUi() {
    try { renderTop(); } catch (e) { /* */ }
    try { if (UI.page === "messages") renderMessages(); } catch (e) { /* */ }
    try { if ($("sys-page")) sysRenderPage(); } catch (e) { /* */ }
  }
  function sysMaybeWelcome() {
    if (SYS.welcomed || !cloud.on || !cloud.db || UI.isGuest || !S || !S.me) return;
    var w = S.appSettings && S.appSettings.welcomeMessage;
    if (!w || !w.enabled || !(w.title || w.body)) return;
    SYS.welcomed = true;
    if (SYS.mine && SYS.mine.welcome) return;
    cloud.db.ref("systemMessages/" + S.me.id + "/welcome").set({ title: String(w.title || "أهلاً بيك 👋").slice(0, 80), body: String(w.body || "").slice(0, 500), type: "welcome", createdAt: Date.now() }).catch(function () { /* */ });
  }
  function sysAttach(myId) {
    onDb("sys_mine", cloud.db.ref("systemMessages/" + myId), "value", function (snap) { SYS.mine = snap.val() || {}; sysMaybeWelcome(); sysRefreshUi(); }, function () { /* */ });
    onDb("sys_bc", cloud.db.ref("systemBroadcast").orderByChild("createdAt").limitToLast(30), "value", function (snap) { SYS.bc = snap.val() || {}; sysRefreshUi(); }, function () { /* */ });
  }
  function sysRenderPage() {
    var pg = $("sys-page"); if (!pg) return;
    var list = sysList(), seen = pg.getAttribute("data-seen") ? Number(pg.getAttribute("data-seen")) : 0;
    pg.querySelector(".sysp-body").innerHTML = list.length ? list.map(function (m) {
      return '<div class="sysp-msg' + (m.t > seen ? " new" : "") + ' t-' + esc(m.type) + '"><div class="sysp-ic">' + (SYS_ICON[m.type] || "🔔") + '</div><div class="sysp-main"><div class="sysp-h"><b>' + esc(m.title) + '</b><span>' + esc(sysTime(m.t)) + '</span></div><div class="sysp-t">' + esc(m.body) + '</div></div></div>';
    }).join("") : '<div class="sysp-empty">لا توجد إشعارات حتى الآن</div>';
  }
  function sysOpenPage() {
    var old = $("sys-page"); if (old) old.remove();
    var pg = document.createElement("div"); pg.id = "sys-page"; pg.setAttribute("data-seen", String(sysSeen()));
    pg.innerHTML = '<div class="sysp-top"><button type="button" class="sysp-back" aria-label="رجوع">›</button><div class="sysp-title">🔔 إشعارات النظام</div></div><div class="sysp-body"></div>';
    document.body.appendChild(pg);
    pg.querySelector(".sysp-back").onclick = function () { pg.remove(); };
    sysRenderPage();
    var newest = sysList()[0]; if (newest) { try { global.localStorage.setItem(sysSeenKey(), String(Math.max(newest.t, Date.now() - 1000))); } catch (e) { /* */ } }
    renderTop(); if (UI.page === "messages") renderMessages();
  }

  function renderMessages() {
    var box = $("dm-list"); if (!box || !S) return;
    var ids = Object.keys(S.dms || {}).filter(function (k) { return (S.dms[k] || []).length && !isBlockedEitherWay(k); });
    ids.sort(function (a, b) { var x = S.dms[a], y = S.dms[b]; return (y[y.length - 1].t || 0) - (x[x.length - 1].t || 0); });
    var sl = sysList(), su = sysUnread(), top = sl[0];
    var sysCard = '<div class="glass sys-card" id="sys-open"><div class="sys-ic">🔔</div><div style="flex:1;min-width:0"><b>إشعارات النظام</b><div class="meta">' +
      (top ? esc(String(top.title || top.body).slice(0, 44)) : "لا توجد إشعارات بعد") + '</div></div><div class="sys-side">' + (top ? '<span class="sys-time">' + esc(sysTime(top.t)) + '</span>' : "") + (su ? '<span class="sys-dot">' + su + '</span>' : "") + '</div></div>';
    box.innerHTML = sysCard + (ids.length ? ids.map(function (id) {
      var m = S.dms[id][S.dms[id].length - 1], n = S.unread[id] || 0;
      return personRow(id, esc(String(m.text || "📷").slice(0, 40)) + (n ? " 🔴 " + n : ""));
    }).join("") : '<div class="gift-showcase-empty">لا توجد رسائل بعد</div>');
    var so = $("sys-open"); if (so) so.onclick = sysOpenPage;
    var rows = box.querySelectorAll("[data-user]");
    for (var i = 0; i < rows.length; i++) rows[i].onclick = function () { openDM(this.getAttribute("data-user")); };
  }

  /* ===== شحن العملات + تحويل الماسات + متجر الإطارات ===== */
  var DEFAULT_PAY_NUMBER = "01044049390";
  var DEFAULT_TOPUP_PACKAGES = [
    { id: "p50", coins: 50000, price: 50 }, { id: "p100", coins: 100000, price: 100 },
    { id: "p250", coins: 250000, price: 250 }, { id: "p500", coins: 500000, price: 500 },
    { id: "p1000", coins: 1000000, price: 1000 }, { id: "p2500", coins: 2500000, price: 2500 }
  ];
  function topupPackages() {
    var v = S && S.appSettings && S.appSettings.topupPackages;
    var arr = Array.isArray(v) ? v : (v && typeof v === "object" ? Object.keys(v).map(function (k) { return v[k]; }) : []);
    arr = arr.filter(function (p) { return p && Number(p.coins) > 0 && Number(p.price) > 0; })
      .map(function (p, i) { return { id: String(p.id || ("p" + i)), coins: Math.floor(Number(p.coins)), price: Number(p.price) }; });
    return arr.length ? arr : DEFAULT_TOPUP_PACKAGES;
  }
  function payNumber() { return String((S && S.appSettings && S.appSettings.payNumber) || DEFAULT_PAY_NUMBER); }
  function compressImageFile(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error("read")); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error("img")); };
        img.onload = function () {
          var sc = Math.min(1, 1000 / Math.max(img.width, img.height));
          var cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(img.width * sc)); cv.height = Math.max(1, Math.round(img.height * sc));
          cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
          var q = 0.7, out = cv.toDataURL("image/jpeg", q);
          while (out.length > 600000 && q > 0.3) { q -= 0.1; out = cv.toDataURL("image/jpeg", q); }
          resolve(out);
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function topupStatusText(s) { return s === "approved" ? "✅ تم الشحن" : s === "rejected" ? "❌ مرفوض" : "⏳ قيد المراجعة"; }
  function openTopupSheet() {
    if (UI.isGuest || !S || !S.me) { toast("سجّل الدخول بحسابك أولاً"); return; }
    var pk = topupPackages(), tops = S.topups || {};
    var hist = Object.keys(tops).map(function (id) { return tops[id]; }).sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); }).slice(0, 5);
    openSheet('<h3>💳 شحن العملات</h3><div class="meta">اختر الباقة، حوّل المبلغ، وارفع صورة التحويل</div>' +
      '<div class="tp-grid">' + pk.map(function (p) {
        return '<button type="button" class="tp-pkg" data-pkg="' + esc(p.id) + '"><span class="tp-coins">🪙 ' + fmtCoins(p.coins) + '</span><span class="tp-price">' + esc(p.price) + ' جنيه</span></button>';
      }).join("") + '</div>' +
      (hist.length ? '<div class="meta" style="margin-top:10px">آخر طلباتك</div>' + hist.map(function (t) {
        return '<div class="tp-hist"><span>🪙 ' + fmtCoins(t.coins) + ' — ' + esc(t.price) + ' جنيه</span><b>' + topupStatusText(t.status) + '</b></div>';
      }).join("") : ""));
    var btns = $("sheet").querySelectorAll(".tp-pkg");
    for (var i = 0; i < btns.length; i++) btns[i].onclick = function () {
      var id = this.getAttribute("data-pkg"), p = pk.filter(function (x) { return x.id === id; })[0];
      if (p) openTopupConfirm(p);
    };
  }
  function openTopupConfirm(p) {
    var num = payNumber();
    openSheet('<h3>💳 باقة ' + fmtCoins(p.coins) + ' 🪙</h3>' +
      '<div class="glass" style="padding:12px;text-align:center;margin:8px 0">' +
      '<div>حوّل <b>' + esc(p.price) + ' جنيه</b> على الرقم</div>' +
      '<div class="tp-num">' + esc(num) + '</div>' +
      '<button class="btn sm ghost" id="tp-copy" type="button">📋 نسخ الرقم</button></div>' +
      '<div class="meta" style="margin-bottom:6px">بعد التحويل ارفع صورة (سكرين) التحويل ثم اضغط تأكيد</div>' +
      '<input type="file" id="tp-file" accept="image/*" />' +
      '<img id="tp-prev" class="hidden" alt="" style="max-width:100%;max-height:200px;margin:8px auto;display:block;border-radius:10px" />' +
      '<button class="btn block" id="tp-send" type="button">✅ تأكيد التحويل</button>' +
      '<button class="btn ghost block" id="tp-back" type="button" style="margin-top:6px">رجوع</button>');
    var file = null;
    $("tp-copy").onclick = function () {
      try { navigator.clipboard.writeText(num).then(function () { toast("تم نسخ الرقم"); }, function () { toast(num); }); } catch (e) { toast(num); }
    };
    $("tp-back").onclick = openTopupSheet;
    $("tp-file").onchange = function () {
      file = this.files && this.files[0] || null;
      var pv = $("tp-prev");
      if (file) { pv.src = URL.createObjectURL(file); pv.classList.remove("hidden"); } else pv.classList.add("hidden");
    };
    $("tp-send").onclick = async function () {
      if (!file) { toast("ارفع صورة التحويل أولاً"); return; }
      var btn = this; btn.disabled = true; btn.textContent = "جاري الإرسال...";
      try {
        var shot = await compressImageFile(file);
        var res = await callEconomyApi("topupRequest", { packageId: p.id, screenshot: shot });
        if (res && res.ok) { toast("تم إرسال الطلب ✅ هيتم مراجعته وشحن رصيدك"); closeSheet(); return; }
        toast((res && res.error) || "تعذر إرسال الطلب");
      } catch (e) { toast("تعذر قراءة الصورة — جرّب صورة تانية"); }
      btn.disabled = false; btn.textContent = "✅ تأكيد التحويل";
    };
  }
  function openConvertSheet() {
    if (UI.isGuest || !S || !S.me) { toast("سجّل الدخول بحسابك أولاً"); return; }
    var diamonds = Math.max(0, Math.floor(Number(S.me.diamonds || 0)));
    var rate = Number(S.appSettings && S.appSettings.diamondToCoin);
    if (!Number.isFinite(rate) || rate <= 0) rate = 0.5;
    var presets = [800000, 4000000, 5600000, 8000000, 12000000, 16000000];
    function quote(n) { return Math.floor(n * rate); }
    openSheet('<h3>💎 تحويل الماسات إلى عملات</h3>' +
      '<div class="meta">رصيد الماسات: 💎 ' + fmtCoins(diamonds) + ' — كل ماسة = ' + rate + ' عملة</div>' +
      '<div class="exchange-options">' + presets.map(function (n) {
        return '<button type="button" class="exchange-option" data-exchange="' + n + '"><span>💎 ' + fmtCoins(n) + '</span><b>🪙 ' + fmtCoins(quote(n)) + '</b></button>';
      }).join("") + '</div>' +
      '<label class="meta" for="cv-amt">تخصيص عدد الماسات</label>' +
      '<input id="cv-amt" type="number" min="1" max="' + diamonds + '" inputmode="numeric" placeholder="اكتب عدد الماسات" style="width:100%;margin:8px 0" />' +
      '<div class="exchange-preview" id="cv-preview">ستحصل على 🪙 0</div>' +
      '<button class="btn block" id="cv-go" type="button">استبدل الآن</button>');
    function updatePreview() {
      var n = Math.floor(Number($("cv-amt").value) || 0);
      $("cv-preview").textContent = "ستحصل على 🪙 " + fmtCoins(quote(Math.max(0, n)));
    }
    $("cv-amt").oninput = updatePreview;
    var options = $("sheet").querySelectorAll("[data-exchange]");
    for (var i = 0; i < options.length; i++) options[i].onclick = function () {
      $("cv-amt").value = this.getAttribute("data-exchange"); updatePreview();
    };
    $("cv-go").onclick = async function () {
      var amount = Math.floor(Number($("cv-amt").value));
      if (!(amount > 0)) { toast("اكتب عدد الماسات"); return; }
      if (amount > diamonds) { toast("رصيد الماسات غير كافٍ"); return; }
      if (!(quote(amount) > 0)) { toast("المبلغ صغير جداً للتحويل"); return; }
      if (!global.confirm("تحويل " + fmtCoins(amount) + " ماسة إلى " + fmtCoins(quote(amount)) + " عملة؟")) return;
      var btn = this; btn.disabled = true;
      var res = await callEconomyApi("convertDiamonds", { amount: amount });
      btn.disabled = false;
      if (res && res.ok) {
        S.me.diamonds = Number(res.diamonds || 0);
        S.me.coins = Number(res.balance || 0);
        toast("تم التحويل بنجاح 🪙 " + fmtCoins(res.gained) + " عملة — تقدر تستخدمها في الغرف");
        closeSheet(); renderProfile(); renderTop();
      } else toast((res && res.error) || "تعذر التحويل");
    };
  }
  function renderFrameStore() {
    var box = $("pf-store-list"); if (!box || !S) return;
    var cat = S.frameCatalog || {};
    var list = Object.keys(cat).map(function (id) { var f = cat[id] || {}; return Object.assign({}, f, { id: id }); })
      .filter(function (f) { return f.forSale === true && f.active !== false && f.imageUrl; })
      .sort(function (a, b) { return Number(a.price || 0) - Number(b.price || 0); });
    if (!list.length) { box.innerHTML = '<div class="meta">المتجر فاضي حالياً — هتظهر الإطارات هنا قريباً 🛍️</div>'; return; }
    var owned = {}; getOwnedProfileFrames().forEach(function (f) { owned[f.id] = true; });
    box.innerHTML = list.map(function (f) {
      var has = !!owned[f.id], days = Number(f.days || 0);
      return '<div class="pf-frame-item"><div class="pf-frame-preview"><img src="' + esc(f.imageUrl) + '" alt="' + esc(f.name || "إطار") + '" loading="lazy"></div>' +
        '<div class="pf-frame-info"><b>' + esc(f.name || "إطار") + '</b><small>' + (days ? "مدة " + days + " يوم" : "دائم") + '</small><small>🪙 ' + fmtCoins(Number(f.price || 0)) + '</small></div>' +
        (has ? '<button class="btn sm ghost" type="button" disabled>✅ مملوك</button>'
             : '<button class="btn sm ok" type="button" data-buy-frame="' + esc(f.id) + '" data-price="' + esc(Number(f.price || 0)) + '" data-name="' + esc(f.name || "إطار") + '">شراء</button>') + '</div>';
    }).join("");
  }
  async function buyFrameAction(id, price, name) {
    if (UI.isGuest) { toast("سجّل الدخول بحسابك أولاً"); return; }
    if (!global.confirm("شراء «" + name + "» مقابل " + fmtCoins(price) + " عملة؟")) return;
    var res = await callEconomyApi("buyFrame", { frameId: id });
    if (res && res.ok) { toast("تم شراء الإطار 🎉 هتلاقيه في 🎒 الحقيبة"); renderProfile(); }
    else toast((res && res.error) || "تعذر شراء الإطار");
  }

  /* ===================================================================
   * 🚗 الدخوليات — المتجر + الحقيبة (نفس فكرة الإطارات)
   * - الكتالوج: app_settings/entrances/{id} = { name, imageUrl, soundUrl, durationSec, forSale, price, days, active }
   * - الشراء:  سيرفر الرصيد /buyEntrance بيخصم العملات ويكتب users/{uid}/entrances/{id}
   * - التفعيل: المستخدم يختار من الحقيبة → publicProfiles/{uid}/activeEntrance (عشان يشوفها كل اللي في الغرفة)
   * =================================================================== */
  function getEntranceCatalog() {
    var st = (S && S.appSettings) || {};
    return (st.entrances && typeof st.entrances === "object") ? st.entrances : {};
  }
  function getOwnedEntrances() {
    var raw = (S && S.me && S.me.entrances && typeof S.me.entrances === "object") ? S.me.entrances : {};
    var t = Date.now();
    return Object.keys(raw).map(function (k) { var e = raw[k] || {}; return Object.assign({}, e, { id: e.id || k }); })
      .filter(function (e) { return e.imageUrl && (!Number(e.expiresAt) || Number(e.expiresAt) > t); })
      .sort(function (a, b) { return Number(b.grantedAt || 0) - Number(a.grantedAt || 0); });
  }
  function entCardHTML(e, info, btns) {
    return '<div class="pf-frame-item pf-ent-item"><div class="pf-frame-preview"><img src="' + esc(e.imageUrl) + '" alt="' + esc(e.name || "دخولية") + '" loading="lazy"></div>' +
      '<div class="pf-frame-info"><b>' + esc(e.name || "دخولية") + '</b>' + info + '</div>' +
      '<div class="pf-ent-btns">' + btns + '</div></div>';
  }
  function renderEntranceStore() {
    var box = $("pf-entry-store-list"); if (!box || !S) return;
    var cat = getEntranceCatalog();
    var list = Object.keys(cat).map(function (id) { var e = cat[id] || {}; return Object.assign({}, e, { id: id }); })
      .filter(function (e) { return e.forSale === true && e.active !== false && efOkUrl(e.imageUrl); })
      .sort(function (a, b) { return (Number(a.order || 0) - Number(b.order || 0)) || (Number(a.price || 0) - Number(b.price || 0)); });
    if (!list.length) { box.innerHTML = '<div class="meta">لا توجد دخوليات في المتجر حالياً — هتظهر هنا قريباً 🚗</div>'; return; }
    var owned = {}; getOwnedEntrances().forEach(function (e) { owned[e.id] = true; });
    box.innerHTML = list.map(function (e) {
      var days = Number(e.days || 0), has = !!owned[e.id];
      var info = '<small>' + (days ? "مدة " + days + " يوم" : "دائمة") + (e.soundUrl ? " • 🔊 بصوت" : "") + '</small><small>🪙 ' + fmtCoins(Number(e.price || 0)) + '</small>';
      var btns = '<button class="btn sm ghost" type="button" data-ent-pv="' + esc(e.id) + '" data-ent-src="store">▶ معاينة</button>' +
        (has ? '<button class="btn sm ghost" type="button" disabled>✅ مملوكة</button>'
             : '<button class="btn sm ok" type="button" data-buy-ent="' + esc(e.id) + '" data-price="' + esc(Number(e.price || 0)) + '" data-name="' + esc(e.name || "دخولية") + '">شراء</button>');
      return entCardHTML(e, info, btns);
    }).join("");
  }
  async function buyEntranceAction(id, price, name) {
    if (UI.isGuest) { toast("سجّل الدخول بحسابك أولاً"); return; }
    if (!global.confirm("شراء دخولية «" + name + "» مقابل " + fmtCoins(price) + " عملة؟")) return;
    var res = await callEconomyApi("buyEntrance", { entranceId: id });
    if (res && res.ok) { toast("تم شراء الدخولية 🎉 هتلاقيها في 🎒 الحقيبة وتفعّلها وقت ما تحب"); renderProfile(); }
    else toast((res && res.error) || "تعذر شراء الدخولية");
  }
  function renderEntranceBag() {
    var box = $("pf-entries-list"); if (!box || !S || !S.me) return;
    var list = getOwnedEntrances();
    var active = S.me.activeEntrance || (cloud.usersMap[S.me.id] || {}).activeEntrance || null;
    if (!list.length) { box.innerHTML = '<div class="meta">ما عندكش دخوليات — اشتري من 🛍️ المتجر ← الدخولة 🚗</div>'; return; }
    box.innerHTML = list.map(function (e) {
      var isActive = !!(active && active.id === e.id);
      var exp = Number(e.expiresAt) ? 'ينتهي: ' + esc(new Date(Number(e.expiresAt)).toLocaleDateString("ar-EG")) : "بدون انتهاء";
      var info = '<small>' + exp + '</small><small>' + (isActive ? "✅ مفعّلة" : "⏸️ غير مفعّلة") + '</small>';
      var btns = '<button class="btn sm ghost" type="button" data-ent-pv="' + esc(e.id) + '" data-ent-src="bag">▶ معاينة</button>' +
        '<button class="btn sm ' + (isActive ? "ghost" : "ok") + '" type="button" data-ent-action="' + (isActive ? "off" : "on") + '" data-ent-id="' + esc(e.id) + '">' + (isActive ? "إيقاف ⏹" : "تفعيل 🚗") + '</button>';
      return entCardHTML(e, info, btns);
    }).join("");
  }
  async function setActiveEntrance(entId) {
    if (!S || !S.me || !cloud.on || !cloud.db || UI.isGuest) { toast("سجّل الدخول لاستخدام الحقيبة"); return; }
    var chosen = null;
    if (entId) {
      chosen = getOwnedEntrances().filter(function (e) { return e.id === entId; })[0];
      if (!chosen) { toast("الدخولية دي مش في حقيبتك أو انتهت صلاحيتها"); return; }
    }
    var active = chosen ? { id: chosen.id, name: chosen.name || "دخولية", imageUrl: chosen.imageUrl, soundUrl: chosen.soundUrl || "", durationSec: Number(chosen.durationSec || 5), expiresAt: Number(chosen.expiresAt || 0) } : null;
    if (active) { var cl = getEntranceCatalog()[chosen.id]; var dsp = efDisp(cl || chosen); ["mode", "opacity", "bgDim", "size", "side"].forEach(function (k) { if (dsp[k] != null) active[k] = dsp[k]; }); }
    var uid = S.me.id, updates = {};
    updates["publicProfiles/" + uid + "/activeEntrance"] = active;
    updates["users/" + uid + "/activeEntrance"] = active;
    try {
      await cloud.db.ref().update(updates);
      S.me.activeEntrance = active;
      cloud.usersMap[uid] = Object.assign({}, cloud.usersMap[uid] || {}, { activeEntrance: active });
      renderProfile();
      toast(active ? "تم تفعيل الدخولية 🚗 هتظهر لما تدخل أي غرفة" : "تم إيقاف الدخولية — هتظهر الدخولية الافتراضية");
    } catch (e) { toast("تعذر تحديث الدخولية، تحقق من قواعد Firebase"); }
  }
  function previewEntranceById(id, src) {
    var item = null;
    if (src === "bag") item = getOwnedEntrances().filter(function (e) { return e.id === id; })[0];
    else { var c = getEntranceCatalog()[id]; if (c) item = Object.assign({ id: id }, c); }
    if (!item || !efOkUrl(item.imageUrl)) { toast("تعذر عرض المعاينة"); return; }
    var live = getEntranceCatalog()[id]; if (live) item = Object.assign({}, item, efDisp(live));
    efPreview(efNorm(item));
  }

  function getOwnedProfileFrames() {
    var raw = S && S.me && S.me.profileFrames && typeof S.me.profileFrames === "object" ? S.me.profileFrames : {};
    var t = Date.now();
    var activeId = S && S.me && S.me.activeProfileFrame ? S.me.activeProfileFrame.id : null;
    var list = Object.keys(raw).map(function (id) { return raw[id] || {}; }).filter(function (f) {
      return !!(f.id && f.imageUrl && (!Number(f.expiresAt) || Number(f.expiresAt) > t));
    });
    /* دمج الإطارات المتكررة (نفس الصورة): نحتفظ بالمرتدى حالياً، وإلا الأطول مدة (0 = دائم) */
    var byImg = {};
    list.forEach(function (f) {
      var k = String(f.imageUrl), cur = byImg[k];
      var exp = Number(f.expiresAt) || Infinity, curExp = cur ? (Number(cur.expiresAt) || Infinity) : -1;
      if (!cur || f.id === activeId || (cur.id !== activeId && exp > curExp)) byImg[k] = f;
    });
    return Object.keys(byImg).map(function (k) { return byImg[k]; })
      .sort(function (a, b) { return Number(b.grantedAt || 0) - Number(a.grantedAt || 0); });
  }
  function renderProfileFramesBag() {
    var box = $("pf-frames-list"); if (!box || !S || !S.me) return;
    var frames = getOwnedProfileFrames();
    var active = S.me.activeProfileFrame || (cloud.usersMap[S.me.id] || {}).activeProfileFrame || null;
    if (!frames.length) { box.innerHTML = '<div class="meta">\u062d\u0642\u064a\u0628\u062a\u0643 \u0641\u0627\u0631\u063a\u0629 \u062d\u0627\u0644\u064a\u0627\u064b \u2014 \u0627\u0637\u0644\u0628 \u0645\u0646 \u0627\u0644\u0625\u062f\u0627\u0631\u0629 \u0625\u0631\u0633\u0627\u0644 \u0625\u0637\u0627\u0631 \u0644\u0643 \ud83c\udf81</div>'; return; }
    box.innerHTML = frames.map(function (f) {
      var isActive = !!(active && active.id === f.id);
      var expiry = Number(f.expiresAt) ? '\u064a\u0646\u062a\u0647\u064a: ' + esc(new Date(Number(f.expiresAt)).toLocaleDateString('ar-EG')) : '\u0628\u062f\u0648\u0646 \u0627\u0646\u062a\u0647\u0627\u0621';
      return '<div class="pf-frame-item"><div class="pf-frame-preview"><img src="' + esc(f.imageUrl) + '" alt="' + esc(f.name || '\u0625\u0637\u0627\u0631') + '" loading="lazy"></div>' +
        '<div class="pf-frame-info"><b>' + esc(f.name || '\u0625\u0637\u0627\u0631 \u0634\u062e\u0635\u064a') + '</b><small>' + expiry + '</small><small>' + (isActive ? '\u2705 \u0645\u0633\u062a\u062e\u062f\u0645 \u062d\u0627\u0644\u064a\u0627\u064b' : '\ud83d\udce6 \u062f\u0627\u062e\u0644 \u0627\u0644\u062d\u0642\u064a\u0628\u0629') + '</small></div>' +
        '<button class="btn sm ' + (isActive ? 'ghost' : 'ok') + '" type="button" data-frame-action="' + (isActive ? 'remove' : 'equip') + '" data-frame-id="' + esc(f.id) + '">' + (isActive ? '\u062e\u0644\u0639 \u2716' : '\u0644\u0628\u0633 \ud83d\udc51') + '</button></div>';
    }).join('');
  }
  async function setProfileFrame(frameId) {
    if (!S || !S.me || !cloud.on || !cloud.db || UI.isGuest) { toast('\u0633\u062c\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0644\u0627\u0633\u062a\u062e\u062f\u0627\u0645 \u0627\u0644\u062d\u0642\u064a\u0628\u0629'); return; }
    var frames = getOwnedProfileFrames(), chosen = frames.find(function (f) { return f.id === frameId; });
    if (frameId && !chosen) { toast('\u0647\u0630\u0627 \u0627\u0644\u0625\u0637\u0627\u0631 \u063a\u064a\u0631 \u0645\u0648\u062c\u0648\u062f \u0641\u064a \u062d\u0642\u064a\u0628\u062a\u0643 \u0623\u0648 \u0627\u0646\u062a\u0647\u062a \u0635\u0644\u0627\u062d\u064a\u062a\u0647'); return; }
    var active = chosen ? { id: chosen.id, name: chosen.name || '\u0625\u0637\u0627\u0631 \u0634\u062e\u0635\u064a', imageUrl: chosen.imageUrl, expiresAt: Number(chosen.expiresAt || 0) } : null;
    var uid = S.me.id, updates = {};
    updates['publicProfiles/' + uid + '/activeProfileFrame'] = active;
    updates['users/' + uid + '/activeProfileFrame'] = active;
    try {
      await cloud.db.ref().update(updates);
      S.me.activeProfileFrame = active;
      cloud.usersMap[uid] = Object.assign({}, cloud.usersMap[uid] || {}, { activeProfileFrame: active });
      renderProfile(); renderRoom(); toast(active ? '\u062a\u0645 \u062a\u0631\u0643\u064a\u0628 \u0627\u0644\u0625\u0637\u0627\u0631 \u062d\u0648\u0644 \u0635\u0648\u0631\u062a\u0643 \ud83d\udc51' : '\u062a\u0645\u062a \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0625\u0637\u0627\u0631');
    } catch (e) { toast('\u062a\u0639\u0630\u0631 \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0625\u0637\u0627\u0631\u060c \u062a\u062d\u0642\u0642 \u0645\u0646 \u0642\u0648\u0627\u0639\u062f Firebase'); }
  }

  /* يحفظ مكان التمرير حتى لا تقفز الصفحة لأعلى/لأسفل عند أي تحديث */
  var pfScrollUntil = 0, pfDeferTimer = null, pfScrollWired = false;
  function wireProfileScrollGuard() {
    if (pfScrollWired) return; pfScrollWired = true;
    var bump = function () { pfScrollUntil = Date.now() + 280; };
    window.addEventListener("scroll", bump, { passive: true });
    window.addEventListener("touchmove", bump, { passive: true });
    window.addEventListener("wheel", bump, { passive: true });
  }
  function renderProfile() {
    wireProfileScrollGuard();
    var nowT = Date.now();
    if (nowT < pfScrollUntil) {
      /* المستخدم بيسكرول: أجّل إعادة الرسم لحد ما يوقف عشان الصفحة ما تهنجش */
      if (pfDeferTimer) clearTimeout(pfDeferTimer);
      pfDeferTimer = setTimeout(function () { pfDeferTimer = null; renderProfile(); }, pfScrollUntil - nowT + 40);
      return;
    }
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    try { renderProfileInner(); } finally {
      var y2 = window.pageYOffset || document.documentElement.scrollTop || 0;
      if (Math.abs(y2 - y) > 1) window.scrollTo(0, y);
    }
  }
  function renderProfileHero(u) {
    function t(id, v) { var e = $(id); if (e) e.textContent = v; }
    t("pf-ach-vip", "VIP " + (getEffectiveVip(u) || 0)); t("pf-ach-wealth", "Lv." + computeLevelFromXp(u.xp || 0));
    t("pf-ach-charm", "Lv." + getCharmLevel(u.charm || 0)); t("pf-ach-ver", u.verified ? "✓" : "—");
  }
  function renderProfileInner() {
    if (!S) return;
    var u = resolveLiveUser(S.me.id);
    setAvatarEl($("pf-avatar"), u);
    $("pf-name").textContent = u.name || "\u0645\u0633\u062a\u062e\u062f\u0645";
    $("pf-id").textContent = "ID: " + (u.specialId || "\u2014");
    $("pf-bio").textContent = u.bio || "";
    $("pf-gender-age").textContent = [u.gender, u.age].filter(Boolean).join(" \u2022 ") || "\u2014";
    $("pf-followers-count").textContent = getMyFollowersCount();
    $("pf-following-count").textContent = getMyFollowingCount();
    $("pf-friends-count").textContent = getMyFriendsCount();
    $("pf-user-level").classList.add("rvh"); $("pf-charm-level").classList.add("rvh");
    $("pf-user-level").innerHTML = RVB.level(computeLevelFromXp(u.xp || 0));
    $("pf-charm-level").innerHTML = RVB.charm(getCharmLevel(u.charm || 0));
    var agHost = $("pf-agent-badge");
    if (agHost) { var agk = agentBadgeOf(S.me.id); agHost.innerHTML = (agk ? RVB.agent(agk) : "") + (u.isAdmin ? RVB.admin() : ""); }
    $("pf-vip-badge").textContent = "VIP " + (getEffectiveVip(u) || 0);
    renderProfileFramesBag();
    renderFrameStore();
    renderEntranceBag();
    renderEntranceStore();
    renderProfileExtras();
    ckUpdateBadge();
    try { renderCheckinLog(); } catch (e) { /* */ }
    renderProfileHero(u);
    $("pf-blocked-count").textContent = (S.blocked || []).length;
    $("pf-admin-btn").classList.toggle("hidden", !u.isAdmin);
    $("pf-agent-btn").classList.toggle("hidden", !(u.isAgent || (u.id === S.me.id && S.me.isAgent)));
    $("pf-verified-badge").classList.toggle("hidden", !u.verified);
    var stt = S.settings || {};
    if ($("ps-notif")) { $("ps-notif").checked = stt.notif !== false; $("ps-sound").checked = stt.sound !== false; $("ps-hide").checked = !!stt.hideFromSearch; }
    var pft = UI.pftab || "overview";
    var social = (pft === "friends" || pft === "followers" || pft === "following");
    var bagTab = (pft === "bag"), storeTab = (pft === "store");
    $("pf-tab-overview").classList.toggle("hidden", social || bagTab || storeTab);
    if ($("pf-tab-store")) $("pf-tab-store").classList.toggle("hidden", !storeTab);
    $("pf-tab-social").classList.toggle("hidden", !social);
    if ($("pf-tab-bag")) $("pf-tab-bag").classList.toggle("hidden", !bagTab);
    if (social) {
      var src = UI.pftab === "friends" ? S.friends : UI.pftab === "followers" ? S.followersList : S.follows;
      var q = (UI.pfSocialQ || "").toLowerCase();
      var ids = (src || []).map(relId).filter(function (id) { return !q || String(resolveLiveUser(id).name).toLowerCase().indexOf(q) >= 0; });
      $("pf-social-tab-list").innerHTML = ids.slice(0, UI.pfSocialLimit).map(function (id) { return personRow(id, ""); }).join("") || '<div class="gift-showcase-empty">\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0641\u0627\u0631\u063a\u0629</div>';
      $("pf-social-load-more").classList.toggle("hidden", ids.length <= UI.pfSocialLimit);
    }
  }

  function renderCurrentPage() {
    if (!S) return;
    ({ home: renderHome, rooms: renderRooms, friends: renderFriends, messages: renderMessages, profile: renderProfile }[UI.page] || renderHome)();
  }
  function renderAll() {
    renderTop(); renderCurrentPage(); renderFloatingOrb();
    if (UI.roomId) renderRoom();
    if (UI.dmId) renderDM();
  }
  function syncGiftRankListeners() { /* gift-cup ranking lives in the part of the file that was cut off */ }

  /* ----- room ----- */
  function renderFloatingOrb() {
    var o = $("floating-room-orb"); if (!o) return;
    var r = UI.floatingRoomId ? getRoom(UI.floatingRoomId) : null;
    o.classList.toggle("hidden", !r);
    if (r) $("floating-orb-label").textContent = r.name || "\u063a\u0631\u0641\u0629";
  }
  function renderRoomChat() {
    var r = getRoom(UI.roomId), box = $("room-chat"); if (!r || !box) return;
    var tab = UI.roomTab || "all";
    var near = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    var head = "";
    if (tab === "all") {
      head = '<div class="rv-card rv-ann"><b>\ud83d\udce2 \u0625\u0639\u0644\u0627\u0646 \u0631\u0633\u0645\u064a: REAL VOICE</b><br>' + esc(r.pinned || "\u0623\u0647\u0644\u0627\u064b \u0628\u0643 \u0641\u064a REAL VOICE \u2014 \u063a\u0631\u0641 \u0635\u0648\u062a\u064a\u0629 \u0648\u062f\u0631\u062f\u0634\u0629 \u0645\u0628\u0627\u0634\u0631\u0629. \u0627\u0644\u062a\u0632\u0645 \u0628\u0627\u0644\u0622\u062f\u0627\u0628 \u0627\u0644\u0639\u0627\u0645\u0629\u060c \u0648\u062a\u062c\u0646\u0628 \u0645\u0634\u0627\u0631\u0643\u0629 \u0628\u064a\u0627\u0646\u0627\u062a\u0643 \u0627\u0644\u0634\u062e\u0635\u064a\u0629 \u0623\u0648 \u0627\u0644\u062a\u062d\u0648\u064a\u0644\u0627\u062a \u0627\u0644\u0645\u0627\u0644\u064a\u0629.") + '</div>' +
        '<div class="rv-card rv-row">\ud83d\udea9 \u0623\u0628\u0644\u063a \u0627\u0644\u0645\u0639\u062c\u0628\u064a\u0646 \u0644\u0644\u0645\u0633\u0627\u0639\u062f\u0629 \u0641\u064a \u062c\u0639\u0644 \u0627\u0644\u063a\u0631\u0641\u0629 \u0623\u0643\u062b\u0631 \u0634\u0639\u0628\u064a\u0629</div>' +
        '<div class="rv-pill-sys">\ud83d\udc4b \u062f\u062e\u0644 \u0627\u0644\u063a\u0631\u0641\u0629 <b>' + esc(r.name || "REAL VOICE") + '</b></div>' +
        '<div class="rv-card rv-row">\u270f\ufe0f \u0645\u0648\u0627\u0636\u064a\u0639 \u0644\u0645\u0634\u0627\u0631\u0643\u062a\u0647\u0627 \u0645\u0639 \u0627\u0644\u062c\u0645\u064a\u0639</div>';
    }
    var body = (r.msgs || []).slice(-100).filter(function (m) {
      if (tab === "gifts") return m.type === "gift";
      if (tab === "chat") return m.type !== "gift";
      return true;
    }).map(function (m) {
      var id = m.uid || m.from, u = id ? resolveLiveUser(id) : null;
      if (id && isBlockedEitherWay(id)) return "";
      var body2 = m.img ? '<br><img class="rv-msg-img" src="' + esc(m.img) + '" alt="">' : (m.type === "sticker" ? '<span class="rv-sticker">' + esc(m.text || "") + "</span>" : esc(m.text || ""));
      if (!u) return '<div class="room-msg sys">' + body2 + "</div>";
      var lvl = Math.max(1, Number(u.level) || computeLevelFromXp(Number(u.xp) || 0) || 1), vipN = getEffectiveVip(u);
      var lvlCls = lvl >= 60 ? "lv-high" : (lvl >= 30 ? "lv-mid" : (lvl >= 10 ? "lv-low" : "lv-new"));
      var av = u.photo ? '<img src="' + esc(u.photo) + '" alt="" loading="lazy" onerror="this.style.display=\'none\';">' : '<span>' + esc(initials(u.name)) + '</span>';
      return '<div class="room-msg rv-chatrow' + (m.type === "gift" ? " gift" : "") + '" data-uid="' + esc(id) + '">' +
        '<div class="rv-ch-av">' + av + '</div>' +
        '<div class="rv-ch-main"><div class="rv-ch-head"><span class="rv-ch-name">' + esc(u.name) + '</span>' +
        '<span class="rv-lvl ' + lvlCls + '" title="\u0627\u0644\u0645\u0633\u062a\u0648\u0649 ' + lvl + '">Lv.' + lvl + '</span>' +
        (vipN > 0 ? '<span class="rv-vipb">VIP' + vipN + '</span>' : '') + '</div>' +
        '<div class="rv-ch-body">' + body2 + '</div></div></div>';
    }).join("");
    if (tab === "gifts" && !body) body = '<div class="rv-card rv-row">\ud83c\udf81 \u0644\u0627 \u062a\u0648\u062c\u062f \u0645\u0643\u0627\u0641\u0622\u062a \u0628\u0639\u062f</div>';
    box.innerHTML = head + body;
    if (near) box.scrollTop = box.scrollHeight;
  }
  function sendRoomMsg() {
    var inp = $("room-input"), r = getRoom(UI.roomId);
    var text = clean((inp.value || "")).trim();
    if (!r || !text) return;
    if (!allowActionRateLimit()) return;
    pushRoomMsg(r, { uid: S.me.id, from: S.me.id, text: text, type: "text" });
    inp.value = "";
  }

  /* ----- private chat ----- */
  function openDM(id) {
    UI.dmId = id; S.unread[id] = 0;
    attachDmThreadListener(S.me.id, id);
    $("chat-view").classList.add("open");
    updateOverlayLock(); renderDM(); renderTop();
  }
  function closeDM() {
    UI.dmId = null; $("chat-view").classList.remove("open");
    updateOverlayLock(); renderCurrentPage(); renderTop();
  }
  function markThreadMessagesRead(id) { if (S.unread) S.unread[id] = 0; saveLocal(); renderTop(); }
  function renderDM() {
    var id = UI.dmId; if (!id) return;
    var u = resolveLiveUser(id);
    setAvatarEl($("chat-avatar"), u);
    $("chat-title").textContent = u.name;
    $("chat-sub").textContent = u.online ? "متصل" : "غير متصل";
    var box = $("chat-msgs");
    var near = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
    box.innerHTML = (S.dms[id] || []).map(function (m) {
      var mine = m.from === S.me.id;
      var inner = m.img ? '<img class="rv-msg-img" src="' + esc(m.img) + '" alt="">' : esc(m.text || "");
      if (m.inviteRoomId) inner += '<br><button type="button" class="invite-join-chip" data-join="' + esc(m.inviteRoomId) + '">دخول الغرفة 🎙️</button>';
      return '<div class="dm-bubble ' + (mine ? "me" : "them") + '">' + inner + "</div>";
    }).join("");
    if (near || !box.__rvInit) box.scrollTop = box.scrollHeight;
    box.__rvInit = true;
  }
  function sendDM() {
    var inp = $("chat-input");
    var text = clean(inp.value || "").trim();
    if (!text) return;
    if (dmPush({ text: text })) inp.value = "";
  }


  /* ----- events + boot ----- */
  function on(id, fn, ev) { var e = $(id); if (e) e.addEventListener(ev || "click", fn); }
  function tabsOf(boxId, attr, fn) {
    var box = $(boxId); if (!box) return;
    box.addEventListener("click", function (e) {
      var t = e.target.closest(".tab"); if (!t) return;
      var v = t.getAttribute(attr); setTabs(boxId, attr, v); fn(v);
    });
  }

  /* ===================================================================
   * 📅 تسجيل الحضور اليومي (7 أيام)
   * - السيرفر هو المرجع: /dailyCheckinStatus بيرجّع الحالة والمكافآت، و/dailyCheckin بيستلّم مكافأة اليوم.
   * - بتظهر تلقائياً أول ما المستخدم يدخل (مرة واحدة في اليوم لو قفلها بزرار ✕)، وتتفتح دايماً من حسابي ← تسجيل يومي.
   * =================================================================== */
  /* مكافآت التسجيل اليومي الافتراضية (نسخة احتياطية في التطبيق؛ السيرفر هو المرجع لو رجّع بيانات) */
  var CK_DEFAULT_REWARDS = [
    { day: 1, type: "frame",    name: "إطار الحضور",              days: 5, imageUrl: "https://cdn.imagetourls.com/image/vF6LeFyw.png" },
    { day: 2, type: "entrance", name: "دخولية عربية",             days: 4, imageUrl: "https://cdn.imagetourls.com/image/6M4KO1UL.gif" },
    { day: 3, type: "coins",    amount: 1000 },
    { day: 4, type: "entrance", name: "دخولية عربية بنفسجي",      days: 3, imageUrl: "https://cdn.imagetourls.com/image/nvrYcg6E.gif" },
    { day: 5, type: "coins",    amount: 2000 },
    { day: 6, type: "coins",    amount: 5000 },
    { day: 7, type: "entrance", name: "دخولية عربية بنفسجي أحمر", days: 2, imageUrl: "https://cdn.imagetourls.com/image/dhDSReyk.gif" }
  ];
  var CK_SLOTS = [
    [12.76, 34.81, 20.19, 13.24], [40.14, 34.81, 19.95, 13.24], [67.15, 34.81, 20.14, 13.24],
    [12.76, 52.68, 20.19, 13.37], [40.14, 52.68, 19.95, 13.37], [67.15, 52.68, 20.14, 13.37],
    [40.14, 70.56, 19.95, 13.24]
  ];
  var CK = { data: null, busy: false, autoFor: "", popDay: 0, logLoading: false };
  function ckDismissKey() { return "rv_ck_dismiss_" + (S && S.me ? S.me.id : "") + "_" + (CK.data ? CK.data.today : ""); }
  function ckWasDismissed() { try { return global.localStorage.getItem(ckDismissKey()) === "1"; } catch (e) { return false; } }
  function ckRememberDismiss() { try { global.localStorage.setItem(ckDismissKey(), "1"); } catch (e) { /* */ } }
  function ckLoad() {
    return callEconomyApi("dailyCheckinStatus", {}).then(function (r) { if (r && r.ok) { CK.data = r; ckUpdateBadge(); } return r; });
  }
  function ckLogTitle(r) {
    if (r.type === "coins") return fmtCoins(r.amount) + " عملة 🪙";
    return (r.type === "frame" ? "إطار" : "دخولية") + " «" + (r.name || "") + "»";
  }
  function renderCheckinLog() {
    var box = $("pf-ck-log"); if (!box) return;
    if (!CK.data) {
      if (!CK.logLoading && S && S.me && !UI.isGuest) { CK.logLoading = true; ckLoad().then(function () { CK.logLoading = false; renderCheckinLog(); }, function () { CK.logLoading = false; }); }
      box.innerHTML = '<div class="meta">جاري تحميل السجل...</div>'; return;
    }
    var list = CK.data.history || [];
    if (!list.length) { box.innerHTML = '<div class="meta">لسه ماستلمتش أي مكافأة يومية — افتح 📅 تسجيل يومي وابدأ 🎁</div>'; return; }
    box.innerHTML = list.map(function (r) {
      var ic = r.type === "coins" ? "🪙" : ((r.imageUrl && efOkUrl(r.imageUrl)) ? '<img src="' + esc(r.imageUrl) + '" alt="" referrerpolicy="no-referrer" loading="lazy">' : (r.type === "frame" ? "👑" : "🚗"));
      var when = "";
      try { when = new Date(Number(r.t)).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { when = new Date(Number(r.t)).toLocaleString(); }
      var d = Number(r.days || 0);
      var dur = r.type === "coins" ? "" : (d ? " · لمدة " + d + " " + (d <= 10 ? "أيام" : "يوم") : " · دائم");
      return '<div class="ck-log-row"><div class="ck-log-ic">' + ic + '</div><div class="ck-log-tx"><b>' + esc(ckLogTitle(r)) + '</b><small>' + esc(when) + esc(dur) + '</small></div><span class="ck-log-day">اليوم ' + esc(String(r.day || "")) + '</span></div>';
    }).join("");
  }
  function ckUpdateBadge() {
    var b = $("pf-checkin-btn"); if (b) b.classList.toggle("has-dot", !!(CK.data && !CK.data.claimedToday));
  }
  function ckCaption(r) {
    if (r.type === "coins") return "<b>" + esc(fmtCoins(r.amount)) + "</b><small>\u0639\u0645\u0644\u0629</small>";
    var d = Number(r.days || 0);
    return "<b>" + (r.type === "frame" ? "\u0625\u0637\u0627\u0631" : "\u062f\u062e\u0648\u0644\u064a\u0629") + "</b><small>" + (d ? d + (d <= 10 ? " \u0623\u064a\u0627\u0645" : " \u064a\u0648\u0645") : "\u062f\u0627\u0626\u0645") + "</small>";
  }
  function ckRender() {
    var d = CK.data, box = $("ck-slots"), btn = $("ck-claim"); if (!d || !box || !btn) return;
    var rewards = d.rewards || [];
    box.innerHTML = CK_SLOTS.map(function (pos, i) {
      var r = rewards[i] || CK_DEFAULT_REWARDS[i]; if (!r) return "";
      if (r.type !== "coins" && !r.imageUrl && CK_DEFAULT_REWARDS[i]) r = Object.assign({}, r, { imageUrl: CK_DEFAULT_REWARDS[i].imageUrl });
      var day = i + 1, st = day <= d.streak ? "st-claimed" : (!d.claimedToday && day === d.streak + 1 ? "st-today" : "st-locked");
      var vis = r.type === "coins" ? '<span class="ck-coin">\ud83e\ude99</span>'
        : (efOkUrl(r.imageUrl) ? '<img src="' + esc(r.imageUrl) + '" alt="" referrerpolicy="no-referrer" draggable="false" onerror="this.outerHTML=&quot;<span class=ck-coin>' + (r.type === "frame" ? "\ud83d\udc51" : "\ud83d\ude97") + '</span>&quot;">' : '<span class="ck-coin">' + (r.type === "frame" ? "\ud83d\udc51" : "\ud83d\ude97") + '</span>');
      return '<div class="ck-slot ' + st + (CK.popDay === day ? " ck-pop" : "") + '" style="left:' + pos[0] + '%;top:' + pos[1] + '%;width:' + pos[2] + '%;height:' + pos[3] + '%">' +
        '<span class="ck-day">' + day + '</span><div class="ck-vis">' + vis + '</div><div class="ck-cap">' + ckCaption(r) + '</div><span class="ck-tick">\u2713</span></div>';
    }).join("");
    CK.popDay = 0;
    btn.className = "ck-claim" + (CK.busy ? " busy" : (d.claimedToday ? " done" : " ready"));
    btn.textContent = CK.busy ? "\u062c\u0627\u0631\u064a \u0627\u0644\u0627\u0633\u062a\u0644\u0627\u0645..." : (d.claimedToday ? "\u062a\u0645 \u0627\u0644\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u064a\u0648\u0645 \u2705" : "");
    btn.disabled = !!(CK.busy || d.claimedToday);
  }
  async function ckOpen(manual) {
    if (!S || !S.me || UI.isGuest) { if (manual) toast("\u0633\u062c\u0651\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0628\u062d\u0633\u0627\u0628\u0643 \u0644\u0644\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u064a\u0648\u0645\u064a"); return; }
    var ov = $("checkin-overlay"); if (!ov || ov.classList.contains("open")) return;
    var r = await ckLoad();
    if (!r || !r.ok) { if (manual) toast((r && r.error) || "\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u064a\u0648\u0645\u064a"); return; }
    if (!manual && (CK.data.claimedToday || ckWasDismissed())) return;
    if (manual && CK.data.claimedToday) toast("✅ استلمت مكافأة النهارده بالفعل — ارجع بكرة 🌙");
    ckRender();
    ov.classList.add("open"); ov.setAttribute("aria-hidden", "false");
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add("show"); }); });
  }
  function ckClose(remember) {
    var ov = $("checkin-overlay"); if (!ov || !ov.classList.contains("open")) return false;
    if (remember && CK.data && !CK.data.claimedToday) ckRememberDismiss();
    ov.classList.remove("show"); ov.setAttribute("aria-hidden", "true");
    setTimeout(function () { if (!ov.classList.contains("show")) ov.classList.remove("open"); }, 280);
    return true;
  }
  function ckRewardText(r) {
    if (!r) return "\u062a\u0645 \u0627\u0644\u062a\u0633\u062c\u064a\u0644 \u2705";
    if (r.type === "coins") return "\u062a\u0645 \u0627\u0633\u062a\u0644\u0627\u0645 " + fmtCoins(r.amount) + " \u0639\u0645\u0644\u0629 \ud83e\ude99";
    var d = Number(r.days || 0);
    return "\u062a\u0645 \u0627\u0633\u062a\u0644\u0627\u0645 " + (r.type === "frame" ? "\u0625\u0637\u0627\u0631" : "\u062f\u062e\u0648\u0644\u064a\u0629") + " \u00ab" + (r.name || "") + "\u00bb" + (d ? " \u0644\u0645\u062f\u0629 " + d + " \u0623\u064a\u0627\u0645" : "") + " \ud83c\udf81 \u0647\u062a\u0644\u0627\u0642\u064a\u0647\u0627 \u0641\u064a \ud83c\udf92 \u0627\u0644\u062d\u0642\u064a\u0628\u0629";
  }
  /* ===== بديل مباشر على Firebase: بيشتغل لو سيرفر Vercel رجّع خطأ 5xx أو مفيش اتصال ===== */
  function ckDayKey(ms) { try { return new Date(ms).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" }); } catch (e) { return new Date(ms).toISOString().slice(0, 10); } }
  function ckPrevKey(k) { var d = new Date(k + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
  async function ckClaimDirect() {
    var u = cloud && cloud.auth && cloud.auth.currentUser; if (!u || !cloud.db) return { ok: false, error: "Firebase غير متصل" };
    var uid = u.uid, today = ckDayKey(Date.now()), rewards = (CK.data && CK.data.rewards) || [];
    var ref = cloud.db.ref("users/" + uid + "/dailyCheckin"), claimed = false, prev = null, day = 0;
    var tx = await ref.transaction(function (cur) {
      claimed = false; prev = cur; day = 0;
      var st = (cur && typeof cur === "object") ? cur : {}, last = String(st.lastDay || ""), streak = Math.min(7, Math.max(0, Math.floor(Number(st.streak) || 0)));
      if (last === today) return;
      if (!(last === ckPrevKey(today) && streak < 7)) streak = 0;
      day = streak + 1; claimed = true;
      return { streak: day, lastDay: today, lastAt: Date.now(), total: (Number(cur && cur.total) || 0) + 1 };
    });
    if (!tx.committed || !claimed) return { ok: false, code: "ALREADY", error: "استلمت مكافأة النهارده بالفعل" };
    var reward = rewards[day - 1];
    try {
      if (!reward) throw new Error("no reward");
      var balance;
      if (reward.type === "coins") {
        var wr = await cloud.db.ref("economy/wallets/" + uid).transaction(function (w) {
          var o = (w && typeof w === "object") ? w : { balance: Number(w || 0) };
          var b = Math.max(0, Number(o.balance != null ? o.balance : (o.coins || 0)) || 0);
          var n = Object.assign({}, o, { balance: b + Number(reward.amount || 0) }); delete n.coins; return n;
        });
        if (!wr.committed) throw new Error("wallet");
        balance = Number((wr.snapshot.val() || {}).balance) || 0;
      } else {
        var col = reward.type === "frame" ? "profileFrames" : "entrances";
        var id = String(reward.id || ("daily_" + reward.type + "_d" + day)).replace(/[.#$\[\]\/]/g, "_");
        var gref = cloud.db.ref("users/" + uid + "/" + col + "/" + id), old = (await gref.once("value")).val(), now = Date.now(), add = Number(reward.days || 0) * 86400000, exp = 0;
        if (add) { var oe = old && Number(old.expiresAt) > now ? Number(old.expiresAt) : now; exp = oe + add; }
        var g = { id: id, name: String(reward.name || ""), imageUrl: String(reward.imageUrl || ""), expiresAt: exp, grantedAt: now, source: "daily_checkin", price: 0 };
        if (reward.type === "entrance") { g.soundUrl = String(reward.soundUrl || ""); g.durationSec = 5; }
        await gref.set(g);
      }
      var logRow = { day: day, type: reward.type, name: reward.name || null, days: reward.days || null, amount: reward.amount || null, imageUrl: reward.imageUrl || null, t: Date.now() };
      Object.keys(logRow).forEach(function (k) { if (logRow[k] == null) delete logRow[k]; });
      try { cloud.db.ref("checkinLogs/" + uid).push(logRow).catch(function () { /* */ }); } catch (e) { /* */ }
      return { ok: true, day: day, reward: reward, balance: balance, streak: day, claimedToday: true, nextDay: null, direct: true };
    } catch (err) {
      try { await ref.set(prev == null ? null : prev); } catch (e2) { /* */ }
      try { console.error("[checkin direct]", err); } catch (e3) { /* */ }
      return { ok: false, error: "تعذر منح المكافأة (Firebase): " + String((err && (err.code || err.message)) || err) };
    }
  }
  async function ckClaim() {
    if (CK.busy || !CK.data || CK.data.claimedToday) return;
    CK.busy = true; ckRender();
    var r;
    try { r = await callEconomyApi("dailyCheckin", {}); } catch (e) { r = null; }
    if (!(r && r.ok) && !(r && r.code === "ALREADY") && (!r || r.network || /HTTP 5\d\d/.test(String(r.error || "")))) {
      try { r = await ckClaimDirect(); } catch (e) { r = { ok: false, error: "تعذر تسجيل الحضور" }; }
    }
    CK.busy = false;
    if (r && r.ok) {
      CK.data.streak = r.day; CK.data.claimedToday = true; CK.data.nextDay = null; CK.popDay = r.day;
      if (typeof r.balance === "number" && S && S.me) { S.me.coins = r.balance; saveLocal(); renderTop(); }
      try {
        var hr = Object.assign({}, r.reward || {}, { day: r.day, t: Date.now() });
        CK.data.history = [hr].concat(CK.data.history || []).slice(0, 30);
      } catch (e) { /* */ }
      ckRender(); ckUpdateBadge();
      var ckMsg = "📅 " + ckRewardText(r.reward) + " — رجّع بكرة للمكافأة اللي بعدها 🌙";
      var shown = !(S && S.settings && (S.settings.notif === false || S.settings.sound === false));
      try { pushNotification({ type: "checkin", text: ckMsg }); } catch (e) { shown = false; }
      if (!shown) toast(ckMsg);
      renderCheckinLog();
      if (UI.page === "profile") renderProfile();
      return;
    }
    if (r && r.code === "ALREADY") { await ckLoad(); ckRender(); toast("\u0627\u0633\u062a\u0644\u0645\u062a \u0645\u0643\u0627\u0641\u0623\u0629 \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0629 \u0628\u0627\u0644\u0641\u0639\u0644 \u2014 \u0627\u0631\u062c\u0639 \u0628\u0643\u0631\u0629 \ud83c\udf19"); return; }
    ckRender(); toast((r && r.error) || "\u062a\u0639\u0630\u0631 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062d\u0636\u0648\u0631");
  }
  /* يتنده بعد تسجيل الدخول: يفتح النافذة تلقائياً لو لسه ماستلمش النهارده */
  function ckAutoOpen() {
    if (!S || !S.me || !S.me.id || UI.isGuest || CK.autoFor === S.me.id) return;
    CK.autoFor = S.me.id;
    setTimeout(function () { ckOpen(false).catch(function () { /* */ }); }, 1800);
  }
  function wireCheckin() {
    on("ck-close", function () { ckClose(true); });
    on("ck-claim", ckClaim);
    on("checkin-overlay", function (e) { if (e.target && e.target.id === "checkin-overlay") ckClose(true); });
    on("pf-checkin-btn", function () { ckOpen(true); });
  }

  function wireUI() {
    var nb = document.querySelectorAll(".navbtn");
    for (var i = 0; i < nb.length; i++) nb[i].addEventListener("click", function () {
      if (UI.roomId) minimizeRoom();
      if (UI.dmId) closeDM();
      showPage(this.getAttribute("data-page"));
    });
    tabsOf("rooms-tabs", "data-rfilter", function (v) { UI.rfilter = v; renderRooms(); });
    tabsOf("friends-tabs", "data-ftab", function (v) { UI.ftab = v; renderFriends(); });
    tabsOf("profile-subtabs", "data-pftab", function (v) { UI.pftab = v; renderProfile(); });
    on("user-search-btn", function () { openUserSearch(); });
    on("find-input", function () { UI.findQ = this.value; renderFriends(); }, "input");
    on("pf-social-search", function () { UI.pfSocialQ = this.value; renderProfile(); }, "input");
    on("pf-social-load-more", function () { UI.pfSocialLimit += CONFIG.socialPageSize; renderProfile(); });
    on("pf-frames-list", function (e) {
      var b = e.target.closest('[data-frame-action]'); if (!b) return;
      var id = b.getAttribute('data-frame-id');
      setProfileFrame(b.getAttribute('data-frame-action') === 'remove' ? '' : id);
    });
    on("pf-store-list", function (e) {
      var b = e.target.closest("[data-buy-frame]"); if (!b) return;
      buyFrameAction(b.getAttribute("data-buy-frame"), Number(b.getAttribute("data-price")), b.getAttribute("data-name"));
    });
    on("pf-entry-store-list", function (e) {
      var pv = e.target.closest("[data-ent-pv]");
      if (pv) { previewEntranceById(pv.getAttribute("data-ent-pv"), "store"); return; }
      var b = e.target.closest("[data-buy-ent]"); if (!b) return;
      buyEntranceAction(b.getAttribute("data-buy-ent"), Number(b.getAttribute("data-price")), b.getAttribute("data-name"));
    });
    on("pf-entries-list", function (e) {
      var pv = e.target.closest("[data-ent-pv]");
      if (pv) { previewEntranceById(pv.getAttribute("data-ent-pv"), "bag"); return; }
      var b = e.target.closest("[data-ent-action]"); if (!b) return;
      setActiveEntrance(b.getAttribute("data-ent-action") === "off" ? "" : b.getAttribute("data-ent-id"));
    });
    on("pf-topup-btn", openTopupSheet);
    on("pf-convert-btn", openConvertSheet);
    on("refresh-rooms", function () { renderHome(); toast("\u062a\u0645 \u0627\u0644\u062a\u062d\u062f\u064a\u062b"); });
    on("avatar-top", function () { showPage("profile"); });
    on("scrim", closeSheet);
    on("google-login-btn", signInWithGoogleApp);
    on("guest-login-btn", startWithoutGoogle);
    on("ob-submit-btn", completeOnboarding);
    on("ob-back-login-btn", function () { showAuthGate(true, "login"); });
    var gp = document.querySelectorAll(".gender-pill");
    for (var g = 0; g < gp.length; g++) gp[g].addEventListener("click", function () {
      UI.onboardGender = this.getAttribute("data-gender");
      for (var k = 0; k < gp.length; k++) gp[k].classList.toggle("active", gp[k] === this);
    });
    on("ob-photo-input", function () {
      var f = this.files && this.files[0]; if (!f) return;
      readImageFileAsDataUrl(f, 256, 0.7).then(function (d) { UI.onboardPhoto = d; renderOnboardPreview(); })
        .catch(function (e) { toast(e && e.message ? e.message : "تعذر قراءة الصورة"); });
    }, "change");
    on("room-back", function () { rvExitAsk(); });
    on("room-leave-top", function () { leaveRoom(true); });
    on("room-send", sendRoomMsg);
    on("room-input", function (e) { if (e.key === "Enter") sendRoomMsg(); }, "keydown");
    on("chat-back", function () { closeDM(); });
    on("chat-send", sendDM);
    on("chat-input", function (e) { if (e.key === "Enter") sendDM(); }, "keydown");
    on("floating-room-orb", function (e) { if (e.target.id !== "floating-orb-leave") openRoom(UI.floatingRoomId); });
    on("floating-orb-leave", function (e) { e.stopPropagation(); leaveRoom(true); });
    on("pf-admin-btn", function () { location.href = "admin.html"; });
    on("pf-agent-btn", function () { openAgentPanel(); });
    on("fab-create", function () { createRoomSheet(); });
    on("home-create-btn", function () { createRoomSheet(); });
    wireRoomExtras(); wireExtras();
    wireCheckin();
    /* Back button closes the top screen instead of leaving the app */
    initBackButton();
  }

  function boot() {
    global.__RV_BOOTED = true;
    resetInMemoryStateForSession("guest_session", false);
    wireUI();
    initPwaInstall(); initSwUpdate();
    var cloudOk = initCloud();
    if (isGuestSession()) { signInAsGuest(); return; }
    if (cloudOk && cloud.auth) {
      cloud.auth.getRedirectResult().catch(function () {});
      cloud.auth.onAuthStateChanged(function (u) {
        if (u) handleAuthenticatedUser(u);
        else { hideSplash(); showAuthGate(true, "login"); }
      });
    } else { hideSplash(); showAuthGate(true, "login"); }
    setTimeout(function () {
      hideSplash();
      if (!UI.authReady && (!$("auth-gate") || $("auth-gate").classList.contains("hidden"))) {
        showAuthGate(true, "login");
        setAuthError("\u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062f\u0629 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u0628\u0637\u064a\u0621 \u0623\u0648 \u0642\u0648\u0627\u0639\u062f Firebase \u062a\u0631\u0641\u0636 \u0627\u0644\u0642\u0631\u0627\u0621\u0629. \u062c\u0631\u0651\u0628 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.");
      }
    }, 8000);
  }



  /* ===== Layer 2: rooms on Firebase, seats, Agora voice, create room, gifts ===== */
  function roomRef(id) { return cloud.db.ref("rooms/" + id); }
  function showRoomView() {
    $("room-view").classList.add("open");
    updateOverlayLock(); renderFloatingOrb(); renderRoom();
  }

  /* ===== 🌄 خلفية الغرفة (7000 عملة / 15 يوم — للمالك فقط) ===== */
  var RBG = { roomId: "", data: null, timer: null };
  function rbgApply() {
    var layer = $("room-bg-layer"); if (!layer) return;
    clearTimeout(RBG.timer);
    var d = RBG.data, ok = !!(d && d.image && Number(d.expiresAt) > Date.now());
    if (ok) {
      layer.style.backgroundImage = 'url("' + String(d.image).replace(/"/g, "") + '")';
      layer.classList.add("on");
      var left = Number(d.expiresAt) - Date.now();
      RBG.timer = setTimeout(rbgApply, Math.min(left + 500, 2147000000));
    } else { layer.classList.remove("on"); layer.style.backgroundImage = ""; }
  }
  function rbgWatch(roomId) {
    offDb("roomBg"); RBG.roomId = roomId || ""; RBG.data = null; rbgApply();
    if (!roomId || !cloud.on || !cloud.db) return;
    onDb("roomBg", cloud.db.ref("roomBackgrounds/" + roomId), "value", function (snap) { RBG.data = snap.val(); rbgApply(); }, function (err) {
      try { console.error("[roomBg]", err); } catch (x) { /* */ }
      if (!RBG.warned) { RBG.warned = true; toast("تعذر قراءة خلفية الغرفة — راجع قواعد Firebase (roomBackgrounds)"); }
    });
  }
  /* ===== كل شي هنا بيشتغل مباشرة على Firebase ===== */
  var RBG_DEFAULT_PRICE = 7000, RBG_DEFAULT_DAYS = 15;
  function rbgSettings() {
    return cloud.db.ref("app_settings/roomBackground").once("value").then(function (s) {
      var v = s.val() || {};
      return { price: Math.max(0, Math.floor(Number(v.price != null ? v.price : RBG_DEFAULT_PRICE) || 0)), days: Math.max(1, Math.floor(Number(v.days) || RBG_DEFAULT_DAYS)) };
    }).catch(function () { return { price: RBG_DEFAULT_PRICE, days: RBG_DEFAULT_DAYS }; });
  }
  /* خصم من المحفظة (الرصيد ثم رصيد المكافآت) داخل transaction */
  function rbgSpend(price) {
    if (!(price > 0)) return Promise.resolve({ ok: true, main: 0, bonus: 0 });
    var enough = true, usedMain = 0, usedBonus = 0;
    return cloud.db.ref("economy/wallets/" + S.me.id).transaction(function (w) {
      enough = true; usedMain = 0; usedBonus = 0;
      if (w === null) return null;
      var o = (typeof w === "object") ? w : { balance: Number(w || 0) };
      var b = Math.max(0, Number(o.balance != null ? o.balance : (o.coins || 0)) || 0), sb = Math.max(0, Number(o.senderBonusBalance || 0) || 0);
      if (b + sb < price) { enough = false; return; }
      usedMain = Math.min(b, price); usedBonus = price - usedMain;
      var n = Object.assign({}, o, { balance: b - usedMain, senderBonusBalance: sb - usedBonus }); delete n.coins; return n;
    }).then(function (r) {
      if (!r.committed || !enough || !r.snapshot.exists()) return { ok: false };
      var v = r.snapshot.val(); return { ok: true, main: usedMain, bonus: usedBonus, balance: Math.max(0, Number(v && v.balance) || 0) };
    });
  }
  function rbgSetBalance(b) { if (typeof b === "number" && S && S.me) { S.me.coins = b; saveLocal(); renderTop(); } }

  async function rbgUpload(file) {
    var r = getRoom(UI.roomId); if (!r || !file) return;
    if (r.owner !== S.me.id) { toast("خلفية الغرفة لمالك الغرفة فقط"); return; }
    var st = await rbgSettings();
    if (!global.confirm("رفع صورة خاصة للغرفة بـ " + st.price + " عملة. الصورة بتتراجع من الإدارة قبل ما تظهر، ولو اترفضت العملات بترجعلك. تكمل؟")) return;
    try {
      toast("جاري رفع الصورة...");
      var data = await readImageFileAsDataUrl(file, 1080, 0.8);
      if (data.length > 800000) data = await readImageFileAsDataUrl(file, 900, 0.65);
      if (data.length > 900000) { toast("حجم الصورة كبير — اختار صورة أصغر"); return; }
      var prev = (await cloud.db.ref("roomBgRequests").orderByChild("roomId").equalTo(r.id).once("value")).val() || {};
      if (Object.keys(prev).some(function (k) { return prev[k] && prev[k].status === "pending"; })) { toast("عندك طلب خلفية قيد المراجعة بالفعل — استنى رد الإدارة"); return; }
      var ref = cloud.db.ref("roomBgRequests").push(), id = ref.key;
      await cloud.db.ref("roomBgShots/" + id).set(data);
      await ref.set({ roomId: r.id, roomName: String(r.name || ""), uid: S.me.id, name: String(S.me.name || ""), specialId: String(S.me.specialId || ""),
        price: st.price, days: st.days, heldMain: 0, heldBonus: 0, status: "pending", createdAt: Date.now() });
      var sp = await rbgSpend(st.price);
      if (!sp.ok) {
        await ref.remove().catch(function () { /* */ }); await cloud.db.ref("roomBgShots/" + id).remove().catch(function () { /* */ });
        toast("رصيدك غير كافٍ — خلفية الغرفة بـ " + st.price + " عملة"); return;
      }
      await ref.update({ heldMain: sp.main, heldBonus: sp.bonus });
      rbgSetBalance(sp.balance);
      toast("تم إرسال الصورة للمراجعة ✅ — هتظهر في الغرفة أول ما الإدارة توافق");
      rbgCloseSheet();
    } catch (e) { toast((e && e.message) || "تعذر إرسال الصورة — راجع قواعد Firebase"); }
  }
  async function rbgBuyCatalog(it) {
    var r = getRoom(UI.roomId); if (!r || !it) return;
    if (r.owner !== S.me.id) { toast("لمالك الغرفة فقط"); return; }
    if (!global.confirm("تطبيق خلفية «" + it.name + "» على الغرفة بـ " + it.price + " عملة لمدة " + it.days + " يوم؟")) return;
    try {
      var sp = await rbgSpend(it.price);
      if (!sp.ok) { toast("رصيدك غير كافٍ — الخلفية بـ " + it.price + " عملة"); return; }
      var now = Date.now();
      await cloud.db.ref("roomBackgrounds/" + r.id).set({ image: it.image, by: S.me.id, boughtAt: now, expiresAt: now + it.days * 86400000, price: it.price, source: "catalog", bgId: it.id });
      rbgSetBalance(sp.balance);
      toast("تم تغيير خلفية الغرفة ✅"); rbgCloseSheet();
    } catch (e) { toast((e && e.message) || "تعذر تغيير الخلفية — راجع قواعد Firebase"); }
  }
  function rbgCloseSheet() { ["rbg-sheet", "rbg-page", "rbg-prev"].forEach(function (id) { var o = $(id); if (o) o.remove(); }); }
  function rbgCoinChip(it) { return '<span class="rbg-coin">🪙</span><span>' + fmtCoins(it.price) + ' / ' + it.days + ' أيام</span>'; }
  function rbgBalanceHtml() { return '<span class="rbg-bal-n">' + fmtCoins((S && S.me && S.me.coins) || 0) + '</span><span class="rbg-bal-c">🪙</span>'; }
  /* صفحة المعاينة قبل الشراء */
  function rbgOpenPreview(it) {
    var old = $("rbg-prev"); if (old) old.remove();
    var live = RBG.data && Number(RBG.data.expiresAt) > Date.now() && RBG.data.bgId === it.id;
    var p = document.createElement("div"); p.id = "rbg-prev";
    p.innerHTML = '<button type="button" class="rbgp-x" aria-label="إغلاق">✕</button><div class="rbgp-title">' + esc(it.name) + '</div>' +
      '<div class="rbgp-frame"><img src="' + esc(it.image) + '" alt=""></div>' +
      '<div class="rbgp-meta">' + rbgCoinChip(it) + '</div>' +
      '<button type="button" class="rbgp-buy">' + (live ? "مستخدمة حالياً" : "شراء") + '</button>';
    document.body.appendChild(p);
    p.querySelector(".rbgp-x").onclick = function () { p.remove(); };
    var bb = p.querySelector(".rbgp-buy"); bb.disabled = !!live;
    bb.onclick = function () { rbgBuyCatalog(it); };
  }
  /* صفحة معرض الخلفيات الكاملة */
  async function rbgOpenSheet() {
    var r = getRoom(UI.roomId); if (!r || r.owner !== S.me.id) { toast("لمالك الغرفة فقط"); return; }
    rbgCloseSheet();
    var pg = document.createElement("div"); pg.id = "rbg-page";
    pg.innerHTML = '<div class="rbgg-top"><button type="button" class="rbgg-back" aria-label="رجوع">›</button><div class="rbgg-title">خلفية الغرفة</div></div>' +
      '<div class="rbgg-tabs"><span class="on">خلفية الروم</span></div>' +
      '<div class="rbgg-body"><div class="meta" style="text-align:center;padding:30px 0">جاري التحميل...</div></div>' +
      '<div class="rbgg-bal" id="rbgg-bal">' + rbgBalanceHtml() + '</div>';
    document.body.appendChild(pg);
    pg.querySelector(".rbgg-back").onclick = rbgCloseSheet;
    var body = pg.querySelector(".rbgg-body"), st, items = [], last = null;
    try {
      st = await rbgSettings();
      var cat = (await cloud.db.ref("roomBackgroundCatalog").once("value")).val() || {};
      items = Object.keys(cat).map(function (id) { return Object.assign({ id: id }, cat[id]); }).filter(function (x) { return x && x.active !== false && x.image; })
        .sort(function (a, b) { return (Number(a.order) || 0) - (Number(b.order) || 0) || (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0); })
        .map(function (x) { return { id: x.id, name: String(x.name || "خلفية"), image: x.image, price: Math.max(0, Number(x.price) || 0), days: Math.max(1, Number(x.days) || RBG_DEFAULT_DAYS), createdAt: Number(x.createdAt) || 0 }; });
      var rq = (await cloud.db.ref("roomBgRequests").orderByChild("roomId").equalTo(r.id).once("value")).val() || {};
      last = Object.keys(rq).map(function (k) { return rq[k]; }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); })[0] || null;
    } catch (e) { body.innerHTML = '<div class="meta" style="text-align:center;padding:30px 12px">تعذر تحميل المعرض — راجع قواعد Firebase (' + esc((e && e.code) || (e && e.message) || "") + ')</div>'; return; }
    if (!pg.isConnected) return;
    RBG.items = items;
    var live = RBG.data && Number(RBG.data.expiresAt) > Date.now() ? RBG.data : null;
    var note = last && last.status === "pending" ? '<div class="rbgg-note">⏳ صورتك قيد المراجعة من الإدارة</div>'
      : (last && last.status === "rejected" ? '<div class="rbgg-note bad">❌ آخر صورة اترفضت' + (last.reason ? " (" + esc(last.reason) + ")" : "") + " — العملات رجعتلك</div>" : "");
    if (live) note += '<div class="rbgg-note ok">✅ الخلفية الحالية بتنتهي بعد ' + Math.max(1, Math.ceil((Number(live.expiresAt) - Date.now()) / 86400000)) + ' يوم <button type="button" class="rbgg-rm">إزالة</button></div>';
    var emptyN = Math.max(0, 5 - items.length), empties = "";
    for (var ei = 0; ei < emptyN; ei++) empties += '<div class="rbgg-card rbgg-empty" data-empty="1"><span class="rbgg-eic">🖼️</span><span class="rbgg-enm">قريباً</span></div>';
    var nowMs = Date.now();
    body.innerHTML = '<div class="rbgg-hero"><b>خلّي غرفتك مميزة ✨</b><span>اختار خلفية من المعرض أو ارفع صورتك الخاصة</span></div>' + note + '<div class="rbgg-grid">' +
      '<button type="button" class="rbgg-card rbgg-custom"><span class="rbgg-chip">' + rbgCoinChip({ price: st.price, days: st.days }) + '</span><span class="rbgg-plus">+</span><span class="rbgg-nm">خلفية غرفة مخصصة</span></button>' +
      items.map(function (it, i) {
        var cur = live && live.bgId === it.id, isNew = it.createdAt && nowMs - it.createdAt < 3 * 86400000;
        return '<button type="button" class="rbgg-card" data-i="' + i + '"><img src="' + esc(it.image) + '" alt="" loading="lazy"><span class="rbgg-chip">' + rbgCoinChip(it) + '</span>' + (isNew ? '<span class="rbgg-new">جديد</span>' : "") + (cur ? '<span class="rbgg-cur">✓</span>' : '') + '<span class="rbgg-nm">' + esc(it.name) + '</span></button>';
      }).join("") + empties + '</div>';
    body.querySelector(".rbgg-custom").onclick = function () {
      if (last && last.status === "pending") { toast("عندك صورة قيد المراجعة بالفعل — استنى رد الإدارة"); return; }
      $("room-bg-input").click();
    };
    var rm = body.querySelector(".rbgg-rm");
    if (rm) rm.onclick = function () { cloud.db.ref("roomBackgrounds/" + r.id).remove().then(function () { toast("تم إزالة الخلفية"); rbgCloseSheet(); }, function () { toast("تعذر الإزالة"); }); };
    body.querySelectorAll(".rbgg-empty").forEach(function (b) { b.onclick = function () { toast("خلفيات جديدة هتتضاف قريباً ✨"); }; });
    body.querySelectorAll(".rbgg-card[data-i]").forEach(function (b) { b.onclick = function () { rbgOpenPreview(RBG.items[Number(b.getAttribute("data-i"))]); }; });
  }

  async function openRoom(id) {
    var r = getRoom(id);
    if (!r) { toast("\u0627\u0644\u063a\u0631\u0641\u0629 \u063a\u064a\u0631 \u0645\u062a\u0627\u062d\u0629"); return; }
    if (UI.floatingRoomId === id) { UI.roomId = id; UI.floatingRoomId = null; showRoomView(); if (RBG.roomId !== id) rbgWatch(id); return; }
    if (UI.roomId || UI.floatingRoomId) await leaveRoom(true);
    var me = S.me.id;
    if ((r.bans || []).indexOf(me) >= 0) { toast("\u0623\u0646\u062a \u0645\u062d\u0638\u0648\u0631 \u0645\u0646 \u0647\u0630\u0647 \u0627\u0644\u063a\u0631\u0641\u0629"); return; }
    if (isBlockedEitherWay(r.owner)) { toast("\u0644\u0627 \u064a\u0645\u0643\u0646 \u062f\u062e\u0648\u0644 \u0647\u0630\u0647 \u0627\u0644\u063a\u0631\u0641\u0629"); return; }
    if (r.passcode && !isRoomModOrOwner(r, me)) {
      var p = global.prompt("\u0643\u0644\u0645\u0629 \u0633\u0631 \u0627\u0644\u063a\u0631\u0641\u0629");
      if (p !== r.passcode) { toast("\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631 \u063a\u064a\u0631 \u0635\u062d\u064a\u062d\u0629"); return; }
    }
    UI.roomId = id; UI.roomSessionStart = now();
    showRoomView();
    rbgWatch(id);
    if (cloud.on && cloud.db) {
      var lr = roomRef(id).child("listeners/" + me);
      lr.set(true).catch(function () { toast("\u062a\u0639\u0630\u0631 \u0627\u0644\u062f\u062e\u0648\u0644 \u0644\u0644\u063a\u0631\u0641\u0629 \u2014 \u0631\u0627\u062c\u0639 \u0642\u0648\u0627\u0639\u062f Firebase"); });
      lr.onDisconnect().remove();
      attachGiftFx(id);
      attachEntryFx(id);
    }
    queueEntryFx(me); /* بنر دخولي أنا (محلي، فوري) */
    syncRoomMusicPlayer(getRoom(id));
    joinVoiceChannel(id, "publisher");
  }

  function minimizeRoom() {
    if (!UI.roomId) return;
    UI.floatingRoomId = UI.roomId; UI.roomId = null; efReset();
    ytDestroy();
    $("room-view").classList.remove("open");
    updateOverlayLock(); renderFloatingOrb(); renderCurrentPage();
  }

  async function leaveRoom(full) {
    if (!full) { minimizeRoom(); return; }
    var id = UI.roomId || UI.floatingRoomId, r = id ? getRoom(id) : null, me = S.me.id;
    rbgWatch(""); UI.roomId = null; UI.floatingRoomId = null; offDb("giftFx"); offDb("entryFx"); efReset(); ytDestroy();
    $("room-view").classList.remove("open");
    updateOverlayLock(); renderFloatingOrb(); renderCurrentPage();
    if (id && cloud.on && cloud.db) {
      var idx = r ? seatIndexOf(r, me) : -1;
      try {
        await roomRef(id).child("listeners/" + me).remove();
        roomRef(id).child("listeners/" + me).onDisconnect().cancel();
        if (idx >= 0) {
          await roomRef(id).child("seats/" + idx + "/uid").set(null);
          roomRef(id).child("seats/" + idx + "/uid").onDisconnect().cancel();
        }
      } catch (e) { /* ignore */ }
    }
    try { await leaveVoiceChannel(false); } catch (e) { /* ignore */ }
  }

  function roomDisplayId(r) {
    var o = r && r.owner ? resolveLiveUser(r.owner) : null;
    if (o && o.specialId) return String(o.specialId);
    var h = 0, k = String(r && r.id || "");
    for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) % 9000000;
    return String(1000000 + h);
  }
  function renderRoom() {
    var r = getRoom(UI.roomId);
    if (!r) { if (UI.roomId) leaveRoom(true); return; }
    $("room-title").textContent = r.name || "REAL VOICE";
    $("room-right-id").textContent = roomDisplayId(r);
    var bgb = $("room-bg-btn"); if (bgb) bgb.classList.toggle("hidden", r.owner !== S.me.id);
    var fc = $("room-flag-chip"); if (fc) { fc.textContent = flagEmoji(roomCountryCode(r)); fc.title = "دولة الغرفة: " + countryName(roomCountryCode(r)); }
    $("room-online-count").textContent = count(r);
    var tp = $("room-topic"); if (tp) tp.textContent = r.desc || r.topic || "\u0627\u0633\u062a\u0645\u0639 \u0625\u0644\u0649 \u0627\u0644\u0623\u063a\u0627\u0646\u064a \u0648\u062a\u062d\u062f\u062b \u0645\u0639\u064b\u0627";
    var th = $("room-top-thumb");
    if (th) th.innerHTML = r.roomPhoto ? '<img src="' + esc(r.roomPhoto) + '" alt="" />' : '<span>\ud83c\udf99\ufe0f</span>';
    var seatsGrid = $("room-seats");
    if (seatsGrid) seatsGrid.setAttribute("data-n", String((r.seats || []).length));
    var seatsHtml = (r.seats || []).map(function (s, i) {
      var u = s.uid ? resolveLiveUser(s.uid) : null;
      var inner = u ? avatarInnerHTML(u) : (s.locked ? "\ud83d\udd12" : "\ud83c\udf99\ufe0f");
      var hasFrame = !!(u && u.activeProfileFrame && u.activeProfileFrame.imageUrl && (!Number(u.activeProfileFrame.expiresAt) || Number(u.activeProfileFrame.expiresAt) > Date.now()));
      var speaking = false;
      var hearts = Number((r.seatHearts && s.uid && r.seatHearts[s.uid]) || 0);
      return '<div class="seat' + (u ? ' occ' : '') + (speaking ? ' speak' : '') + (s.locked ? ' locked' : '') + (i === 0 ? ' host' : '') + '" data-seat="' + i + '" data-uid="' + esc(s.uid || '') + '"><div class="seat-orb' + (u ? "" : " empty") + (hasFrame ? " has-profile-frame" : "") + '">' + inner + "</div>" + ((s.uid && (s.muted || s.selfMuted || (s.uid === S.me.id && UI.micMuted))) ? '<span class="seat-mutebadge">\ud83d\udd07</span>' : "") +
        '<div class="seat-name">' + (u ? esc(u.name) : "No." + (i + 1)) + '</div><div class="seat-heart">' + fmtCoins(hearts) + ' <i>\ud83d\udc97</i></div></div>';
    }).join("");
    if (seatsGrid && seatsGrid.__rvHtml !== seatsHtml) { seatsGrid.innerHTML = seatsHtml; seatsGrid.__rvHtml = seatsHtml; }
    updateSpeakingIndicators();
    var strip = $("room-cup-strip");
    if (strip) strip.innerHTML = "<span class='rcs-title'>🏆 كاس الغرفة</span><span class='rcs-item'>" + fmtCoins(r.giftTotal || 0) + " 🪙</span>";
    var c1 = $("chip-presence-n"); if (c1) c1.textContent = count(r);
    var cupPg = $("gift-cup-page"); if (cupPg && cupPg.classList.contains("open") && cupPg.getAttribute("data-kind") === "room") renderRoomCup();
    renderPresenceStack(r);
    var mic = $("mic-btn"); if (mic) mic.textContent = UI.micMuted ? "\ud83d\udd07" : "\ud83c\udf99\ufe0f"; if (mic) mic.classList.toggle("is-muted", !!UI.micMuted);
    var rh = $("raise-hand-btn");
    if (rh) { var amMod = isRoomModOrOwner(r, S.me.id); rh.classList.toggle("hidden", !(r.micApprovalMode && (amMod || seatIndexOf(r, S.me.id) < 0))); var rb = $("raise-badge"); if (rb) { rb.textContent = (r.handRequests || []).length; rb.classList.toggle("hidden", !amMod || !(r.handRequests || []).length); } }
    var pin = $("room-pinned-banner");
    if (pin) { pin.classList.toggle("hidden", !r.pinned); $("room-pinned-text").textContent = r.pinned || ""; }
    renderYtStage(r);
    renderRoomChat();
  }

  async function takeSeat(i) {
    var r = getRoom(UI.roomId), me = S.me.id; if (!r || !cloud.on) return;
    var s = r.seats[i], mod = isRoomModOrOwner(r, me);
    if (s.uid) return;
    if (s.locked && !mod) { toast("\u0647\u0630\u0627 \u0627\u0644\u0645\u0642\u0639\u062f \u0645\u0642\u0641\u0644"); return; }
    var oldIdx = seatIndexOf(r, me);
    if (oldIdx >= 0) {
      UI.pendingSeatActionAt = now();
      var nref = roomRef(r.id).child("seats/" + i + "/uid");
      var nres = await nref.transaction(function (c) { return c == null ? me : undefined; });
      if (!nres.committed) { toast("\u0627\u0644\u0645\u0642\u0639\u062f \u0627\u062a\u062d\u062c\u0632"); return; }
      nref.onDisconnect().set(null);
      try { roomRef(r.id).child("seats/" + oldIdx + "/uid").onDisconnect().cancel(); } catch (e) { /* */ }
      await roomRef(r.id).child("seats/" + oldIdx).update({ uid: null, muted: false });
      roomRef(r.id).child("seats/" + oldIdx + "/selfMuted").set(null).catch(function () { /* */ });
      roomRef(r.id).child("seats/" + i + "/selfMuted").set(UI.micMuted ? true : null).catch(function () { /* */ });
      syncMicHardwareState(); return;
    }
    if (r.micApprovalMode && !mod) {
      await roomRef(r.id).child("handRequests/" + me).set(true);
      toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0645\u0627\u064a\u0643 \u0644\u0644\u0645\u0634\u0631\u0641"); return;
    }
    if (seatIndexOf(r, me) >= 0) { toast("\u0623\u0646\u062a \u0639\u0644\u0649 \u0645\u0642\u0639\u062f \u0628\u0627\u0644\u0641\u0639\u0644"); return; }
    UI.pendingSeatActionAt = now();
    var ref = roomRef(r.id).child("seats/" + i + "/uid");
    var res = await ref.transaction(function (c) { return c == null ? me : undefined; });
    if (!res.committed) { toast("\u0627\u0644\u0645\u0642\u0639\u062f \u0627\u062a\u062d\u062c\u0632"); return; }
    ref.onDisconnect().set(null);
    roomRef(r.id).child("seats/" + i + "/muted").set(false).catch(function () { /* */ });
    roomRef(r.id).child("seats/" + i + "/selfMuted").set(null).catch(function () { /* */ });
    roomRef(r.id).child("listeners/" + me).remove();
    UI.micMuted = false;
    syncMicHardwareState();
  }

  async function leaveSeat() {
    var r = getRoom(UI.roomId), idx = r ? seatIndexOf(r, S.me.id) : -1; if (idx < 0) return;
    /* لازم يتصفّر: normalizeRoom كان بيرجّعني للمقعد محلياً لو آخر حركة كانت من أقل من 2.5 ثانية (ده كان سبب إني ما أنزلش) */
    UI.pendingSeatActionAt = 0;
    UI.micMuted = false;
    var seatRef = roomRef(r.id).child("seats/" + idx);
    try { seatRef.child("uid").onDisconnect().cancel(); } catch (e) { /* */ }
    try {
      await seatRef.update({ uid: null, muted: false });
    } catch (e) {
      try { seatRef.child("uid").onDisconnect().set(null); } catch (e2) { /* */ }
      toast("تعذر النزول من المايك — حاول مرة تانية");
      return;
    }
    seatRef.child("selfMuted").set(null).catch(function () { /* */ });
    roomRef(r.id).child("listeners/" + S.me.id).set(true);
    renderRoom();
    syncMicHardwareState();
  }

  function seatTapped(i) {
    var r = getRoom(UI.roomId); if (!r) return;
    var s = r.seats[i], me = S.me.id, mod = isRoomModOrOwner(r, me);
    if (!s.uid) {
      if (mod) {
        openSheet("<h3>\u0627\u0644\u0645\u0642\u0639\u062f " + (i + 1) + "</h3><div class='actlist'><button id='sa-take' type='button'>\ud83c\udf99\ufe0f " + (seatIndexOf(r, me) >= 0 ? "\u0627\u0646\u0642\u0644\u0646\u064a \u0647\u0646\u0627" : "\u0627\u062c\u0644\u0633 \u0647\u0646\u0627") + "</button><button id='sa-lock' type='button'>" + (s.locked ? "\ud83d\udd13 \u0641\u062a\u062d \u0627\u0644\u0645\u0642\u0639\u062f" : "\ud83d\udd12 \u0642\u0641\u0644 \u0627\u0644\u0645\u0642\u0639\u062f") + "</button></div>");
        $("sa-take").onclick = function () { closeSheet(); takeSeat(i); };
        $("sa-lock").onclick = function () { closeSheet(); roomRef(r.id).child("seats/" + i + "/locked").set(!s.locked); };
      } else takeSeat(i);
      return;
    }
    showUserSheet(s.uid, i);
  }

  function volumeSheet() {
    var r = getRoom(UI.roomId);
    var micV = isFinite(Number(UI.micVolume)) ? Number(UI.micVolume) : 100;
    var spkV = roomVol();
    var musV = Math.round((typeof UI.musicVolume === "number" ? UI.musicVolume : 0.7) * 100);
    function row(id, label, val, max) {
      return "<div style='margin:12px 0'><div style='display:flex;justify-content:space-between;font-weight:800'><span>" + label + "</span><span id='" + id + "-v'>" + val + "%</span></div>" +
        "<input type='range' id='" + id + "' min='0' max='" + max + "' step='5' value='" + val + "' style='width:100%'></div>";
    }
    openSheet("<h3>🎚️ التحكم في الصوت</h3>" +
      row("vs-mic", "🎙️ صوت المايك (صوتك)", micV, 200) +
      row("vs-spk", "🔊 صوت الغرفة (الأعضاء)", spkV, 200) +
      row("vs-mus", "🎵 صوت الموسيقى", musV, 100) +
      "<div class='actlist'><button id='vs-mute' type='button'>" + (UI.micMuted ? "🎙️ فك كتم المايك" : "🔇 كتم المايك") + "</button>" +
      "<button id='vs-spkmute' type='button'>" + (UI.roomSpeakerMuted ? "🔊 تشغيل السماعة" : "🔇 كتم السماعة") + "</button>" +
      "<button id='vs-reset' type='button'>↺ إعادة الضبط</button></div>" +
      "<div class='meta' style='text-align:center'>ضغطة على أيقونة المايك = كتم / فك الكتم، وضغطة مطوّلة = هذه الشاشة</div>");
    function bind(id, fn) { var el = $(id); if (!el) return; el.oninput = function () { var v = Number(this.value); $(id + "-v").textContent = v + "%"; fn(v); }; }
    bind("vs-mic", function (v) { UI.micVolume = v; applyMicVolume(); });
    bind("vs-spk", function (v) { UI.roomVolume = v; applyRoomSpeakerMuteState(); resumeAllRemoteAudioTracks(); });
    bind("vs-mus", function (v) { UI.musicVolume = v / 100; if (musicState.roomAudio) { try { musicState.roomAudio.volume = Math.max(0, Math.min(1, v / 100)); } catch (e) { /* */ } } });
    $("vs-mute").onclick = function () { closeSheet(); if (r && seatIndexOf(r, S.me.id) >= 0) toggleMic(); else toast("اجلس على مقعد أولاً"); };
    $("vs-spkmute").onclick = function () { closeSheet(); UI.roomSpeakerMuted = !UI.roomSpeakerMuted; applyRoomSpeakerMuteState(); };
    $("vs-reset").onclick = function () { UI.micVolume = 100; UI.roomVolume = 100; UI.musicVolume = 0.7; applyMicVolume(); applyRoomSpeakerMuteState(); resumeAllRemoteAudioTracks(); closeSheet(); toast("تمت إعادة ضبط الصوت"); };
  }

  function toggleMic() {
    var r = getRoom(UI.roomId);
    if (!r || seatIndexOf(r, S.me.id) < 0) { toast("\u0627\u062c\u0644\u0633 \u0639\u0644\u0649 \u0645\u0642\u0639\u062f \u0623\u0648\u0644\u0627\u064b"); return; }
    UI.micMuted = !UI.micMuted; renderRoom(); syncMicHardwareState();
    /* نبلّغ باقي اللي في الغرفة إني عملت ميوت لنفسي (يظهر على صورتي في المقعد) */
    try { roomRef(r.id).child("seats/" + seatIndexOf(r, S.me.id) + "/selfMuted").set(UI.micMuted ? true : null).catch(function () { /* */ }); } catch (e) { /* */ }
  }

  function myOwnedRoom() {
    if (!S || !S.me) return null;
    var list = (S.rooms || []).filter(function (r) { return r && r.owner === S.me.id; });
    return list.length ? list[0] : null;
  }
  function updateMyRoomCard() {
    var card = $("home-my-room"); if (!card || !S || !S.me) return;
    var mine = myOwnedRoom();
    var canShow = !!(mine || UI.roomsSynced);
    card.classList.toggle("hidden", !canShow);
    if (!canShow) return;
    var ico = $("hmr-ico"), tt = $("hmr-title"), sb = $("hmr-sub"), bt = $("home-create-btn");
    if (mine) {
      if (ico) ico.innerHTML = mine.roomPhoto ? '<img src="' + esc(mine.roomPhoto) + '" alt="" />' : "\ud83c\udfe0";
      if (tt) tt.textContent = "\ud83c\udfe0 \u063a\u0631\u0641\u062a\u064a: " + (mine.name || "");
      if (sb) sb.textContent = "ID:" + roomDisplayId(mine) + " \u2022 \ud83c\udfa7 " + count(mine);
      if (bt) bt.textContent = "\u062f\u062e\u0648\u0644";
    } else {
      if (ico) ico.textContent = "\ud83c\udf99\ufe0f";
      if (tt) tt.textContent = "\u0623\u0646\u0634\u0626 \u063a\u0631\u0641\u062a\u0643 \u0627\u0644\u062e\u0627\u0635\u0629";
      if (sb) sb.textContent = "\u0627\u0643\u062a\u0628 \u0627\u0633\u0645 \u0627\u0644\u063a\u0631\u0641\u0629 \u0648\u062d\u0637 \u0635\u0648\u0631\u062a\u0647\u0627 \u0648\u0627\u0628\u062f\u0623";
      if (bt) bt.textContent = "+ \u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u0629";
    }
    var fab = $("fab-create"); if (fab) fab.textContent = mine ? "\ud83c\udfe0 \u063a\u0631\u0641\u062a\u064a" : "+ \u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u0629";
  }

  function createRoomSheet() {
    var mine = myOwnedRoom();
    if (mine) { toast("\u0639\u0646\u062f\u0643 \u063a\u0631\u0641\u0629 \u0628\u0627\u0644\u0641\u0639\u0644 \u2014 \u062f\u062e\u0644\u0646\u0627\u0643 \u0639\u0644\u064a\u0647\u0627"); openRoom(mine.id); return; }
    if (UI.isGuest || !cloud.on) { toast("\u0633\u062c\u0651\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0644\u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u0629"); return; }
    if (S.appSettings && S.appSettings.allowCreateRoom === false) { toast("\u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u063a\u0631\u0641 \u0645\u062a\u0648\u0642\u0641 \u062d\u0627\u0644\u064a\u0627\u064b"); return; }
    openSheet("<h3>\u2795 \u0625\u0646\u0634\u0627\u0621 \u063a\u0631\u0641\u062a\u0643</h3>" +
      "<label>\u0627\u0633\u0645 \u0627\u0644\u063a\u0631\u0641\u0629</label><input id='cr-name' maxlength='30' placeholder='\u0645\u062b\u0627\u0644: \u0633\u0647\u0631\u0629 \u0627\u0644\u0623\u0635\u062f\u0642\u0627\u0621' />" +
      "<label>\u0635\u0648\u0631\u0629 \u0627\u0644\u063a\u0631\u0641\u0629</label><div class='cr-photo-row'><div class='cr-photo-prev' id='cr-prev'>\ud83d\uddbc\ufe0f</div><label class='btn sm ghost' for='cr-photo' style='margin:0;cursor:pointer'>\u0627\u062e\u062a\u064a\u0627\u0631 \u0635\u0648\u0631\u0629</label><input id='cr-photo' type='file' accept='image/*' class='hidden' /></div>" +
      "<div style='font-size:11.5px;opacity:.7;margin-top:8px'>\u26a0\ufe0f \u0644\u0643\u0644 \u0639\u0636\u0648 \u063a\u0631\u0641\u0629 \u0648\u0627\u062d\u062f\u0629 \u0628\u0633\u060c \u0648\u0645\u0634 \u0647\u062a\u0642\u062f\u0631 \u062a\u062d\u0630\u0641\u0647\u0627 \u0628\u0639\u062f \u0627\u0644\u0625\u0646\u0634\u0627\u0621.</div>" +
      "<button class='btn block' id='cr-go' type='button' style='margin-top:12px'>\u0625\u0646\u0634\u0627\u0621</button>");
    var photoData = "";
    $("cr-photo").onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      readImageFileAsDataUrl(f, 800, 0.85).then(function (d) {
        photoData = d; var pv = $("cr-prev"); if (pv) pv.innerHTML = '<img src="' + d + '" alt="" />';
      }).catch(function (e) { toast((e && e.message) || "\u062a\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629"); });
    };
    $("cr-go").onclick = async function () {
      var name = clean($("cr-name").value || "").trim();
      if (!name) { toast("\u0627\u0643\u062a\u0628 \u0627\u0633\u0645 \u0627\u0644\u063a\u0631\u0641\u0629"); return; }
      if (!photoData) { toast("\u0627\u062e\u062a\u0627\u0631 \u0635\u0648\u0631\u0629 \u0644\u0644\u063a\u0631\u0641\u0629"); return; }
      if (myOwnedRoom()) { toast("\u0639\u0646\u062f\u0643 \u063a\u0631\u0641\u0629 \u0628\u0627\u0644\u0641\u0639\u0644"); return; }
      this.disabled = true;
      var n = 10, id = "room_" + S.me.id;
      var payload = { name: name, desc: "", cat: "chat", owner: S.me.id, seatCount: n, seats: makeSeats(n), micApprovalMode: false, priv: false, passcode: "", locked: false, adminOrder: 1000, created: Date.now(), color: Math.floor(Math.random() * COVERS.length), icon: Math.floor(Math.random() * COVER_ICONS.length), roomPhoto: photoData };
      try {
        var res = await roomRef(id).transaction(function (cur) { return cur === null ? payload : undefined; });
        if (!res || !res.committed) { toast("\u0639\u0646\u062f\u0643 \u063a\u0631\u0641\u0629 \u0628\u0627\u0644\u0641\u0639\u0644"); this.disabled = false; return; }
        S.rooms = dedupeRoomsList([normalizeRoom(id, Object.assign({}, payload, { created: now() }))].concat(S.rooms || []));
        updateMyRoomCard(); closeSheet(); openRoom(id);
      } catch (e) { toast("\u062a\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u063a\u0631\u0641\u0629 \u2014 \u0631\u0627\u062c\u0639 \u0642\u0648\u0627\u0639\u062f Firebase"); this.disabled = false; }
    };
  }

  function roomMenuSheet() {
    var r = getRoom(UI.roomId); if (!r) return;
    var mod = isRoomModOrOwner(r, S.me.id), owner = r.owner === S.me.id;
    openSheet("<h3>\u062e\u064a\u0627\u0631\u0627\u062a \u0627\u0644\u063a\u0631\u0641\u0629</h3><div class='actlist'>" +
      "<button id='rm-spk' type='button'>" + (UI.roomSpeakerMuted ? "\ud83d\udd0a \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0633\u0645\u0627\u0639\u0629" : "\ud83d\udd07 \u0643\u062a\u0645 \u0627\u0644\u0633\u0645\u0627\u0639\u0629") + "</button>" +
      (mod ? "<button id='rm-appr' type='button'>\u270b \u0637\u0644\u0628 \u0627\u0644\u0645\u0627\u064a\u0643: " + (r.micApprovalMode ? "\u0645\u0641\u0639\u0651\u0644" : "\u0645\u062a\u0648\u0642\u0641") + "</button>" : "") +
      (owner ? "<button id='rm-name' type='button'>\u270f\ufe0f \u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0627\u0633\u0645</button>" : "") + "</div>");
    $("rm-spk").onclick = function () { closeSheet(); UI.roomSpeakerMuted = !UI.roomSpeakerMuted; applyRoomSpeakerMuteState(); };
    if ($("rm-appr")) $("rm-appr").onclick = function () { closeSheet(); roomRef(r.id).child("micApprovalMode").set(!r.micApprovalMode); };
    if ($("rm-name")) $("rm-name").onclick = function () { closeSheet(); var n = clean(global.prompt("\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u062c\u062f\u064a\u062f", r.name) || "").trim(); if (n) roomRef(r.id).child("name").set(n); };
  }

  function renderPresenceStack(r) {
    var box = $("pa-stack"); if (!box || !r) return;
    var ids = getRoomParticipantIds(r), total = ids.length;
    var show = ids.slice(-3).reverse();
    box.innerHTML = show.map(function (id) {
      var u = resolveLiveUser(id), n = esc((u.name || "?").charAt(0));
      return u.photo ? '<i class="pa-av" style="background-image:url(' + "'" + esc(u.photo) + "'" + ')"></i>' : '<i class="pa-av pa-ini">' + n + '</i>';
    }).join("") + (total > 3 ? '<i class="pa-av pa-more">+' + (total - 3) + '</i>' : "");
  }
  function presenceSheet() {
    var r = getRoom(UI.roomId); if (!r) return;
    var ids = getRoomParticipantIds(r);
    function role(id) { if (r.owner === id) return 0; if ((r.mods || []).indexOf(id) >= 0) return 1; if (seatIndexOf(r, id) >= 0) return 2; return 3; }
    var labels = ["👑 صاحب الغرفة", "🛡️ المشرفون", "🎙️ على المايك", "🎧 المستمعون"];
    function row(id) {
      var u = resolveLiveUser(id), rl = role(id);
      return '<div class="pr-row" data-user="' + esc(id) + '" data-n="' + esc(String(u.name || "").toLowerCase()) + '">' + avatarHTML(u, "") +
        '<div class="pr-info"><b>' + esc(u.name) + '</b><small>ID: ' + esc(u.specialId || "—") + '</small></div>' +
        (rl === 2 ? '<span class="pr-mic">🎙️</span>' : "") + (id === S.me.id ? '<span class="pr-me">أنت</span>' : "") + '</div>';
    }
    var h = '<div class="pr-head"><h3>🎧 المتواجدون <span class="pr-count">' + ids.length + '</span></h3><input id="pr-search" type="search" placeholder="ابحث بالاسم..."></div><div class="pr-body" id="pr-body">';
    for (var k = 0; k < 4; k++) {
      var g = ids.filter(function (id) { return role(id) === k; });
      if (g.length) h += '<div class="pr-sec">' + labels[k] + ' (' + g.length + ')</div>' + g.map(row).join("");
    }
    openSheet(h + "</div>");
    var rows = $("sheet").querySelectorAll("[data-user]");
    for (var i = 0; i < rows.length; i++) rows[i].onclick = function () { showUserSheet(this.getAttribute("data-user")); };
    var q = $("pr-search");
    if (q) q.oninput = function () { var v = q.value.trim().toLowerCase(); for (var j = 0; j < rows.length; j++) rows[j].style.display = (!v || rows[j].getAttribute("data-n").indexOf(v) >= 0) ? "" : "none"; };
  }

  function giftGuideSheet() {
    var gifts = getActiveGifts().filter(function (g) { return g && g.id; });
    function ico(g) { return g.image ? "<img src='" + esc(g.image) + "' alt='' style='width:28px;height:28px;object-fit:contain;vertical-align:middle'>" : "<span style='font-size:22px;vertical-align:middle'>" + esc(g.e || "🎁") + "</span>"; }
    var normal = gifts.filter(function (g) { return !isLuckyGift(g); }), lucky = gifts.filter(isLuckyGift);
    var h = "<h3>📖 دليل الهدايا</h3>";
    if (!gifts.length) { openSheet(h + "<div class='empty'>لا توجد هدايا حالياً</div>"); return; }
    if (normal.length) {
      h += "<div class='gd-title'>🎁 الهدايا العادية</div><div class='gd-wrap'><table class='gd-table'><thead><tr><th>الهدية</th><th>السعر</th><th>يصل للمستلم</th></tr></thead><tbody>" +
        normal.map(function (g) {
          var rp = g.recvPct != null ? g.recvPct : 100, got = Math.floor((Number(g.p) || 0) * rp / 100);
          return "<tr><td>" + ico(g) + " <b>" + esc(g.n) + "</b></td><td>" + fmtCoins(g.p) + " 🪙</td><td>" + fmtCoins(got) + " 🪙" + (rp !== 100 ? " <small>(" + rp + "%)</small>" : "") + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }
    if (lucky.length) {
      h += "<div class='gd-title'>🍀 هدايا الحظ</div><div class='gd-wrap'><table class='gd-table'><thead><tr><th>الهدية</th><th>السعر</th><th>الاحتمالات (يرجع لحسابك)</th></tr></thead><tbody>" +
        lucky.map(function (g) {
          var odds = (g.luck && g.luck.odds || []).filter(function (o) { return Number(o.pct) > 0; });
          var txt = odds.map(function (o) { return "<span class='gd-odd'>" + Number(o.mult) + "× <i>" + Number(o.pct) + "%</i></span>"; }).join("");
          return "<tr><td>" + ico(g) + " <b>" + esc(g.n) + "</b></td><td>" + fmtCoins(g.p) + " 🪙</td><td>" + (txt || "—") + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }
    openSheet(h);
  }


  /* ===== Gift FX: الهدية تظهر لكل اللي في الغرفة (واحدة لكل مستلم) ===== */
  var giftFxNext = 0;
  /* الهدية العادية: بتملى الروم كله وشفافة بنسبة بسيطة. غيّر القيم دي لو عايز تظبطها */
  var GIFT_FULL_OPACITY = 0.85;   /* 1 = معتمة تماماً — كل ما قلّ الرقم زادت الشفافية */
  var GIFT_FULL_FIT = "contain";  /* contain = الهدية كاملة بدون قص، cover = تملى الشاشة بالقص */
  function ensureGiftFxStyle() {
    if ($("rv-gfx-style")) return;
    var st = document.createElement("style"); st.id = "rv-gfx-style";
    st.textContent =
      ".rv-gfx-layer{position:fixed;inset:0;z-index:5000;pointer-events:none;overflow:hidden}" +
      ".rv-gfx{position:absolute;will-change:transform,opacity}" +
      ".rv-gfx .glow{position:absolute;inset:-35%;border-radius:50%;background:radial-gradient(circle,rgba(255,214,102,.6) 0%,rgba(219,39,119,.28) 42%,rgba(124,58,237,0) 70%);filter:blur(6px)}" +
      ".rv-gfx .gi{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;line-height:1;filter:drop-shadow(0 10px 18px rgba(0,0,0,.55))}" +
      ".rv-gfx .gi img{width:100%;height:100%;object-fit:contain}" +
      ".rv-gfx .sp{position:absolute;left:50%;top:50%;color:#ffe08a;text-shadow:0 0 8px rgba(255,200,60,.95);opacity:0}" +
      ".rv-gfx .gt{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:12px;display:flex;align-items:center;gap:6px;white-space:nowrap;max-width:88vw;padding:5px 14px;border-radius:99px;font-size:12.5px;font-weight:900;color:#fff;background:linear-gradient(90deg,rgba(124,58,237,.94),rgba(219,39,119,.94));border:1px solid rgba(255,255,255,.35);box-shadow:0 6px 18px rgba(0,0,0,.45)}" +
      ".rv-gfx .gt small{font-weight:800;color:#ffe08a}" +
      ".rv-gfx-ring{position:absolute;border-radius:50%;border:3px solid #fbbf24;box-shadow:0 0 14px rgba(251,191,36,.85)}" +
      ".rv-gfx-flash{position:absolute;inset:0;background:radial-gradient(circle at 50% 40%,rgba(255,214,102,.35),rgba(0,0,0,.55) 72%)}" +
      ".gfull{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden}" +
      ".gf-bg{position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,rgba(30,16,70,.06),rgba(0,0,0,.30) 90%)}" +
      ".gf-rays{position:absolute;left:50%;top:45%;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;background:repeating-conic-gradient(from 0deg,rgba(255,214,102,.24) 0 9deg,transparent 9deg 22deg);-webkit-mask-image:radial-gradient(circle,#000 0%,transparent 52%);mask-image:radial-gradient(circle,#000 0%,transparent 52%)}" +
      ".gf-glow{position:absolute;left:50%;top:45%;width:90vmin;height:90vmin;margin:-45vmin 0 0 -45vmin;border-radius:50%;background:radial-gradient(circle,rgba(255,214,102,.5),rgba(219,39,119,.22) 45%,transparent 70%);filter:blur(8px)}" +
      ".gf-main{position:relative;margin-top:-8vh;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 22px 30px rgba(0,0,0,.6))}" +
      ".gf-main img{width:100%;height:100%;object-fit:contain}" +
      ".gf-main.bleed{position:absolute;left:0;top:0;width:100%;height:100%;margin:0;filter:none}.gf-main.bleed img{object-fit:" + GIFT_FULL_FIT + ";border-radius:0}" +
      ".gf-main img,.gf-main span{opacity:" + GIFT_FULL_OPACITY + "}" +
      ".gf-banner{position:absolute;left:50%;bottom:15%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;white-space:nowrap;max-width:94vw;padding:9px 18px;border-radius:99px;font-size:14px;color:#fff;background:linear-gradient(90deg,rgba(124,58,237,.95),rgba(219,39,119,.95));border:1px solid rgba(255,255,255,.35);box-shadow:0 8px 24px rgba(0,0,0,.5)}" +
      ".gf-banner em{font-style:normal;color:#ffe08a;font-weight:900}.gf-banner small{font-weight:900;color:#ffe08a;display:inline-flex;align-items:center;gap:4px}" +
      ".gf-sp{position:absolute;color:#ffe08a;text-shadow:0 0 10px rgba(255,200,60,.95);opacity:0}" +
      ".cn{display:inline-block;width:1em;height:1em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#f5b301 55%,#b45309);box-shadow:inset 0 0 0 .12em #fbbf24,0 0 0 1px rgba(0,0,0,.35);vertical-align:-.12em}" +
      ".gf-chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}" +
      ".gf-chip{border:1px solid var(--line);background:var(--card-2);color:var(--ink);border-radius:99px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer}" +
      ".gf-chip.on{background:linear-gradient(135deg,var(--brand),var(--brand-2));border-color:transparent;color:#fff}";
    document.head.appendChild(st);
  }
  var giftFxSlot = 0;
  var rvAudioCtx = null;
  function giftSynth(p) {
    try {
      var AC = global.AudioContext || global.webkitAudioContext; if (!AC) return;
      if (!rvAudioCtx) rvAudioCtx = new AC();
      var c = rvAudioCtx; if (c.state === "suspended" && c.resume) c.resume();
      var base = p >= 2000 ? 392 : (p >= 500 ? 440 : 523.25);
      var notes = p >= 2000 ? [1, 1.25, 1.5, 2, 2.5, 3] : (p >= 500 ? [1, 1.25, 1.5, 2, 2.5] : [1, 1.25, 1.5, 2]);
      var t0 = c.currentTime + 0.02;
      notes.forEach(function (m, i) {
        var o = c.createOscillator(), g = c.createGain(), t = t0 + i * 0.11;
        o.type = "triangle"; o.frequency.value = base * m;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.75);
      });
      var o2 = c.createOscillator(), g2 = c.createGain();
      o2.type = "sine"; o2.frequency.setValueAtTime(base / 2, t0); g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.exponentialRampToValueAtTime(0.4, t0 + 0.05); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.2);
      o2.connect(g2); g2.connect(c.destination); o2.start(t0); o2.stop(t0 + 1.25);
    } catch (e) { /* */ }
  }
  function playGiftSound(ev) {
    if (UI && UI.roomSpeakerMuted) return;
    var url = ev && ev.snd;
    if (url && /^https:\/\//.test(String(url))) {
      try {
        var au = new Audio(url); au.volume = 1; var pr = au.play();
        if (pr && pr.catch) pr.catch(function () { giftSynth(Number(ev.p) || 0); });
        return;
      } catch (e) { /* */ }
    }
    giftSynth(Number(ev && ev.p) || 0);
  }
  function playGiftFull(ev) {
    playGiftSound(ev);
    ensureGiftFxStyle();
    var layer = $("rv-gfx-layer");
    if (!layer) { layer = document.createElement("div"); layer.id = "rv-gfx-layer"; layer.className = "rv-gfx-layer"; document.body.appendChild(layer); }
    var W = global.innerWidth, H = global.innerHeight, p = Number(ev.p) || 0, mine = ev.to === (S && S.me && S.me.id);
    var size = Math.round(Math.min(W * 0.8, H * 0.5)), dur = p >= 2000 ? 5200 : 3600;
    var icon = ev.img ? '<img src="' + esc(ev.img) + '" alt="" />' : '<span style="font-size:' + Math.round(size * 0.68) + 'px;line-height:1">' + esc(ev.e || "🎁") + '</span>';
    var fullBleed = !!(ev.img && ev.fs !== 0);
    var wrap = document.createElement("div"); wrap.className = "gfull";
    wrap.innerHTML = '<div class="gf-bg"></div>' + (fullBleed ? "" : '<div class="gf-rays"></div><div class="gf-glow"></div>') +
      '<div class="gf-main' + (fullBleed ? " bleed" : "") + '" style="' + (fullBleed ? "" : "width:" + size + "px;height:" + size + "px") + '">' + icon + '</div>' +
      '<div class="gf-banner">' + (mine ? "🎉 " : "") + '<b>' + esc(ev.fromName || "") + '</b><span>➜</span><b>' + esc(ev.toName || "") + '</b>' +
      (ev.n ? '<em>' + esc(ev.n) + '</em>' : "") + (p ? '<small><i class="cn"></i> ' + fmtCoins(p) + '</small>' : "") + '</div>';
    layer.appendChild(wrap);
    var done = false;
    function end() { if (done) return; done = true; if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }
    if (!wrap.animate) { setTimeout(end, 2600); return; }
    var fa = wrap.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.84 }, { opacity: 0 }], { duration: dur, fill: "both" });
    fa.onfinish = end; setTimeout(end, dur + 800);
    var main = wrap.querySelector(".gf-main");
    if (fullBleed) main.animate([
      { transform: "scale(1.14)", opacity: 0, easing: "ease-out" },
      { transform: "scale(1)", opacity: 1, offset: 0.14 },
      { transform: "scale(1.04)", opacity: 1, offset: 0.86, easing: "ease-in-out" },
      { transform: "scale(1.1)", opacity: 0 }
    ], { duration: dur, fill: "both" });
    else main.animate([
      { transform: "scale(.15) rotate(-10deg)", opacity: 0, easing: "cubic-bezier(.2,1.5,.4,1)" },
      { transform: "scale(1.12) rotate(3deg)", opacity: 1, offset: 0.16 },
      { transform: "scale(1) rotate(0)", opacity: 1, offset: 0.26 },
      { transform: "scale(1.05) translateY(-8px)", opacity: 1, offset: 0.78, easing: "ease-in-out" },
      { transform: "scale(1.2) translateY(-20px)", opacity: 0 }
    ], { duration: dur, fill: "both" });
    var rays = wrap.querySelector(".gf-rays");
    if (rays && rays.animate) rays.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(90deg)" }], { duration: dur, fill: "both" });
    var banner = wrap.querySelector(".gf-banner");
    banner.animate([{ transform: "translate(-50%,40px)", opacity: 0 }, { transform: "translate(-50%,0)", opacity: 1, offset: 0.2 }, { transform: "translate(-50%,0)", opacity: 1, offset: 0.85 }, { transform: "translate(-50%,0)", opacity: 0 }], { duration: dur, fill: "both" });
    var chars = ["✦", "✧", "★", "•"], n = p >= 2000 ? 30 : 20, cy = H * 0.45;
    for (var i = 0; i < n; i++) {
      var sp = document.createElement("span"); sp.className = "gf-sp"; sp.textContent = chars[i % 4];
      sp.style.cssText = "left:" + (W / 2) + "px;top:" + cy + "px;font-size:" + (12 + Math.random() * 16) + "px";
      wrap.appendChild(sp);
      var ang = (Math.PI * 2 * i) / n + Math.random() * 0.6, rad = size * (0.38 + Math.random() * 0.4);
      sp.animate([{ transform: "translate(-50%,-50%) scale(.2)", opacity: 0 },
        { transform: "translate(calc(-50% + " + Math.cos(ang) * rad * 0.6 + "px),calc(-50% + " + Math.sin(ang) * rad * 0.6 + "px)) scale(1.1)", opacity: 1, offset: 0.35 },
        { transform: "translate(calc(-50% + " + Math.cos(ang) * rad + "px),calc(-50% + " + Math.sin(ang) * rad + "px)) scale(.3)", opacity: 0 }],
        { duration: 1200 + Math.random() * 700, delay: 300 + Math.random() * 1100, easing: "ease-out", fill: "both" });
    }
    if (mine && global.navigator && navigator.vibrate) { try { navigator.vibrate(p >= 500 ? [30, 40, 30] : 25); } catch (e) { /* */ } }
  }
  function playGiftFx(ev) {
    var id = UI.roomId;
    if (!ev || !id) return;
    if (!ev.lk) { playGiftFull(ev); return; }
    ensureGiftFxStyle();
    var layer = $("rv-gfx-layer");
    if (!layer) { layer = document.createElement("div"); layer.id = "rv-gfx-layer"; layer.className = "rv-gfx-layer"; document.body.appendChild(layer); }
    var W = global.innerWidth, H = global.innerHeight;
    var p = Number(ev.p) || 0, big = p >= 500, mega = p >= 2000, mine = ev.to === (S && S.me && S.me.id);
    var size = Math.min(Math.round(W * (mega ? 0.62 : 0.5)), 120 + Math.min(110, Math.floor(p / 30)));
    var slots = [0, -0.24, 0.24, -0.12, 0.12];
    var cx = W / 2 + slots[giftFxSlot++ % slots.length] * W, cy = H * 0.4;
    var dur = mega ? 4600 : (big ? 3800 : 3200);

    var box = document.createElement("div");
    box.className = "rv-gfx";
    box.style.cssText = "left:" + (cx - size / 2) + "px;top:" + (cy - size / 2) + "px;width:" + size + "px;height:" + size + "px";
    var icon = ev.img
      ? '<img src="' + esc(ev.img) + '" alt="" />'
      : '<span style="font-size:' + Math.round(size * 0.78) + 'px">' + esc(ev.e || "🎁") + '</span>';
    box.innerHTML = '<div class="glow"></div><div class="gi">' + icon + '</div>' +
      '<div class="gt">' + (mine ? "🎉 " : "") + '<span>' + esc(ev.fromName || "") + '</span><span>➜</span><span>' + esc(ev.toName || "") + '</span>' +
      (p ? '<small>🪙 ' + p + '</small>' : "") + '</div>';
    layer.appendChild(box);

    /* مكان المستلم على المقاعد (بالـ uid الأول لأن ترتيب المقاعد ممكن يتغير، وبعدين بالرقم) */
    var r = getRoom(id), idx = r ? seatIndexOf(r, ev.to) : -1;
    var grid = $("room-seats");
    function findSeat() {
      if (!grid) return null;
      var all = grid.querySelectorAll(".seat"), i, hit = null;
      for (i = 0; i < all.length; i++) if (all[i].getAttribute("data-uid") === String(ev.to)) { hit = all[i]; break; }
      if (!hit && idx >= 0) hit = grid.querySelector('[data-seat="' + idx + '"]');
      return hit;
    }
    var seatEl = findSeat(), sx = 0, sy = 0;
    function seatCenter() {
      var el = findSeat() || seatEl; if (!el) return null;
      var orb = el.querySelector(".seat-orb") || el, bb = orb.getBoundingClientRect();
      if (!bb.width && !bb.height) return null;
      seatEl = el; return { x: bb.left + bb.width / 2, y: bb.top + bb.height / 2, w: bb.width };
    }

    /* وميض خفيف للهدايا الكبيرة */
    if (big && box.animate) {
      var fl = document.createElement("div"); fl.className = "rv-gfx-flash"; layer.insertBefore(fl, box);
      var fa = fl.animate([{ opacity: 0 }, { opacity: mega ? 1 : 0.7, offset: 0.25 }, { opacity: 0 }], { duration: 1100, easing: "ease-out" });
      fa.onfinish = function () { if (fl.parentNode) fl.parentNode.removeChild(fl); };
      setTimeout(function () { if (fl.parentNode) fl.parentNode.removeChild(fl); }, 1600);
    }

    function dot(x, y, sz, life) {
      var d = document.createElement("div");
      d.style.cssText = "position:absolute;left:" + (x - sz / 2) + "px;top:" + (y - sz / 2) + "px;width:" + sz + "px;height:" + sz + "px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,#fff6c9 0%,#ffd45a 45%,rgba(255,170,30,0) 72%)";
      layer.appendChild(d);
      if (d.animate) { var da = d.animate([{ transform: "scale(1)", opacity: 0.95 }, { transform: "scale(.15)", opacity: 0 }], { duration: life, easing: "ease-out", fill: "both" }); da.onfinish = function () { if (d.parentNode) d.parentNode.removeChild(d); }; }
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, life + 200);
    }
    /* لحظة الوصول: موجتين + وهج على المقعد + شرارات + رقم قيمة الهدية بيطلع من المقعد */
    function impact(pt) {
      for (var k = 0; k < 2; k++) (function (k) {
        var ring = document.createElement("div"); ring.className = "rv-gfx-ring";
        var rs = Math.max(48, Math.min(78, pt.w || 56));
        ring.style.cssText = "left:" + (pt.x - rs / 2) + "px;top:" + (pt.y - rs / 2) + "px;width:" + rs + "px;height:" + rs + "px";
        layer.appendChild(ring);
        if (ring.animate) {
          var ra = ring.animate([{ transform: "scale(.4)", opacity: 0.95 }, { transform: "scale(2.5)", opacity: 0 }], { duration: 760, delay: k * 170, easing: "ease-out", fill: "both" });
          ra.onfinish = function () { if (ring.parentNode) ring.parentNode.removeChild(ring); };
        }
        setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 1400 + k * 170);
      })(k);
      var bursts = big ? 14 : 9;
      for (var q = 0; q < bursts; q++) {
        var a2 = (Math.PI * 2 * q) / bursts + Math.random() * 0.4, rr = 26 + Math.random() * 30;
        var st2 = document.createElement("span"); st2.textContent = "✦";
        st2.style.cssText = "position:absolute;left:" + pt.x + "px;top:" + pt.y + "px;color:#ffe08a;text-shadow:0 0 8px rgba(255,200,60,.95);font-size:" + (9 + Math.random() * 9) + "px;pointer-events:none;opacity:0";
        layer.appendChild(st2);
        if (st2.animate) { var sa = st2.animate([{ transform: "translate(-50%,-50%) scale(.3)", opacity: 1 }, { transform: "translate(calc(-50% + " + Math.cos(a2) * rr + "px),calc(-50% + " + Math.sin(a2) * rr + "px)) scale(1)", opacity: 0 }], { duration: 650 + Math.random() * 250, easing: "ease-out", fill: "both" }); sa.onfinish = function () { if (this.effect && this.effect.target && this.effect.target.parentNode) this.effect.target.parentNode.removeChild(this.effect.target); }; }
        (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1100); })(st2);
      }
      if (p) {
        var tag = document.createElement("div"); tag.textContent = "+" + p + " 🪙";
        tag.style.cssText = "position:absolute;left:" + pt.x + "px;top:" + (pt.y - 10) + "px;transform:translate(-50%,-50%);font-weight:900;font-size:15px;color:#ffe08a;text-shadow:0 2px 6px rgba(0,0,0,.85),0 0 10px rgba(255,190,50,.8);pointer-events:none;white-space:nowrap";
        layer.appendChild(tag);
        if (tag.animate) { var ta = tag.animate([{ transform: "translate(-50%,-50%) scale(.6)", opacity: 0 }, { transform: "translate(-50%,-90%) scale(1.15)", opacity: 1, offset: 0.25 }, { transform: "translate(-50%,-230%) scale(1)", opacity: 0 }], { duration: 1200, easing: "ease-out", fill: "both" }); ta.onfinish = function () { if (tag.parentNode) tag.parentNode.removeChild(tag); }; }
        setTimeout(function () { if (tag.parentNode) tag.parentNode.removeChild(tag); }, 1500);
      }
      if (seatEl && seatEl.animate) {
        try { seatEl.animate([{ transform: "scale(1)", filter: "brightness(1)" }, { transform: "scale(1.2)", filter: "brightness(1.5) drop-shadow(0 0 14px rgba(255,200,60,.95))", offset: 0.35 }, { transform: "scale(1)", filter: "brightness(1)" }], { duration: 620, easing: "ease-out" }); } catch (e) { /* */ }
      }
      if (mine && global.navigator && navigator.vibrate) { try { navigator.vibrate(big ? [30, 40, 30] : 25); } catch (e) { /* */ } }
    }

    var done = false;
    function finish(pt) {
      if (done) return; done = true;
      if (box.parentNode) box.parentNode.removeChild(box);
      if (pt) impact(pt);
    }
    if (!box.animate) { setTimeout(function () { finish(seatCenter()); }, 2400); return; }

    /* ١) الهدية تظهر بنطة وتطفو في النص، ٢) تطير على قوس لمقعد المستلم وهي بتصغر وبتسيب أثر لامع، ٣) انفجار شرارات على المقعد */
    var FLY = mega ? 820 : 700, hold = Math.max(1700, dur - FLY);
    var main = box.animate([
      { transform: "translate(0,60px) scale(.1) rotate(-14deg)", opacity: 0, easing: "cubic-bezier(.2,1.4,.4,1)" },
      { transform: "translate(0,0) scale(1.28) rotate(6deg)", opacity: 1, offset: 0.16 },
      { transform: "translate(0,0) scale(.96) rotate(-3deg)", opacity: 1, offset: 0.26 },
      { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1, offset: 0.34 },
      { transform: "translate(0,-10px) scale(1.04) rotate(0deg)", opacity: 1 }
    ], { duration: hold, easing: "linear", fill: "forwards" });
    var started = false;
    function startFlight() {
      if (started || done) return; started = true;
      box.style.transform = "translate(0,-10px) scale(1.04)"; try { main.cancel(); } catch (e) { /* */ }
      var tgt = seatCenter(), gt = box.querySelector(".gt"), gl = box.querySelector(".glow");
      var x0 = cx, y0 = cy - 10, x1, y1, endScale;
      if (tgt) { x1 = tgt.x; y1 = tgt.y; endScale = Math.max(0.16, Math.min(0.34, (tgt.w || 56) / size * 0.7)); }
      else { x1 = cx; y1 = cy - H * 0.16; endScale = 0.7; }
      var bow = (x1 >= W / 2 ? -1 : 1) * W * 0.16, mx = (x0 + x1) / 2 + bow, my = Math.min(y0, y1) - H * 0.1;
      var t0 = 0, lastDot = 0;
      function ease(t) { return t * t * (3 - 2 * t) * 0.35 + t * t * t * 0.65; }
      function frame(ts) {
        if (done) return;
        if (!t0) t0 = ts;
        var raw = Math.min(1, (ts - t0) / FLY), t = ease(raw), u = 1 - t;
        var x = u * u * x0 + 2 * u * t * mx + t * t * x1, y = u * u * y0 + 2 * u * t * my + t * t * y1;
        var sc = 1.04 + (endScale - 1.04) * t, rot = (x1 >= x0 ? 1 : -1) * 18 * Math.sin(raw * Math.PI);
        box.style.transform = "translate(" + (x - cx) + "px," + (y - cy) + "px) scale(" + sc + ") rotate(" + rot + "deg)";
        box.style.opacity = tgt ? String(1 - Math.max(0, raw - 0.88) * 3) : String(1 - raw);
        if (gt) gt.style.opacity = String(Math.max(0, 1 - raw * 3.2));
        if (gl) gl.style.opacity = String(Math.max(0, 1 - raw * 1.4));
        if (tgt && ts - lastDot > 26 && raw < 0.97) { lastDot = ts; dot(x, y, Math.max(8, size * sc * 0.22), 420); }
        if (raw < 1) requestAnimationFrame(frame); else finish(tgt);
      }
      requestAnimationFrame(frame);
    }
    main.onfinish = startFlight;
    setTimeout(startFlight, hold + 120);
    setTimeout(function () { finish(seatCenter()); }, dur + 1400);

    var glow = box.querySelector(".glow");
    if (glow && glow.animate) glow.animate([
      { opacity: 0, transform: "scale(.4)" },
      { opacity: 1, transform: "scale(1)", offset: 0.25 },
      { opacity: 0.8, transform: "scale(1.15)" }
    ], { duration: hold, easing: "ease-in-out", fill: "forwards" });

    /* شرارات تنطلق حوالين الهدية */
    var chars = ["✦", "✧", "★", "•"], n = mega ? 26 : (big ? 18 : 12);
    for (var i = 0; i < n; i++) {
      var sp = document.createElement("span"); sp.className = "sp";
      sp.textContent = chars[i % chars.length];
      sp.style.fontSize = (10 + Math.random() * 14) + "px";
      box.appendChild(sp);
      var ang = (Math.PI * 2 * i) / n + Math.random() * 0.5, rad = size * (0.7 + Math.random() * 0.45);
      sp.animate([
        { transform: "translate(-50%,-50%) scale(.2)", opacity: 0 },
        { transform: "translate(calc(-50% + " + Math.cos(ang) * rad * 0.55 + "px),calc(-50% + " + Math.sin(ang) * rad * 0.55 + "px)) scale(1.1)", opacity: 1, offset: 0.3 },
        { transform: "translate(calc(-50% + " + Math.cos(ang) * rad + "px),calc(-50% + " + Math.sin(ang) * rad + "px)) scale(.4)", opacity: 0 }
      ], { duration: 1000 + Math.random() * 500, delay: 380 + Math.random() * 700, easing: "ease-out", fill: "both" });
    }
  }
  function queueGiftFx(ev) {
    var t = Date.now();
    giftFxNext = Math.max(giftFxNext, t);
    var d = giftFxNext - t;
    giftFxNext += ev.lk ? 650 : 2400; /* لو رميت على أكتر من واحد: بتظهر واحدة ورا التانية */
    setTimeout(function () { playGiftFx(ev); }, d);
  }
  function attachGiftFx(id) {
    offDb("giftFx");
    if (!cloud.on || !cloud.db) return;
    var q = roomRef(id).child("giftFx").limitToLast(30), ready = false;
    onDb("giftFx", q, "child_added", function (snap) {
      if (!ready) return;
      var ev = snap.val();
      if (ev) queueGiftFx(ev);
    });
    q.once("value").then(function () { ready = true; }).catch(function () { ready = true; });
  }
  function broadcastGiftFx(r, g, to) {
    var ev = {
      from: S.me.id, to: to, fromName: S.me.name || "", toName: resolveLiveUser(to).name || "",
      gid: g.id, e: g.e || "🎁", img: g.image || "", n: g.n || "", p: Number(g.p) || 0, lk: isLuckyGift(g) ? 1 : 0, snd: g.sound || "", fs: g.full === false ? 0 : 1, t: serverTs()
    };
    if (!cloud.on || !cloud.db) { queueGiftFx(ev); return; }
    var ref = roomRef(r.id).child("giftFx").push();
    ref.set(ev).then(function () { setTimeout(function () { ref.remove().catch(function () { /* */ }); }, 20000); })
      .catch(function () { queueGiftFx(ev); });
  }


  /* ===================================================================
   * شريط الهدايا العام (Gift Banner) — يظهر فوق كل الشاشات: الغرف + الرئيسية
   * الأحداث في giftBanners (السيرفر بيكتبها للهدايا العادية، والكلاينت للحظ)
   * =================================================================== */
  var GB_FRAME = "data:image/webp;base64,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";
  var gbQueue = [], gbBusy = false, gbSeen = {};
  function ensureGiftBannerStyle() {
    if ($("rv-gb-style")) return;
    var st = document.createElement("style"); st.id = "rv-gb-style";
    st.textContent =
      "#rv-gb-layer{position:fixed;left:0;right:0;top:0;z-index:10000;pointer-events:none;display:flex;justify-content:center;padding-top:calc(env(safe-area-inset-top,0px) + 4px)}" +
      ".rv-gb{position:relative;width:min(96vw,440px);aspect-ratio:1000/419;container-type:inline-size;direction:ltr;will-change:transform,opacity;filter:drop-shadow(0 8px 14px rgba(40,10,120,.55))}" +
      ".rv-gb>img.fr{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:3}" +
      ".rv-gb .av{position:absolute;z-index:4;left:20.6%;top:57.4%;width:24.2%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:#1b0f4a center/cover no-repeat;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:9cqw;overflow:hidden}" +
      ".rv-gb .tx{position:absolute;z-index:4;left:37.5%;width:41%;top:33%;height:42%;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1.1cqw;text-align:center;overflow:hidden}" +
      ".rv-gb .l1{max-width:100%;display:flex;align-items:baseline;justify-content:center;gap:1.6cqw;white-space:nowrap}" +
      ".rv-gb .nm{font-size:4.6cqw;font-weight:900;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.8),0 0 8px rgba(160,120,255,.8);overflow:hidden;text-overflow:ellipsis;max-width:23cqw}" +
      ".rv-gb .id{font-size:3.1cqw;font-weight:800;color:#ffd96b;text-shadow:0 1px 2px rgba(0,0,0,.8);flex:none}" +
      ".rv-gb .l2{max-width:100%;display:flex;align-items:center;justify-content:center;gap:1.4cqw;font-size:3.7cqw;font-weight:800;color:#e9e0ff;white-space:nowrap;text-shadow:0 1px 3px rgba(0,0,0,.85)}" +
      ".rv-gb .l2 b{color:#ffd96b;font-weight:900;overflow:hidden;text-overflow:ellipsis;max-width:19cqw}" +
      ".rv-gb .gf{position:absolute;z-index:4;left:84.2%;top:55.5%;width:21%;aspect-ratio:1;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;font-size:12cqw;line-height:1}" +
      ".rv-gb .gf img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6))}" +
      "@keyframes rvGbPop{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.14)}}" +
      ".rv-gb .gf{animation:rvGbPop 1.1s ease-in-out .6s 3}";
    document.head.appendChild(st);
  }
  function gbBuild(ev) {
    var fu = (ev.from && resolveLiveUser(ev.from)) || {}, tu = (ev.to && resolveLiveUser(ev.to)) || {};
    var fn = ev.fromName || fu.name || "مستخدم", tn = ev.toName || tu.name || "مستخدم";
    var fsid = ev.fromSid || fu.specialId || "", photo = ev.fromPhoto || fu.photo || "";
    var avStyle = /^(https?:|data:image\/)/.test(String(photo)) ? ' style="background-image:url(\'' + esc(photo) + '\')"' : "";
    var avTxt = avStyle ? "" : esc(initials(fn));
    var gift = ev.img ? '<img src="' + esc(ev.img) + '" alt="" />' : '<span>' + esc(ev.e || "🎁") + '</span>';
    var el = document.createElement("div"); el.className = "rv-gb";
    el.innerHTML =
      '<div class="av"' + avStyle + '>' + avTxt + '</div>' +
      '<div class="gf">' + gift + '</div>' +
      '<img class="fr" src="' + GB_FRAME + '" alt="" />' +
      '<div class="tx"><div class="l1"><span class="nm">' + esc(fn) + '</span>' + (fsid ? '<span class="id">ID:' + esc(fsid) + '</span>' : "") + '</div>' +
      '<div class="l2"><span>أرسل إلى</span><b>' + esc(tn) + '</b></div>' +
      (ev.win != null ? '<div class="l3">🍀 ربح <b>' + fmtCoins(ev.win) + '</b> عملة' + (Number(ev.mult) > 0 ? ' · ' + esc(String(ev.mult)) + '×' : '') + '</div>' : '') + '</div>' +
      '';
    return el;
  }
  function gbNext() {
    if (gbBusy || !gbQueue.length) return;
    gbBusy = true;
    var ev = gbQueue.shift();
    ensureGiftBannerStyle();
    var layer = $("rv-gb-layer");
    if (!layer) { layer = document.createElement("div"); layer.id = "rv-gb-layer"; document.body.appendChild(layer); }
    var el = gbBuild(ev); layer.appendChild(el);
    var hold = (Number(ev.p) || 0) >= 2000 ? 6000 : 4200;
    function end() { if (el.parentNode) el.parentNode.removeChild(el); gbBusy = false; setTimeout(gbNext, 150); }
    if (!el.animate) { setTimeout(end, hold); return; }
    var inA = el.animate([
      { transform: "translateY(-130%) scale(.92)", opacity: 0 },
      { transform: "translateY(6%) scale(1.03)", opacity: 1, offset: 0.7 },
      { transform: "translateY(0) scale(1)", opacity: 1 }
    ], { duration: 650, easing: "cubic-bezier(.2,.9,.3,1)", fill: "both" });
    inA.onfinish = function () {
      setTimeout(function () {
        var outA = el.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-130%)", opacity: 0 }], { duration: 450, easing: "ease-in", fill: "both" });
        outA.onfinish = end; setTimeout(end, 700);
      }, hold);
    };
  }
  function queueGiftBanner(ev) {
    if (!ev) return;
    var key = ev.k || ((ev.from || "") + ">" + (ev.to || "") + ":" + (ev.giftId || ev.gid || "") + ":" + (ev.t || ""));
    if (gbSeen[key]) return; gbSeen[key] = 1;
    /* منع تكرار نفس الهدية (السيرفر + الكلاينت بيكتبوا نفس الحدث): نفس المرسل/المستلم/الهدية خلال 4 ثواني = شريط واحد */
    var sig = (ev.from || "") + ">" + (ev.to || "") + ":" + (ev.giftId || ev.gid || ""), tn = Date.now();
    if (gbSeen["sig:" + sig] && tn - gbSeen["sig:" + sig] < 4000) return;
    gbSeen["sig:" + sig] = tn;
    if (gbQueue.length >= 8) gbQueue.shift(); /* منع التكدس */
    gbQueue.push(ev); gbNext();
  }
  function attachGiftBanner() {
    offDb("giftBanner");
    if (!cloud.on || !cloud.db) return;
    var q = cloud.db.ref("giftBanners").limitToLast(1), ready = false;
    onDb("giftBanner", q, "child_added", function (snap) {
      if (!ready) return;
      var ev = snap.val(); if (!ev) return;
      if (typeof ev.t === "number" && Math.abs(Date.now() - ev.t) > 90000) return; /* حدث قديم */
      ev.k = snap.key; queueGiftBanner(ev);
    }, function (er) { try { console.error("[giftBanner] read refused — check Firebase rules for giftBanners", er); } catch (x) { /* */ } });
    q.once("value").then(function () { ready = true; }).catch(function () { ready = true; });
  }
  /* ===================================================================
   * دخولية الغرفة (Room Entrance FX) — شاشة كاملة 5 ثواني + صوت لما أي مستخدم يدخل الغرفة
   * - البيانات بتيجي من لوحة التحكم (تبويب 🚗 الدخوليات) وبتتخزن في app_settings:
   *     app_settings/entrances/{id}        = { id, name, imageUrl, soundUrl, durationSec, active }
   *     app_settings/entranceGrants/{uid}  = { entranceId, expiresAt }   (دخولية خاصة بمستخدم)
   *     app_settings/defaultEntrance       = "builtin" | {id} | "none"
   * - لو مفيش إعداد: بتشتغل العربية الأساسية من ./assets/room-entry-car.gif و .mp3
   * - بتظهر لكل اللي في الغرفة من غير أي كتابة جديدة في Firebase (بنسمع على rooms/{id}/listeners)
   * =================================================================== */
  /* الدخولية الأساسية: صورة من Cloudinary + صوت مدمج جوه الملف */
  var EF_CAR_IMG = "https://res.cloudinary.com/plxoihz0/image/upload/v1796174947/file_000000003afc82108c10296724824e61.gif";
  var EF_CAR_SND = "data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//twwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAADBAADtjQADBgkLDhETFhkbHiAjJicqLC8yNDc6PD9BREdJS01QU1VYW11gYmVoam1ucXR2eXx+gYOGiYuOkZOVl5qdn6Kkp6qsr7K0t7i7vsDDxcjLzdDT1djb3N/h5Obp7O7x9Pb5/P4AAAAATGF2YzYwLjMxAAAAAAAAAAAAAAAAJATsAAAAAAAA7Y0lBnr4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7cMQAAw08RPpNJMRBvgshybyY6JQK8XBmuVF3VpMpYOWHA22hQQeUgesnSB9Q/jcvZP3B8TxJg+D+XPlFh/LhY4IAANnKwfKBgHJcPiAH8Pl3vUcEDigwo4ELAQDAnUCZ8oGIYE5B6wfiABuKHBODjj6w+CETnwTZ2H///D7NX2YNoHxVhrRmbeRmhJhhQCXDMtQTLSP2VAEBAkKTNPLnAohMRkjDHIfiw0h1OZpmKPTB1wxBPiwu7Tsk6Mk2hp63JZcRgQNtVMgVINFcTyCkuOaUooYGwXFgiq/TSnICxUCXD0ua9rkIoTkEqZ1qaQATScXJOGOTM22YiTfrTHPMS5NqGmOfEuNGlwMJCUMKikMhEeMnBcOWETJUU5dHO1WzDSUxgKNzWSgeBw8AAQYCAEqMMJRsMJ3/+3LEJQMVBHkIT3diwmkS4cntsPjqTVWemSX7L5LUjDPpE/EpXJG31ft55XGIbl9TsShycsY0mGe74jDMEDaCkWw+5l7EpHMUdGChh7M06xT8zQdD09LLFxRTnaBdTwVUXW+UMFXh9G4M3vp856dTH0rHiQCppKy4Gua3sZeY9RlzkpGhgP6ZRAEZiyCZmDiNIfAYHGaJuqQc8LGW1Rk52BwoxSXNvCQyRChEZiJkAOZQGBAoYGDBAwvIDBz/F1gwCZKyxu4YAS2kZ6ZjobBEWHiSDQf9EiJjUzZ3MCZY2hNw+ojap3zvZsQxyHJGOThi1Z5l9pFGpLsE3LbRMDOxRKrc1XTNdGK0P//9/TUEjICtzPCOeUzey/jcWWeMhoMoz71BzPXBVMEcVww+gJTAcFWABofndmMl5//7cMQWAxPgxRIvbSnCSJLjie5oGHy8TfpmKGcyIAlGMnLzTEoeJSAvCB9Tw0muAAQ1JOHxUIGhh4iIDdZZmGC0VTyuJvrB8enB9UjIySfkWFfUUJ0a9N3N++EIOnudj3uUSQhaOXnV1VbBtb2vPoGhY4cai02qiMRh+pM1Pz76//t1OR/p/+8BGlMGxLgwURVzyHvPMN02DjDrIiNPG49PUTvqFMNkA2SQRbAUYDZJlrDNxtSARBco1gEyQJaIOHpWBUcGAEQS/zFZSyufYjDkNMsj1mAJTP08BWafCMc7Y+pyvlSTuNnk3fvY417ncM8/+3bA4mCAsZDAuw7NkDJkHzBYVMCkeFCYAUsi80ME7HNdjH0v/v6f9KoFzMXiVMbdtI0CDDTS/EcMuQLwy3RJTESG0MNkLwz/+3LEDwOSsMMeL2jLgkEZJMndGXGDxGjE1AfBwnpgmgnHkKHTUmmXHRZmdxNaC600pYmyvGgYiexgQh23TKVovMsEg8CKU4sJeSu/0Pwx2Cn1p0jLHkwKDUGOI5emfEWNJZoz3Gb/e5W21KvcrSceYQYHm4kdemcKIKrm0Y9bx7y6OLzHsJs9Or3+zua490jw1keU0LIUzUNwSgA05JkxNJoeHQAIyZTrsY3mCYfgoE1DEOTKmQQwAgw4ZMOAgpMYwQJAGRLrdSZIgdMtiDqOOQ5GYdl8tjd3OdkdB9Zz5ILQBpX9kq0718p9ZDJbLaO0V/XJs7e2tmzfFmVjcl1uVMW7bwS/8AQZJ+1b8Y361q6XUajO/+va/U/+x+4AJOWw7abz+2nM4yA5aFDlK835ONZVjBAEwQZMWP/7cMQOghAQhTRubYOBuh+oXaSN5AjCVg5UQDFgAh4VAGlIWl3HZUcVWZKUgLHqILF50S7LkFYxbEe2xufvbb2zK/87WlaOR5SLAyD6XD1BCGA+IGvEYQYJAeaHRjBjCiUlxxwsVUlhYEC14mHMVyZUQWp37+6LpoCVG25YP+TOHgSIMQNMWJCp0WThiuGww4hyQdM0hMEYFjEHyBfQoXPAEPWYYkPYvlEKDIzsTpzp+SFhRSvaCURtumjTLZGBGhN/D3blnfzhHlTLpTKdNvz9D79Bj2jGFq0xOwOOUfTCceQO6a29jAHNgekOp7gN628NoXAM+z6M/UEOzJDcWgEC5rhKYMdGZABQFGsK57FGfG3mhhRcAyYJSHHg0KA6QDzF42TsKcmbf9mIRvmIivJSXA+nOSSfnLD/+3LEKQMR8JcuLu2FwcOO6AnNJHzS5xCaSNRRuHC29kKJxjNivE7O1Y1pJIdPig5ZQcROuF6iTZ8841YKGTIecaauGmNQpppElfdd75j7mN2epBJXMi1kzG7jZwdNbj880Yz+sZRGYO0I0/S2LRoTlQpzGAMHNago2k46EBPopfKo/HE3Cei4WMKAgigMObYRyVV8pZW1823zbYDqxUwEVTAHSEwEGDy40ELERiGX5AYQcitIulFOYt+pUnEAslj9aKV1OkH0ORlSNkg4M82dMxzNMcwnKgSGHBlM4BVKYWGjLBFR6OT+MbETBHE5r8NHABCYs+DixUS6H1LOvtlKHun1wu5p/2nQK6BcXj4T16gqmI8OPQwlJTGRGqHy1Uvz2+rbaP0cZtzP0rTa0dtvM5DN3rPEww2uAP/7cMQ7AxKAvTAO7YfB55XoTbyM+FlDiljhix4EgAg5VDQXnLHklIpZUxW/FuuXq//6aAAlHLTkboxSjPQkTZlExUiMxVjMQ5bws4IWoaL3qYpEvOi894FENTkCeAbhmLW2m0taD6TsPWLsdv3dUtHFTPhXeD1SMKONX/IerWT8q/kl0EVQU0BhgLbEnyYEICZY4bXFyC2qMkL1FzQDqW8cLzM+siwMpRy8f0tQBTstuC9ebyFm1KxhRiB/zSoEQ4GHTYTaHgE7ZJGGLvEvxsrKVVTKlCE064IvVgAjCsQeaqHMKgYsI8XV+o2SHDbyJwByTamEIWGGAKprWzTQiVIjirA0DgsLrFEPGJpTNG4n0TWfavepTdA107a1cesAzjlYOODI5oBzWZNNfpswiHjEtjMBAe8C5Y3/+3LERgMOIJ1KbeRjwiCUJ0XNMLhwMICmqGOSCkcDJ/MLC4NHoxxs5HUA9jnCHbfSKMPceLuosGBqXh5JoL2JaAeKllWoCXc7SVlhG4zmbZR7Gz/QU73LTeGbvkzQIuKEGBdpIOAIwsukWaMRDCa26cmVNqJaiZAZXW/DrHGL///01QAFk1vAjFjJOUMs1EZzA5CMxk40KOFYwEWkoQBmeyYcCqAgAKfQs8vdWQtEJAymJhASZZGg5vnnqYi7tM4UDRN+XfsYgImqPDsVFbEzBOlzxqeOU5IlDiZIWtxvqy1NVxy0zb6VfdPcLdNVfjGHjryAGG4FMgEc4umXabP3nu8mbI3s2t83M3Ui0ZFpJmFoG5AWadIZoAnGDyiZmQBmoOzF0TBCmyGDHRZM4mAJotcVSWara3kQ6f/7cMRbg5EM3T5ObQfB7g5oSc0kuPsuLA4hPQe0OUipywoHyErY/Gnpk53FGcRrKS1uhGGQ2QBQEDAkEgXDAYhY2DoGKS7VSZ4lW9z72JWfu4ZNkF2ZC0Yu9EDwH6E1UNoSARXj4DjjMDcNDOEDbABwICqLdhYSsGuOL4okuupBL1ZjNmRz7c4HQRmgjUtsAwCokwYKEBSQWFgwGDopXmViAKSpjSClGPCTnWdWZj2eHD4HnxZYHOBkkOMWKKHG5F+3ZK0VSq48o1B5Lfd2WId9QADUYL3HMthyqEZmmHpMGtXGVTBiYAnlnmGEsQaegSWqowqiw1raUjdo9K3VMPAHoAgAMI0RUmxk/PigsnTK+NIoo2kaBEsoliSEkRnSoufEJAgBg049UkmRg2TJi51hdQBY8stiydb/+3LEa4MN7JNGTSTSAeWOqMm9JHh+IQ9WlIsl1HRaer4wkjHRq64AW/M9Tzohc5FOMOSTNCIDHRjRuFg5vhIPdtgs8sWHlfQGuaDmlPlALJ55JYOZ2rRxnEnxsnHSA+VIWG3JTJL1G0okt9daWyD6/XbU0RQTU08yO2ZnHyvnrg3e1I+RnMyvDkrQuc0nnhhhU6t5RGUCHVDrBsZrMBa1tPHAOYl4nbrpqUoJVpsa2Y6WGiCBgIeYGAkRE8gkER4wMAbAlW7ZZZ/4ZeF219S5uJhieCgwuIvWkhIYORJ2SurMDLyuTlit2JY8X054mrZnQCFkcaamaVhhVsSb9sztnfN6w8Ez5cQjnywq4ykCj4vWKIOmLCgckEwzUwMJUinT3pdb6k0AAaMuPDKAI4QIMeRjEiYxoEMR4//7cMSJgw9tF0pNpHSCDRaoxbYakChAgwWrd0ww37QNZ0gPVHACWj6SSH5c8kIRlPgdULK3up2VRGZ6MyUuCWiliYfcbJJeFwY7tlC0534V3nQScCLTENlQim5ZjQ6yjeDx17kIn4vExMocHoUNODDVqvYy9zib2p0CKTggkDRTQaojCSYwUMLXGGUgoygtQ2qqrUkqWJXncxf+SwQ4EQgt44oI6i+ELnuGmUKxO2LMRPxZndL7o3H5CefKvFq1MDRMXeEv8BRn8n05K/SXPyqeez67dD+W/vLa/Qy6K+//X/7vfUkmTqstrPpYva35eooAWvGn53n47KBUoyidPAyIRYdA0tS7iRzJmsxSEKqvRPQRaa3EncfuPppGaGr2ikaBAcnds4o3B7stxY9lFlRApVilNvkiUhv/+3LEnAKPDI1KTeUlwdwQad28pLkyum2Y70CFQ8dEayD3Li6s6McdOKa9kcx7Vmi0MrWto9li2JSuE14E7gAGowWFMGVjDl0xkgMiNQMjEQIEEwsKCwA15dgkHxF0X5WOsJgzmDn9cZyJp9WjgkkFhOXPoLIFxRZIZ7Z8jPMsT24Il1Wt7nKZ8x+qK65TLXoSIncpSW5kZG7Ouo90wVpW2FXQNMnS6IRDGKqZ7DLbKHbPuiUABaMJrOWxFYRrAxi1JWnDDDCBDCxwEMXeNsy36FUj+PjH5GyCVs9oITCIunMcoUHSNklLHQTXHyBREb1dNaIolJZ6/jPfbCtLyGC4wmDSA2RQBqAhc5gYmBiyBVNgi8ayhcO0o3HRd5ciLe+V3MqrUq2sACFEAAxSS3ToBSI3oD1/NouxpP/7cMS2gw4gqVBNGHRB2BrpybSKmBgLRuNy8a7GdcR6tSx4lou4MfYbLyOxGKkU7D2IPhRMME4NeupFkeZ4IMMJQqoFRizedQ1YhRGSaDSDKCJ14+4FE7bV+mmTf5DT3Ns00QBMs0Db4QCLxlAGZ4YmzB6Ghi5kYuKMaJgtMhJwAgV1lpbRCcrkSG1dpetgL5IlrWWFaAIhM2oMjkMu5DsQYfaFAWFUQYDKFQVEcxsBzolQpm2B84aV5Q4axGZn5IUbZdiEVI7FNOW10lkfkxGWtI2YJBxDtDYsxipg8fOTV7uyoSHrnoqmsX1wRF/veZ3Pza6maRHpM/KZuRBjEpAJ820kVvr6FOYXFSZIVeR9UWFxaEcsYm5GDvQ6lGDmBj40YGFCwsCkIaMCgFDgR51AUJj9KlsVWML/+3LE1QAOWIFQTWUlwYSR7DWHjPDagm1CXpguG3jdQEmQsOA+TAHNERiQsSEgGRWmzFFqDUoINbxFNhYsyUxFLHE+AsGUJ+Fanp0crbCRoyKKVmSl119zRJ4hj8nuc05m1Ib/YktIdxbI/X4Wlqbt9Mji/skDevvz2ABGcwQKRnwAacamANIMcQoRkoWY8BGIhaEssCIKD1QGFAiTiFK12pJ2NZjyxW+Y250nU+hxGQ4zkvVq5J7T8SyLP47L4NLjzgygzhISmyw3Ck5TMuiJzdFnMYixum1ZPgaXjKmW5l29Q9KMrP3u46IPF/QIJdX6WS5cuLmmJLszIiC7YmrDbbAwQBiYDCTpgALKjQ9zDTDF+oMfoQeqbBaxi4YwIbJWa5mKJwEDBzoKii7ynLXhkE7KdUNs2gt0Yf/7cMT9g5Xxh0YtpHcCLiNpybSOmZZ+vmKS2ALsqhuHpU/SgIOdw5RSCz4DgmR98pMo84Yh8VhkGSh6ER/ghxCwcyataGHhkLIvuTtCco7JH43sWHbyYmlM5d+SUFUP+vd5u5Z/F/SXPRi5254L5uOOMNoDhnggaQADAAGrxiILMTeJzMGS+5gQQYuTCRoHgTzqVK0OSnbFF9M0jTtwNC5PjyPQXHKWC6EwIxjkan4pNDxslLBU+oohS8l0Pg3OSDvtZ7k923WBQTxwNGDgqgoDFhHAkVUfDKakDfrhj3QJkSqyfCgQoaTf880a2TpgmE5fSfiqguXV+0lnlLi9d4zm49Z7p1AAGYlzG0AHeKncHqoizcI7ETJ3QMiRaEgyCNw10JcunACvWiT60G4N5Cndgt6YBpH1JFr/+3LE8gKT1P1KLaR4whCuqlmjDsgsEYdDMua8HUCKJCTjkCqokWaLo0aaY8y0aNLVCPggnbeJS5/qJ3XUJCAYCtBEmsPCiOjxzZtP4ilQeJp5p04/BaBwIKCBJ0OgJTWjZcDofEgwXKDyBBgsRoeXDbBLGmmN7v6tCgCUknCGgvILkkdIdgNWlvG2TCLsqEPwn9H+MOYY6LjSqIwhlkO0ll1JdFb1pkIZRDm52kRyIFiS6imQEjQ4ijSWJJls16W6p5chiQo5mHHOXO+LYhahoQ6h1u6v3kbWaJIaJeF6lC4WZMqe/zFBHKmV2cJaHfUWwyRZegDyVOhX2WIoGtEAAAllOEGBkkGMMIlRAKIgwsqX9ZGDRFHGSNokgnPeW4+EKb5woAXvbjE29lI1px5fAQBEHkLMvsh5Ef/7cMTzAhG5JVUtJHaKXqIqCaSO2AQQo0ci3NFbtFuqkDO0aJGrXyDCc9U1jepc6bRo1lGoQb6fT2Sx58ISIsWOmS6zJb7kZEZ+ZM5Jm88iezB4P39sz85fg9hUJbVQpR/I0iX9Vx6rM5UAjAUoFlxyI+CzI0UUMnTDB04wAwR2T3BxwYYAKUCwiIwBiI8HyJQtB1AamGipKAoBStdrTFnQ9aUNVQMMI1EVptbl7T3kjrNcJuVDm6kUE+IMnScalbD1h060/N1jccDjjI+v3QIjyP33He1qi+7J8xvMdkuAzBAxJgIZ5UAx5TTdJnm0XgyoLR1KBt8sjS5ELICjAAJ1ih9KoZcft1w6OOgRbxQs20TlujM3sUymauOF0ItH5HkWI1TYSsjKcw4MEAETE+R5ijy8aAJmVGj/+3DE8gEQlSdYbKR2ikAraumUjuGC6j8r3WEZgnSkO8kTjT2RyWNebR/guyb5XEtFxNbQdwlLzgwNi0YKDta3VAgUSg4kPG30nJNKOoOmQa0D2l15URhhn77CARDQqBhig2ZHHnj0FHsDpu5qcMjXMtMLm3aU9trdmpXqtY7S/2t9HUoAApFLxuYD6CHc2WAEYAaU+C1BQQo2XCbVBt4XbZusFKoIlbHHzgiHobjrP4lE4NhyiEYBrlqx1vA4OGNRLVqC8dQwnJ43dpfa2bVE227aa89KSW9etMzVTOiANeJQRyhsRFE04yaF/z1MpTlMmGsz0LLNszM6Jp+bQ9jISg4qHx9JKFJ1RVQVpXS9fvs/bqCIGprjRhVoNmErERMhgqTBRo2hPGTBABdpsIKCU6oCoDp1TtJb//tyxPmDll0xTC2weMIqGKpBphrISUpiNBWjEHheBf9BZjEHhQMJJ3hBEmCj7qlxyyOrPJmDdadLD7lLwd2apdbRSZozrPHmNU8tFQYY+3dO1+bU3z3bar4ZCA88DoJhQTjkgeKIBVoeSeaUIm0hTXdnSpIqzAb2gU7Rbtft93YfslHa6iIYAYAZOZGOp4ABTFxQaCDNgBwCqAGBhQsOukrUg6j6ztJVPmAZNLV2spf1za0FwEvSMQ4wOPI3AZjXAEx8fnJOE0QbGj6VLhso8uj2cHmuD1sdlqEiY7z2CjHc1bqrNFlijFaAekounhFI40hjqIPcL26RIwJIhJkT4iOCZzTIDDrg2mGRcNsCVvusF2NfTwPWXqZ1cxsprj1BGATYzAADOxwdhTIDGFjjK2jteX4jQB8VAYz/+3DE7QOR8UNUTLB2wlMbqkWmGtBcI7KaR1v0S2wzePBNOKtnRasa+h4SkIhNnkuWBUI6iEtDx/O8rJqBLU3bN1Jdj9hk3tL38+/tLzEP91u+/sIXS9KfS3tInrKZhbXzsxrrf5pYFm5qXuHvje75CGYyyA3X+4pztOlf7QECJVaAoNFmhEFRgKhhYOHHhkYyR7VYFH2Bq1MAU1b6jYC0512dN3r1IEglrLsQPA8Wgt6Yk1oeOKzTtyxEnIiVLziNl0RxEi7Vidzb1Ztq0kQkpA1hh+YkSrbhJ0BM4ShCHui5Yc9ifFb5hRMN4iZ19CvK1Pi3yXPIrufp+s5+4NT7MqjNW+Xl8LOd+qgAFYkVBMhyemO8NoA9MHkAVMLEFsFOxkpE9k7SA5ueWw3VWRw6BTtv5Yy9fC1a//tyxOyBE0z7Ug2wdsIJG+tZh5l5N9YdbZyJ59GBmGgJGPC31qQ2Ias0kXlV2lldBPxr7gmRHnoIhRAd3NwW9xcqhGR8RBmx8OtL6qUIGrWzXHItDN4vWnNBqpy/D4ZIsz+0pu9I+lnD5Z841L6bMYQLbbJSx0eM/Ab5MhCgTDyfdr3ahRfl+hUAS7ovdFYRVBg7SZMMYMqCDpEaTJC4Iqk5UJClTq2uusRc6d6YbInxTohxzH/lr3dfx92mddVvniHpM9H4hurTXmyaaAymbRO0FzSAmVSapqnGirMkhhiqoqzVUURC5fI1eO/zWQ2dnMut7Nj+27lEXPSZeC5M8UYdDSixYEyFjEh5DA0DI5TjQ4gkPMLjyaFD7gPruO5xFzTX+7QgAEptxfRlGDUigSiKWKvWlrOd1mL/+3DE8IIRuVtazSR4SoYy6omTD1iqdkRg+CXubA6Y46hlYH7fCfxtQGWRiZ04JseDDfU011W1xHuJ4YGCGP13I9FlOEiQjCmftmeSrlKaFFrS5a5PD8aFBEKrMDrVsPOJBQFDRcNjDLuFix2FQFHpiMC1WZoFyEEz5jKTMc8PYAo46ooqlki1CS+5dBWduVlcdDLJawyTsGZQxd0H6fxpDYIbuu/C3ZgCXOoUYwxGatSL0g2MhZMTLHhSXcokogk1NGhlCjxirRJMwqCf+wVeQq30B+bSqBAvLauoO5nDhFdZNhbyJQYSCQilKyCZBhCJSKs+qwNkWbdZBiA5ZZs+ZCg0/Bq1poKmgKGWhlt3//+oTXz0CRS0QBAF5MUqBpAMMmeCCp9aaNaCV3BYU4aaqI8Bv8nXArbP//tyxOqCE4TvVC0k2EHTnmxdh41wgja37qPVxRB3pyBMo07swzQINF6HrZxJX+tCswMj0qit4fUFXaJOzDji429JS7SeuT1/ZYhaWNXiAQGABJFo51EBXe1dliIawJU7E+xVR8lpOfiXGhuwLhZAmhFiTwHKj3sVYwghjELA72pqRPtjWOarVAVu9y7nKU0jvgzGpjCEDFiwKFAAQWQhU24iB48KEBZtxoGuZDkv6H31SPYg4KgT/wE1Vp1A6cIlcajcZkj/TyWoGmNYiVPIKqIqummBKImZXFH06KUAVat0PEyTSItSq2TqRk2nfIOyptqSBoconmX+aAAuLgYLNFUDBips0IUHUC70IhcmVGYDi7xW9JVjt1tVGKv91au5OyypMAnARCESPNBcWYRSik9YESJ9IHl+EAz/+3DE9IOTmU1YLKR40oAjaoWmDxBMMVsKgG40Nm0rjKeq1nReFf1hqlpR9+HKapNv7Lom1l/jCiVqy+OyeUHjodRIhKRSGqtAWJMXWRUZW9y8jUIsMo576BBgmmQMUDXWoZYVyxJjYrz6RlDiyHCu5TP+7DlvsU88c+4gbmIla0dgJF3MiuO+w3Js9Df7+MCaAACXdNmkdjEkTiCVsJjyh9PMrDHhvwqorSwN/30SMiT8wJGmpR63JGmxWnydmX0j8xaZvyKAhwYKpGcJbGwCAxoEWOoPJpM1G6UzF4YmlW2yGLCQlLBo2fBdouk007IuvCawXlhg28NnnhZWcDCxxYsp4AyaweitDmiEA2UuzT/3UuVprZocDsaQBgviiCIxjFEBKiKPj1r8Dj4Qv9flPCo9DT/Mmu2I//tyxOgD0qzdVg0k2AJJJerBpI8QaXk70el9mNQbFMnikMOyt4xEyyuXSmNMzjqAmyOtsKzRqWM5dSSDBFYG7jrFEqRoKRhsESK57hOBsttHYKPSWHrc/nPbGxVzVpn85vEe51u0jKrggCIF3grc06XxQXcoXUwSCmxqagIWOafGVG481M5EC4wsuYEmID4GdpBuSDiBchiQ8uT7jA8TZOx1hi5WKv4u5oDVX9g53VFXWm3+U6lEIcJjAoRKwr4y+XMleWZqOJLKOu/0OEJC5RNUXevBZdI+0EgoimEHk8BFkrtQOD4M1MplN1CJgX6ukjT68yefGuHBwRDxwWCgDWDpkiJJAebh0/ewqSeLEY1mVeBXPQ1BGZBcYKWNfgmIm8yLl14g8cxwAIsABFtyWRAhba3FK5xX7+v/+3DE5oOQUJdaTODJwi8pa0mUjwj+uNnsaQBqZGgQR6LCYqRLAZvMVW3gahUN/kFPlKAU3m5u9OFdBwOExnHYSvN1dUL9KBlyOvTPBhYcoABguY0hoSs3yrp6hYkljgWYm+zFHKXMbL1tQMSktXUEK6WKc9KlouyaxYYODigSogkAxEwNBL+SMdVMtpLWHXcxt67/KzVsX2kLF5RKo3djONfODYa5ToZBGcTmpiAIvGKWmjMTfinfjZ0KMDK1tKMcrLQ1WJWlnRwCA1aU0FNWUJoTPjsaQXl4Wk6C3zC3EA7sHlQ3caocCrGSTbIiCr52XbZh9T6b/eQOcRdUxBkXqdh9pMDIIln/4xCRhAgbMA1B0gi9IMG3K2BkRCgVHV+RFJbqzILthYu2rSVISKRQ4+MttPc4rsON//tyxPEAFZTtVC0k2gGrF60phg1wNRK04joR6y+cifWbhQiShMBySkdh5HYi99y60z2JU9uJ5TWcpzz5BOULmVdrNzNcgiOQe0wNekjCSjXNe5ZIqln5xlh4bNmelZRVyXZuy8QFN3OOe+VZKa+Rbd7wSkPO12Zn6XPKKOiG3xHAwS939n/1KgIunu0CGDbBMOwe8M8MgKFoQMA0NG6KlryEZdIYmxiTJetIe1grIV6OZSRBrDzz8ASJ6nEp4BiFRssbhoGnFDM4CQKhIDw0KCrJg0FTsCeTCyDaP4qPUkYCc0dzJ/9bMyuS7UZu7a87TSFBaCCVdxsFp03lT4dTcw6vo68PLgcgWgYYwThUY6eeGyAQmVgdQCX1lKahi7t+5qK/1KRsQIzYQBeleDtljkzhaBmCa5VQhhT/+3DE94JTrZlaTJh6wnsvK1mTD5jFymDsPY48ksqLyfmG7D/vO4tPM5Mioa+VFP0tuvayqcboPFS0HAHHSebOQRBa84mZbOdaerhZGwRuLMpGLOZlv6GkgMExOHJMKpAaWxWOsaXtOrY9iK3oFI9TxIimx4vMECzSb44Nm/jxiTRsOoUXDHE8n9FlkCC9Edn9lCwanlp9g50n8ma9Vusnd96YhH4cnpyapburNPEZ2RxsYDTUZY7MWmWctfkucfjAqTEzcPXiCNmYKdCII6hkzZ5pQYM8qz5HUKPkCFp1F3eMaECCig6pepUKzKhSM1YihtmSdCWYWnwz5Pcb0i+MeIaxXvsBMuf/W9NyWASgRQVckcAQMwqJFmghOJeuSjgDAKvQxgi6kO66hjK3ha0z2EqWQlxIlK1H//tyxOsDk9UfViykeMHlmivJlA8IV8wHx/2aUGEJkrK3ebAsCZhKVgJA3Gj64Mazuw4ZXQgBQF3TKtwJCptDJ5CoyKbaTJHjP1DF8bWQRSfd7BjF0G4Heg1cp121YyFDEuBRwsRKjyAhArmDkXhlp8oWIoERcWORhB2G/dIjAOZoGE6GPY3HD2b9jWUAUxRi+peaFAVRgGwoJQw8JAk5gyOzNDRNJ/iUqldR+Z5N6OQmTSmRPZB8fnGqOXK4o8rcotYmYbpKeXPsSiCaQdLblDaj0xM4iwQlhhDVcosgcYVCjJZbkRY2dmiMhaiDAKDwkCyxMKgmeaBRMGnAYSIB0wPF0UFF1R8o8iHWGkRr0mUrbuetlQn7PM/pvS2nOZAnDPSclOMk90AVmDCxIUzDHEKHCEBWEABNZX7/+3DE8YMRyTdeTJh6Spme6oGkj1Cum67KZsof+JOivRxvfiBWJPPNu3GGxvVLoo+9l/5Wy4cpSbdTCkiU1Q08y0qUQTImyjIiQCjWSYwhaTWIGpoo3Gaj4tJpxvOwu3ko4hR1yuz65Spvb/fdJaQotO9OJBRp9JlLaA+OdFSimgata6vseJZhibXUKFd6jTteYSoAAGiBLsqQyUH1EwnGHlltLgLLvwueaiKHaMOVCnRlzQYhlbjLc7Etqyt9b92mpb7t5b1WmpmrAItOHpyXX+/F+iCmTK07UWi+cxeSjcMXKKW3DStALG0UhDaxotGBVS5PXbYTY9hwfdGHL15sk+m9Fq26fVAkAFNxyNCxh7IWnAYLQsCRCSebMlSrtuF1j6nUdf1qcegp25v7sIm3ktyumr4VaOtL//tyxOkDkgC7WC1hC8JtpKrBlI9Q5i7lrGkh2HaEUM8k7nq9X1eeJRt3D2Sw6zySYBiTK0vHOIuXplA2a26V2lNsDcdxfCMNKEhtWwz1oHNKNCLiCQTiZiFTgtZ5N5tpDDPO+7TNVpZbUSz5EX9uzArr0coDC1IX9oimGqOAadySAzNAiEcDjAYABztW9kpaGGiZkoCPAm7KWIIUS7rpwKyNMGPyl/GkszdZeEolkocOmlj/ShtrDgF5gVcpIef25nFGkhH7dxFjgbLigzSuNHaqFXAss50XtOvoXu/0smSHD/MUulb93vyHF0T+xt2r9Mx6EIQrokOsF/BjrqRbx+fXQsR9c8uHv0WbA1yEOIHjYixVihGy/vnwkvWTAxFM1elg4DBHYZGJNpsGhQzIGCsXFpUOwlWVAW//+3DE5YAOjKVeTODLwkCt7B2DD1EQ5VEuX0VgibP5OqKNRKKQWxjGW1/guGKWNUEthy/XsXKzTI+6AjXaG7sjp86XxMymiiSSws/KY3cKH4YvF2NDeVxtUDqSgDBkqXIIBEaTrDB5KbLkplELZccW5C5U8MFLV0WOYijAqDtFwAAIAmvhwiCRvEG2bmcbylynxQBvWVhU7dSs2iLkrgeYhqMtpWk2L9vE1DVNZykuUvjlfKN7sa/Ch5KRJ8qpL2O9SEesTI72yk8TlIg58EzYn5AywUctIiVckSkyAgOmcS5600r/v651A/RsgjxMhn52O8hbzKN8Zet71quu+b/dmJEkFuSW0MUIpJ0IlgAKvwoW2kpVL4ShKCIOYsqlemQU9DDUCZZ1aBr9+/NWpuLzdqcxpZ+d3eoL//tyxPUDldVZVC0wesIEF2tFlI9AFWqhyhNvneXn0Ni55n8WBhSc0SdAidDG2acyaLXRC+kqpaFQYfUtKJ614ZMuYtCbsLOjO5kR6G1zP8vcrO651b8h+d5CtIjbPZM9guOoUd6t6MEKANDkQxwQRAhsMDBgI2GFgRgRglsBS/RjpOvcwcFgMHB62gw3cEiBGuoQuCLBDcmfrZmm9GgOGolQO+kTdikLbaYZNGZuMS9qj2srKoqCmCmZVuD+EXxWOLMd0Awevc0cUn7KxhYssnowsiOqm3P77NIqtOJFnhIlrJWPSpvUQiNj6xsKds2EuLItCY0JCkYVYWGr7mxZbVPNRuoE4WX3VWFkSyD3HgkOEat0AdPrigUdsGquS/J0Fh4OQBrQ8wismYq1ewkI0NXE+uTwsCoo/cf/+3DE74AQNNdhLBh6SjAvbF2DD1mu0yGbvU9bFb9uvLc4xIozZjNiI9u0OqaJTVUDdg+LU3bm7IAjZOuafUS1Ejm07lyos46WUJRk+bSQKijpdMq1I8hFINjhGgKBG42+AGorFBeoxcL4pRkyQDfTAAAYgKOSWbLGigqexQxMceKhPeUqAlQyChYsGOyj1xjknfHOPJplsyHe4wZ4cOIlrS5o253iWJDZTQBBNNGHVnTLRoo8P5oBhQwSiOalGCggIQZTu60jOMqKpFmxiOpj98lVZ3UWw+1eTLyD2zfUeCWTvgvZeWtb7Zchu7PNLbbtGj2+S47obZAEuSYO4FbYYmgmcAIhkVymKEJQBGQjaVoiPX4FjmMkxAVQshBGECxC5LQSEVaW9NuGIwMg7sQ5Fo08ysz9OJRM//twxPqDljmLUi2weoHok2uJnBl40YS0SVS596KkYWlSaWMEwFEXYdqrXEB8NCPp2ctFYpl44XDwos6s/W0E9xaljPNlMcrL3lNLD6/IWoiiQzCQggqcCQPIJIZwxFSudptWNyzyp7nWlIss6XORvPpK23xfWqT7iXAwE3AGtYOALepfaWvmZQzYzalBZQARqsW2GuIxBakaAgTAgSavhhxaJhwjDhoGwhLEqhUmVEmOOm4C5bUV1C4BgqRw9231vZ+xDdI9OM/Hq9LKxCHM2IWfjLKXO7b0Rku15mi86RLKvZbzajHLaelBAA+rA+GwzpTPm18lcvzOameRkprcuQztPn4oUBcCxkyq55LS84XahgHGqRaeV/2tkVbTC6x8CawgRJjhskfDKH0/TAjxUKNYHhJriAp+Bf/7csT2ghEQ/2NMPQvK5C9qBbYPUCFrIXFfJZjMQiKVRSbepPdWnKfubVVneUraRNe0up4vAigBjzmikn3ONwlOEsuzJkVIaiZgpjIaagJUo1FdqmJsFGfaCk1UqfaVOhV3GpJAQUB1KShoBBUobUUGOYmfA6WFV5uip9z0CRBC1r1k84oxQxoq6hKtuj+NO0FVAAAIMYDScklCWJaELnRgwg5sSCqlYNMiych5j7ZRudOKxnM9+fiRVifCMrtcNU2Gbdr0UlszabA4BPCVvG5ReaDXhYfKDSxqFkEGzJdaGr8/dOOqy77OOyt6BmOiMMHDJn+4rA+kJXZYcBNGfHnCmVfTP+2ted50nJsf923fz9AQCJdx0yFw0ME9r5PNBGcIcHACZoQjjRIqJNJwLwUVplmKdQtYsXpI//twxOgDkaEjWE0kekJqGapBrKV42/zxt9F79WGXw+gmLskfmzK5DC5oOqC0jpyT1nYHBlaPqUepeJih1asBMHFB7txoqymuDKd7DYogQQKeNGBdL6TAuFAss9DS3+KWULyJS/72f31Ipgx1n59P5/dcvZXr3hABlJtxQ4xFwHKjTJKMJQLUGopIEJiwMRxMkCvooOh4RBlgF0wp4wwNB9NRzyO9S5akGmg3L9qUOzU1MQCKhzPimXNurazN54nFar7LnhQZYKFSYP6DlsTlEGIgli8HAVuPiddsWvA1fuPSo+8Nk4usDtkF1Zt/E2NmpnpBdpwm0dwqvFSPUz5kRH5mR/vSYLGLejoaqzCDM2GOhQzMRB8IEXnf6AAWpNAz+gamHRUhZMWD4wYEqJhSaSRAyWHCES+h4f/7csTmAg/0v2OsvQvKKSsrJZYPCUIkD9JDSFVo6BkkppbLZV8RSigmVKZwdMW4BTIk9Hx0wKTHRDEndrTcUjd/O49EPc6QOeREBIHc/2UZLtDXiiCe7UHyVFMi1RBRqNNvPAvunBRwYkChHoOw0BqrMwOK9jncEWUHnBg2B1GhYBki2GHDwNEUWBhEKMUdFHrv/rr/9lUAAWTJMvpDEJvkC5iN8XCJlJgiqpDM8cGtQYMy80lfwmbKHFQ4z+Mql6IbqyuKQy9a/uTURhublO3AjwPy/ru1WAPKrOgTjmuaFaS/vss+s8L2N/+5VFSnuEwaHqBIfDamHSTY2ZSLpc15pbEIpUmzfRqeSCiXGUYqlFjdrXf/QAYAresOb56ENjQtQujDTxhU4kVMakQyHvQVKuyNAkySyCjy//twxPODFIGXVm0YesJ8pGpJow9QiCp3xQDT1l9G7IGwdbi8aMMCx5chSncrvPsBCxli6lsN0nRQEo4TiMlS1MuaREZYaBl13KK2KMWsnCCHfsnfmIZKGy3JzqHaOBkpyB/kyq7kSCxKlttbSO4bpG4LPOUblqmhMN5oUGFMXoOV49Pz8sb8O/cuiaolBiTqEYOaCnA17K1Ew5HQ2NOHQaKiVEECK7isiVRCF0smq1CgRgZMIvXEHjEAI20q07ijjLXgjan2ypdT0Gr4GnNMK/PxB0ychPtgLpY5ufnSMvHo+ICxfV2FetZhjlPsTUT8y8TtigBtBAACJyKEaaxFtCRd5l2uOeAQVgwLormWK0m0XCjBeaY92Ky13X/upTtfNv7gAQXHGUm5hkRknUhZ2RVhxQmUEM1wj//7csTjgg/0pVRNYSnCZinqZaSPGSos0nc3ULtShQJQSzUlPDsxlbS+sRvsvc+QZwHxnFmCwus3qS6sU2U0/Pe7lDy497qipMGBANDuoDB81tzsZVZbVrKRK3LbKze7M4Eixb776Ox5v3u+Jh8UzryY12fGQ6Dpjftq9vKs7xhux3/myDDbYbRz/dapLSKqULO+VTIVQwVHBySGgwhZU7xbeMOgACAAqFABUW6M6ASoFI/q9U1AAg5+meJvAo9dxvp5BOsyAo64D1DQbKFAB6hEYWrli0dgNh2DO2wRb0DV4qzqYVcfqyjo3m68wPt1VzlW66f+X21Z4JzJgggEg8BPOAObOn/KHBGgo9j4YkFgdigjBsKhpalP3lCKs6K+pypr2Y18l6fSi+q37xqJGx0xAEB50YRSCxuZ//twxOkDEtDzTA2weII/ImqNrBl5OUIziT0ZydgxRQUGkPYP3lhhkyGToC1vZilT2VDJ45cQm0UpWm/iPMtBrJrRgY1wmu29sjeWq+UgGEaFs8NWXioZk69u3EcvMTWLUkXzPRXsx313s2m90252Kg0hSKGQ2SeqjmrLmRgxru3N+ttdVVdGiiUEmSq2YPQptMPGpSoNLUDVgxYYjHYgMlFIEFAssY56I2oHHGhDNAJmBmUYYZfxWRZRgDaoYbdqGQxdIoumIFBSWxglB+kpIEVK+7QqJn6zZJEoyi9FcIxab+pOsbHmB9yhr4vX+S4X8HgSUTq3mmztirW/riw+R33do87W+Xgg6WDQGYKiMF0i7xdsSsGIFxCGGvSqPZQZMzjEIaxrF61Eg0Kda66+/XuRFt9NZXMyMP/7csTng5Og9UgNvHiCAhgphbyxOK3ga9iy8ZdViIuM+ATEVIdBTZAkLjiRILSBgoZMGe5qwkYEtlr9oyDR1BnZCgDZ5tn65H3VSN1VVqSjntOl8QYjRXrjwMFmL8xAtqhi8WDVrxYcH6OkA4XF8uUN4aZks6mWK3rqEuEOmKuuFv4bq534uVnu/vafvuV6j2scIz4u4K5ewnR7rmWITbK1ABn46ZXllWRbsFaIdVlMRRTGU0aLSEvKg25QX2HUl2kAIyaNA5TeQ6g5VWPp7rVmWfuESgAlM0ah5ZkbEVoyzFn1aluOmwWcwxknbklm4dz/kAmbVngVPfs9kknd3ybrH9ujOOUaAwKQGBjBYssg8YtQwS77y1rauWWLMYtBWL426tFL6qW/fUyreEN2EAxlE2CHYHBJj6AM//twxOsDlazJRA5pi8I8JalJvKF4tYKTTHmiVSFwxrDI4aYiGDhATTxpoijoDks5VjSGsOuUtVjBlCRwDZb1niobzTvja1bfZQswyB4KwhMAUCwppbkHw6V4hiKu/AvyvcoUfa8QSyIi1xF1Nu3w18XStfc31eO5u5+6676i/xlFbrJ36rE9rGsN7X3qAcZDRgLBmEJSabKpyVZGWzIZ6ChsoEmgB8ZMEYCahjwcAG0LlzJvxRCh6Yd4x2DXKMKUIiL8SBwg59eT2L5mLdgeuEAEriwEfhH52mQCwls1duYODvLyfTnjMgWAfRrstqd0QfIzs1chJZCPuxttBNY//5YOGoLdswrvy8YaDCxYQrPYgU9qhMCpsoBT8m8PTYExi1UprFO0XctTtvoDchIHTX8aMTF00+ITnv/7csTeg5C4wUpN5MvCKqSpCb0hOAiMKsExAZjEwPM5nYGgAMTJkMEmG/GVAmdGAwC3cHhXiXyjIZoqxXTxAQwt9pKGStBnHQQmdFFxFVyuytItxJ6OMFbarTuHcrz7iwvVrcGAGHh2atDwIm1wOOHVx3R5Dfwjc23//igtBM11lnKRAB0UB2kAhY38OrrrY7esa/DtjzVX0cXqAAAToMDB4982TPlKM+uA4YdTYBMMDsYCi43QXTHZ5MUEEx6Aj8jRBNBQEIhGhhg6DBCmhgHQcajLsDBJAS1EQh0rDR0wNFhLPQwcmm02OIAE6pmAAoEQOtTDA5iJrTXK4Unu9pAQA2UMj2gHgEVt6Z4fx01FxRYSn171zWpPnW8f8UbTF/71CtIwQB2sWZqpAT+UUOChFqnKKlhsBwZH//twxOiDk8i5QC5pi9JMG+hNzSF4A4EmT6dGOCNGY4jmb4HAU0jCgVjMkNTFwRTBsWRoBTJQDDBwQzAUFzAoAhYsX1gpBs7TmYTzvmCskZKzAfM/4DrM1ZyIUXlQJR8QAKfgaumgiVWm6jNbqt7qK9x5+24FxuSnW8XG1RNj4Nra4o3Jxge/g61iBq3r/hjuG18MVa4g+HcAAq7wddligCYe66oAAAugw8kT0lONJ+MzFOid7HMCoaDMplQUnNxMa1AxgYmmAUIcgXmVqRhKKYMoAUDbIIAIGh4lIvW3QRABngG/oFLzSo0OCYckCO6mANAWKQ2PDTuRdBsxkAe7JmaVUVQnu4yuEX8Y82j8lIRYmx4B0fZnSeaj9b9geTlxLF9KGDvNqnc3JmcWfP1mZ1tr5R5AO6iXi//7csThg5NY2T5uaWvCTBrnydyt6gK+VDoVPAwE0D4mDPMBoyjujqa+MKK02g1TFggN8ngHPALooxyoAxyg6EmMhkQpolAD7mFBmfymcCypFM0pUxAEEIDfcwcFKBz/OsDDqDqkoHBpNU1ZYAHKG/vM8L8yFAW0lQJ+s+UK8pdhB+M3E1Yp7e5RAjkP0cuQIAdAu/xIK04dp7z6EWi/zsIrcIOFpFxZqx4JhrqCIa8rAABWAMOQwOTw1NNU0MSHOMWRkNFQpMxyuMGEcMLRQMiAIMWhFMKSjBAM4QQyAE1sVEhiDIzWEnDgkdBiUQcNmnZA5mGGkrngQEFBcv08SDiQTiszDhazewGpzLGUNMV7V5yo3WK0kPHsgwdHqebksj1HahILia3g0ROsNCo9L/+z0Rf700W109sM//twxN0Dk0DTOm5ti8JXm+cJzSHwq/5m6//9iZ5ruoFSpdAMsu8RSA39JzUbcNPAAIuxsgWmkRiZCNxkYhGTxKYGLhgQmhYICEQmNwhTKOAYsCBayTh0BcyAMYAwkMGAgMIRJ4ZcboDBYUoTwXQDQx9QTEl8ukYKVKxOB2hcZ43WQ8V4rGROoGA4B3aimTBPJ6jUrlw20zmmbb+YIs6PWmg+tJJTGyWqgv/pnCfhEAoAgU2dDwDTcM+NrtYgz5R9jQIFKMgMDszjBljMDMBMkUCMwUgGjEKDYMHoRQxWRbzC5BsMHEIMw4QGTBWBXMP8KE4wFDU0kNcBEGrIwONTX7QM7qAyWKwM7zFJ/MSBIrL5n4IGCiAYMD4OP5ggoAUNCEDGYQ8ZGEogD5hIgmMx+Ak+IQ0EDsSDQP/7csTXA5LNAzxu6WvCOR9nzrlAAAAqVJepyUYDBYCCAsAgS4KcAQJXhGhFDaXb1ImV1lt1CATDpf6XM5Z+saAm0ky7nceacgCHJ+P34vymq6jF+F8brINvPXmJrn5/+71LN45Wv+7+6b7kpV7D3i3q//2gAAvAGFacbifp9h+nigcYndRrOAGmVEYYNpopGmXyUY1BpnAmmXgmPDgKloFA5OYQAUFjm3QIlViFWZiAJETIqcfYUQGFhEBrNA4wyJyhEGLRMGi6u10qO2EvnGpcIIdeWwDZzrNmpstSiTOrzW69PA09j+6elxwpJ7/3//upay///6/O/+dnVSl5/6/DLv/////9ulx/fMBSKgAHAwCU479L87RJ84jVICuMZDM0YXnIavhqNSWZVDWYPIyYPliYKBWYhAIZ//twxNcAHOzzLDnuAAJonqdPuaABQAmJAoOgeYOjOAkzMzAlwTSMqMMYQJhg87U3RMMOPDA8TISCVlG3cidRuSoI2OsoKCBcl/aun3S6g96I1p41dS2vN0b+PzezzvQHL9fzCP8+vFsssO97yvV/Hn7zxy7+ud+nz5/61zv/////vPLvf1z+58t1dI05IAAAADIyGRvjKECPN5ROI2EEEjevSqMKgd8xLRcjARD4M+IbIxMRzzOOQJMbEpwwwQ+wcJKYEAR5gTCDGOqJcYS4PhxVWZcVHA95jbSa6smehxtouauTGGmZx5UYKYGcjR0K4cAVgL1NGTCqVkSUjgayGmCIxgx4qw2gEMbGxw5MACQoIIUkoQ1tAKXpYAEEKO5EJgIuBoMtd5BoKdlpzvrWaVmzBgzC2tLhnP/7cMSoABSRBTZV3QAThB6lSz2wAiEEbVfMKajLZLD+5LOVZZBdJp9Lcurt1v1onUlU9up/71/7zp//d7/wxw/7sQus9P/qop/56gAAAAAEBAzLyL4MX0R01MIszrXbvN4VmQ02RJzI/B8MVwAsxnRmDTpIbNEIy0w5gczDcGJMC8XUQDfGJEHcYwgvZiHgXHyXA2Vmw6B1VYcmxmN4hyoUbAyGNAwSFHmGRtqiGBQOfDgTs0E1MyGgcpwMcuNGOn5qI8IA4DPhmZOLMpVAjGwwkECgXUvGgIIRjAiZZRhQk25h4OCQZqyo5lRyRpyNUiuJgYW2iZ6bzZ4glyxFOhPWHW6NUte90SgzrHORiFRWG9vpabtT3ZdvO9+6n/rGV85qd/l3s5/53tbvmkHZrT/9f/7gEADgIEL/+3LEdwAdEPsmee2AA6UfJIc9wAAMP8KE1r/DTbKgcMusaYzPAqTBrB/DDgTbFU1M7UE4xvwvgwQsxKxUjDuC/MvIFkxPwzjEPEZMSoG03AwzJo4Nn1YytMzJkrEC8NBGIxKMDLpPMCNwyWjDMpTMxjAEqowekzSwiMBDUxeEQqDzQQmMjCEDM4wMHzIgWMXCIIIQJCxUBxUFLdSISygwwExwRBUKopuwChMYUBIUBJQDoap4YRFHgFFm7EQ2SWL+r2lywbXlA0TWpV2kUNA+slgm9xpnq1S1pNNJYri+cufatenfylv/zL733aP/rb/H7tr9WPZoo7oBCoAAA1ujQDOeDENW8Vc1DkdzAqG0MaYG0Lg8GQ8JkZigAZjIDqmHcEKYNIMRg1A8GGOBCYvwKJg5BBGBqCKYQP/7cMQggBh0zS5Z7YACSRisNzegAgP5h7gbSMmsPpyAYLe5n42YETiAvMKTRxyChqYcUAETMRKjMxYwUCMPJ1nFpTByIoDR4GEhoGhoNBEx0klJEQOwBQtShWIeDlB2vKDNaSjUVhLqyZiK8KaYex+WTNPpZJKXIisQ7fkEgbhT1IT2jmXfkuMhlOGEDWZR83//dsrPKyVzASRS0fs0mt2v/AoAAB+kochCGPiSDylFIEMhmIaoaEASmS81EWhJNp1LdXqcxcdBULGQhKrtcZmcAMgnEomYQgYMAlRdpPAmGAoyNMioDZml8x14aVflelgYLBICRwdtOt84hE6r/NN7D1fcefl7cJbt8ILitLFrUeie8Mvgifo5PcpPgqX0tjufvvQzNFha/90AAQFWT/NAAAA8UjjBgkP/+3LEB4ASNMNA+cwAAksY5885gADf6Q5nBDLh8Dg8ZHAxjQSG2WEY2DZi8MGBgQGIgBGEBHweIJiYGAoOHtYls0lVvDjqlGnJqQWW9Y8VlSpYOPDaUrAzyKpDNrDdhiXH0hp74ny9frPDVgK+9sro+XWwsoqRyB7rjRnlrCq7sjylNmbfaZgn4hr29l0S7T/qxekOr6yXQk5J/gAAAAe4OBjkTn+/MdjlRl5MA0JA6bmiisbraRjQImJxUWnMcCowgCjFwaMGAYFEgmFB5iXBMuxwpvCFxl0UHy9ZkLKkzyQYIQvJBOwSBYCg6DnGbEv7bfSp7VyYtTm6N8YhhBrlQFKpe/jWaO3C6SiaPLJu1uRPxXmZdXymqkmlk/9DATh3q+XzN2MZ0W90ygAiYlCqlE9L9pIAAAAD2P/7cMQHgBJEu1O5rIASRhhpKzeQArjMIj85jbtAsUQUNY+OepNq8BItaC0zPXzTPyorERNJtEIDoAUJJRVJHduZpgGWwIgi3SO7osjTIYUWCm+TrSdU1hiXQ09DSnyaCgYNgKKEzRdN/2KsLtxdhqnECtFZiHTqACARqI6C/6a15/5M9kN14JXVKWhSi1ew5+/z5r/39QvPAACYa2tu2WwAAAAH+URxjYf2dGzQZiIkZcNhjyYcLG7NKJjDR0VHRBI4KhYIHy4qShtDm9koMx9kLqgiQhlMgBD1AcmMhOXA4ycLG4CoWuioBbp/otCYC0jfHn9arBKwD7Kihx8HTmrTzQ286qbW4YpoPa8zGJKdR2M0TYKKDJfEXnypu1Z3cPRGd+J2eW7v6vUAAAAD6S/bagAAAA5oQjH/+3LEB4AR7LVDWcwAAlcYZw87kACBlN39M5cijQoLMCBgyCCDEoPNogMzKTAqKxwTmDQwXPEQfAgSMBBABAMIMsKRACDKGq8UEQpdFL1TVhiK7X2wI5u86z8JJpJKKtgh6FPw/zbNwhyExZ1HChL6yxkrwuS5zZpHLbz7zMYlbjWYhqemIcoo/clO6n77+t1f3fUWvYSbIpAAAAAa/BOYKhMaIbOd6mycSsUZlm+YpBAYGAOanJMZ6ikY4DOYQiqYghKYMBIYqAoYMhGRC8BAKHFA4k9BzlFFzwEIAkxqNDUHCD0xjBB0DAi+i6m1Z9xiyoVzzsNzD60zb7yklVVzMJdCIHlT7U8bkU9DMmgKVwZdc+chmiidJJp2GpVGNc/X/+6PWr297sf95apxS52gAAAAymH4w3Dk4f/7cMQHABIUwzx53AACSRjoazmAAmNwxkHA5Vho1dVYwdDMw4BYkBgwFBgzPOwwNEkwCBUVBcChgQgEFg7MAAhBaAcQ6lN4QCBWZAgX4WqJeCKFuGXIQLBQG2zdMrjfz8RaxGW6wa0GP08DyyC2Yr2bRjjnPg90gnfhnktobcZafbgakpYxRZubWiW9/v/3y592/vdar+74AAACrSTbjcAAAAAIMwGLB3JnCUhOtsE6tE1emBg8ARyY0EBkozGOiiShYQgoQhEQAkBCQEhRlKZpRJd6RBao0Df56QAkWkSgB0wdpA5/GoQBXaCpYpU/gOKpyi7Sx6tK4GkarGZ34tB4kVBKupasStO7fkdeZlcD0cOcmI02KLOHJIb3f/Xf19j7nP1Qzf3KL7kAAAABltySOAAAAAaR4CP/+3LEB4AR3MdFWcwAElEYZs87kAHoO0IcHDIfbMqwAwqHiQOAYFgAFGQi6ZkGpEIkHQEJSzxg0GIQpap0ioGAhGUDmHMufdQx/HSTUVpZu4rN5NTpqQOodGFcOo5b6OO6ULcFvFRS53WhN67A6F1G5R2VNAvwRE4pE3myfWckVIw6lcqGodwufu9+Wsf3//nIvu3/rkhNtQAAAAG3owGIY8msQUGOo0nNDknSc7mOxeGCA1CALhYrzadBTKgNRAJIkKxg0KhhkAJhmL4QQYtmBpDkIFkCQs701djWIXDNUMuiXaMcEFBmOK0xWBnLhMtlKwF9Uqg7bv65r+0ECQuNwBLZLCmPyKBYf1cil6W3a1ebvSekoZa996BL8x9793/3vf/3/wpvufQqAAABAnTm3lwAAAAPm7Y4+v/7cMQIABJsxT9ZzIACORXoKzmAASDKCcEQwP+VY5JKjApjMMC4wCJDE4jNNEIxaIzCAaMLAcBBMmDwkIRYOkyyuBIQWAO0cDJg4EOHUbQtFh3eZMxNLd4WLrZoY48TcLS5krHajLzN1kHJM6liUPJCUsFFHlrZxiBbLvzMT01nOITEYgFa8idGnh/WP65+rt/9Xv1jSf97QACACG1k82sAAAAB8dsGPEGYrHRlwfnZisY6PZqRimByQYCCYVF5k0GGLw+YrCw0GzCQVAAAMFiAtOQiL3Cgy7ICUtE1oXqpqoohDBCXBelfKQSPqMrR3XhmITam7rM6fx3Wvqwr2ak38RimT3RplEQabWuRKTteqyCtIOzur8bnrUD15blV/fP39rr7mT0AAQpS2NAAAAA3p5M5oRA0ZDH/+3LECQASpKk4+dyACj0YaCs5gAAwmEw18CcwXCQBamZulkYFjWKDKYqBEYFAGIBVMGg8MIA8MHQZMQQpMFAkIxTdOFDRZAlUFkQQeWZLoGSWj+k4ZIYs+jihGgOTbZ47z3Oo/zEnFbli5jSpbHZA2sEv69z5NvhcgKW12vYv5Zl0GNcnIDmoZlzuzr/TcSu3f3f3IdLyTgAAAAFLc9vtAAAABpz6nuUKc/chnE7mdi8YhEJq5QGjRAY2HpgETmDQ+YgChiYEAUDhwjTaBQJEQLD2gaYtNgAQwvg4hWFCQRAY86CPEYYq4yjC05mWu5AlPAMLerBTlbEw/EvgaXWaWFtAksBuPCn3YPSNrLIJ5b+T2qCggXOWVaGnp9VObr46/XP3q9+rygIFNFepHrJIAAAADdBgMZDo4P/7cMQJABKAw0lZzAASPJhpKzeAAq4jRKGGB0PDAxwUhZdGSSkFQSmKCAkYHCRcowAITAwXFQMiccfnnok4u02ZgpepERKguMhZDLTU8F+oig5ZeeDVWPnFX3XQ3BmVKUYLqSJp84yUKiaIxVbrfzd98nteteLQlD18LIYapdB7KobeOMQRhAt6UfP9+9+vufu9+vs/d4sBBRGTqNy2OAAAAA+x4NMDT25k+qjDmseSTH0EBHhgCwYoOmGhAqKDBCYAEmADhhIAXHTgB21LU0kkgQdkhwC/iwBANeyqLL17RUIIhYju7DmrFb1uT4wyvKDEmntWO06QxhO6na9I3NtRyYe+UPJegemlbouXFWcQC7EMqjlj0wQ7/2/u9/etfvv/nZ/d9VUAAABSqN2W2gAAAAMaqAAwPDT/+3LECQAQaMdNWceAEgcYKWs28ALKZ6Mug4AhVStbhkICmNAOYGDwjAhEAFOSYFIKKwqTGMfRJBvnKfxjB1MYcBChymQwPEShRzyoWTY8T/OJHns2r6TMokpjGuSBVqWEeSea1G4KRUymU/UGEJnTUz9fVa0hbMoJY/y78kCTPd6vaL8T+UAABBCuNSSWAAAAA0YAMLDzojc3d/PNxjgVRmyAs187Bz4GFyticyPgwAqXkII7BLgkAHA0R/i+FcDoOc1iSOJjHAdxOkaT+YdQxE0xCWFoCFHwcBhtJxEQKAuCHIYmkqf0Zk706rtUFnbE5EUMjIxJWZLQ38t/jf8SFpq3iBCi+SwAABJIhASu6b+2AAAAAxQdDAQmPBQA2ktDwZWNTNcCiAwOKShSGKA8a2UaeAVHpYD5hP/7cMQZABHAn0O5zAAKDRhqKzbwAocCMKGDxWYEHoCIjaXZGsDTkWy+q6Gnl8W2Z4hNT6WMudRtMvFWdCttIfXqnUpleduVvvGoWRTexr63lOVnLKlV+FSuG8YphSTbT+yW3G4anLbvXoxt8nUXHVOkAEA1K/sl1toAAAABwMYgBg7AAgSZ3emgKkFIdQMXAkCMzJRYGa44StbKUzW2ASAEoWcuABkH6q0dDECCNEiA2EqE3JoXojNBcFKZDsOQZpCmE5IZnCwqIVCtTZouAlQ+E+n0ArjU2gYzGX9ibi5qU/GMvT1TNzHe/xN8QY3xN/AifzLVAAAAUrjVtjoAAAADp9bQtYjwGbVhnqw5d0wADMGAgSAAUKBT+XSVAlSnmQgRfgvJehjp4vwjANwlh6iGCMG2tlIb7wn/+3LEIgAQMMNLWbeAGgSWqis3gAIhUta5mNDYJsOMWotiJOJDR5FoQ+HCUyygjckVmVw+WC8otEG8MWhjpxFnGW1RpBbSG8/zfWd/6+HkDWXUcEEVZnuS2a2AAAAA2tYASmYcLN8ftJG6RBgBGxV21FjPjA0UnUVaEIgZOgCg7L1aG3T7ZeCsF8FPtpWTndRi7LZFmsdz2ex6fd6AMmDPe/cdjT/Uj8SNqEzH773k0AoR9VJrjicKtPzLZn5V8/lWcJYkVdCOuzWs/u9+6/f3emVuYgEEFAZo1XG2AAAADg68MkjYEioxICTbRMMTEEVDJhEcAAIpbBxHMHiEEBQsA5OdDqgYjsAcgQQkQDkE4WIQ0xiVLshyXDfBpECFeNElJ7rx4JKCqCSF/eDxBvE0JegjjXKcQ3B9n//7cMQzABA4n0lZx4AaBxbqdzTwA5AUMxlDFWCErxpQ2Pu8xW8846sgOWHTfN11b5gAACASUVG5ZttqAAAADp9T3Bw5egoJaWEGlQAEEmG57ao8jw5CarDAzEnVHaL0SZFi0ljBTEKHUTyAuwUhJDKA+jBEZJETlTk+XBLTiLvc4jKQlhTRwCukFNstCGHIsoUspI9mY0VOmj2Fg0VycR7mjWVOKtCGqTtc2pNrPlm5e83aAAQFV/kdttoAAAAMS0TjwQ2MyMNITJAwAgZqhcXmLWF8y/6FoEBwwLT2XCm+v8k5UE6FpKRzLwMwb5jDwbx1lIeaEhlCwF/Ool5lIkgyUGjKJUmw/D4ZVKOVDCcRz7YJmRzOcucBCXSvbzjnPtyYF0wP1JFa+5eWbcDxPLN7Yi+WbygBgJP/+3LEQwAQVMdPWbeAEf8U7Dc1kgNN1OS27f3YAAAAH4LTpnzRiRC2H4PKtPRkLZQHqMARILEFg4bQQJSA7sSXcBbsGvIe9JsCCGN/bUSWK80LDBi2ggAbo/UCy+Yi7EXZpiZNPtdtGt+edGUyOTuJMWIHg9rSOEoZLIn2n6LB77Mtibv1aCmns7fd3tRuuodrtQAFEEKmlJI2AAAAD8oYisD5XU9yxGmMIURCPmNCRlxsY8WmFiBUEDAQ0cCwEcAUcJg9TUW0kmyRW5YFlqaKFzGmbsmcZrzTo/AL+L62oK2zP4ixFa7iU6hDW4hKaN5XBpodwzmr8ZsU7r5QmZk0SmKaH5qLx5xLsamZZle/7xUncQegAAABCptSSRgAAAAIloQCDD9nMurQz6FDAodQDl3DJQpMmBswgP/7cMRUABBYp0lZvAASCpbpKzjwA7hkHCQRR+CAsJABB1C8I8XEEqGmfJ6BtDeNITRgLuXAyIpaG2XKY0CDDlnLdOSDYvy3p9dpQJ4hJczzQCqU07k6jtEx9Qm8/z/gK9tYm8446iamXFPib57j8TbMfIoBACFH+N2y2gAAAAIYDAwM3YlNVXTl5I1s6UuAoCaGThygLCTgLSWomSydJaGCVACgSidFjCKOwdCFn2cD0hw/CZD1DFJ28EaCUF5YjGJoOZMFYf6HJI+isQhXKBwQJfnygo2J6GjG9aTBoMChbFiE0aWsx4c/k15YlNSfFIU3k3kAgzTT/JJa5AAAAAYgiAgQP8pDgmg/scN2kwCVGDmYkmmOChuS2XJHR8YCzEEgwUeFR0wQdLQEgYeCGkERag5UBCBJWZz/+3DEYwAQJMNPWbeAGlqYaSs3kAMKwAiGAgLXnnZGjyh3tJC0iNjcwMShsq9RV0YDeNlE8oiW4bqxJ5h4Iu0wVK5i0rgG7KLkw3Vg8uX7Bb6wynVDTjwQ62+frv7xn/uX/w7l+r8KAAQkVvllttoAAAACBYxYHDNwwAHM94zMnBeSDIkDDoAZWcrnFAJK5K9kqIidYJIA6BgmEL4sJMyTKEesdUchwpRIUNL2hrWgSnHcnDmHqFnKArzlVBlH2TYCQDUKQUTwXMuCBNZSJ56hTe0JBGvTwalXAH6xKVctlJv5/mFN8z+jffy7VAAAUQqjdlkoAAAAIqdtiapCAs3yhPFmSsCEgkwACMFAjNwExkFGgdJBFhMNEpdg0BNxyhGwPZIC+CBGgaCFMI/HxoE6ci4IohR0pbmk//tyxGkAEJjDT1m3gBoLGGlrNvADOgvqLNQTWIMUtSsbGFOtJEizpM/2lcpRyK5JJ1cqqWSVyUIl2QhrcgNT+X/NreXXxRY01zR6AAAAAmbnvlwAAAAPZ4g3WBDMCWCoaP+VA45NjFyxMUBoKgASIxqAzGaymYeA5eUwGEDAYMAgdMHAMIANNV2sMRrExp+NcaMWyUgowEOHgNIfRki2oJirXW51VctowzsVkENu/beeevu/6LbGXegOzGHfuP3KYfjkUzkVa5ElLKV3JS/OXP3z93e/979WZ/9XswAASC0WVE5JrbaAAAADqVgRgIFCDEgc34SMGITHC8LiCGKR4CUjExMwMKMBAEMW8CoYpMF4KaEoUFUJUBhcw20APc1fsIFgoUqogg65k4ojAbvv7mw9q68ognEm01r/+3DEd4ASIMM/WcwACj6Yafc3gAJyZDFr8SZbJnkcSja7CY202KKWw81KA4DrQuWyyC3up4Gl1Dll9z+Y4XvoO/qte+5fXQAABVPnJbbKAAAADceM5QyBzmXkDKFYxRfGTjQ6EkAOEAkoKgChghMXeX/ZgQ0cQfo4A1QpAfpcSaBxok/i3sbgJcD8JGQA6hGxbC7JB+j8oEfTCwtBEl1LadaAGYSg6SbmpHHE2nAyqJdNLIdLmmjuOmEg2RRt+fafNNT/O/u8bte/BAAAAVqbdklgAAAANS5z21k6F4M3JzKiovmZYcBkcYcUoMoTwsDGAADilu0ri8CXIHgc6nKZzYQjYsY7huhXlmGiErhCaHoZJ3kEcTeSJ+E1NmCYpL2hNoxlLawRkog4S88TSKEonziUa6uoKpSI//tyxHkAEHjHTVm3gBIGmGlrNvAC4r7fAZYbnSnl18Nzrtc2r5m/mQoAQKI6t1AAAAA9Qeo2Abo+TtY2JWYwfNYyoEczkMw0NI0yZHYwpDww0GsVF4xXCEHD0Bh0JhJJhaMDQvPUQOQKAokrIhUcAkws1MyBAI/MMTvwY0ELGxodFkrFVPTzV6pnHWTsFeSuPJxCLXcnwqxPJlDzN49sWtS+KSZkKg8WZvEH0dlg0vadVh2kfqrILVHvP9c/szPdoM91dPl4gGimm1G9Z7v//wAAAAcYXGJEJi5GDklM9xAEpmHk5mJwAQZg73KhZ4DiIUCUKXWAoqYkYH0lSvAGi1OwRZ8PUK4yJ8M8NQB+JAK6jxbR7GirzuXWCIG+iCGzEibWZxQCJQ0sSVSDe8SqtZD4MViUbM2txYL/+3DEiIATnLs2+d0AChQYa/c28AIZxOC1inxP7wHHw9+kebtek0ABAWf5JrbqAAAAAF+kAIYhYhH0aqWGEjbNUEpohMXeRwRTWM2pZEIB1zNRLyozrPYeQ2hbEIVQHwLgGeniSQCEliJndJitHoXZ5kvMuKLwtjQZSyHkcaEIcmi8k5XC6WFebSdZFGcB/pHB9PG1Ju26HDWoOfLN6v2nFXW5Kz+TSwAAVG5XGAAAADQ4uDGEdTyZSDJgnj4XLDhWCjD8VwcbBICgBDg1BWwwbHEACGYQgqYBikWcMChZMFg7OYIs4e5p2mg7ZUwQsAsEryj42AjAEUZA0he5pzEnNp2lKfZ09aIDY0MVZaeXPU7EIVrLBKxkfF+NCRcbZXD2TL9ak9acvM3oYeszMAQ/QtRk7zXO/c7+//tyxImAECDDUVm3gBJtl+bfO5ABGFjly/3Ote+fSgAAABG5Jv9uAAAABAdg44HoGwaGHp3+ZnqIiXdMGDAxSQSgGBddGKBaFw4YDBAoHzAwFIBETBtKEviEPSZNaCZypU+GKg5qkMgQGBUErWIYeKZYZIWfzDMk1VKH2b+3TvxJla2GSWMSZUSunZlUCwBEKCQzsseiETD90czHGC3W2mIVu993n9/f3b34x+/vlnlYAAAACWNySOAAAAAHHcWIACioIAgWrZrE7AIPA0JJPgAAmhg0RGUdAaAACABCWYDAqRhCS7C5l0A/BokzyrBhq9WiZoWTwyhiFz60srEkc4UcpCmEJG6P4rXBeVpxJVYD7ycR9XPBvgNrIu3lT6fPT/U7YyuLTqfyf5+/jfxAx9zo6gAARlu5Jbb/+3DEjYASOMdBWcwAAgYYaSs48APaAAAADVxwwMbMoBDAQc4gAMNGQAKIHIpoSTHQ8x4GR4h1FdgxhAAUBLeP2pepuRbWAa2y+23Vg8YFihh0V2msEYi3Z/aWAsl8uKo3NyCAIs8z2KcP++0uexEhSx0sHkgufpoHn6kdaddgaURWyzeO3K8Xyvfd/8Kl77t787dF/LyAAAAEBpNyWSAAAAA5LFDXKoMAE4wkCDjSiM2AIy6ZgqFx0ACQAHRSYoEQOA4QAkNEVC/alaNCNLL27A5xFdaq94ZkLF3Okan6jxx58NKBsvZnWZXA65IDfJyo5Zonllr6Oq9ryN2hxpsCyiL3XNv00ARKgnZ2DmFXY4y95n/xx+g7/a/fuX/5jb8OygAEEFeo3bJIAAAADyVc7ibGlMIQQz9C//tyxJWAERjDT1m8ABosF+jrOYADAAzAcMWJzBQokCkV0xB44EYwUAzERoJTWIgpvMxa6oM4qByfSYygS1oDVWWNAymKGydaqLisneSOwK9zzVWojhZ1dLe16CVv7RN+4cNvrRMyZLmzakgaAlqR+XR2BMpNVk1NS52vu8/HDv75/cu/UnQAFVZf5JbbaAAAADAckzdaNBBAaEg5IAICZQAmRAIEEEbmhqPjQ8DgQiAUg0glAAyA1ZCS5C/TgD4FyDZHAnk4LY3PXMUokp/mMP8nR6mkhRdYpFC4HOerxBHUmTv5FqBEl/3DMmEmnFpbVA3P38iRvIm4CzA15J/a033v1gTeXWUABABGppySyAAAAA8gVNjcz9ew5t+MGRDAg418/NSDjNSxPcQhQoBgYxZSDgIuUX9QGgX/+3DEngAQ+MFLWbwAEgSYais28AOAlBWoIeZTBmJwGALc6awDYsJaE8KYqlwNw/yh2ShMFBUPZYkNLezpsvsFXx0c+jmWtplTsaOmfolXN8zm5Ls26pR04R2jMF1qudeT+0uvJPiQCS2Im2rJrf9vgAAAAcQnGaCQKhzLC1LJCkKAJhwUCl0wANLnMMMFDAgaMiFTBAJr0TPwigyCqXKVy+S0SuVlofJ0qeZw02Hk9nfQnswUCd1lDPmROw1+PLPQ7vMvdq75qJQ1J4GrV4Al0Kj6l8kbWvDuldPFDb/N/UfPCFTtNj388vyj892S2N0v3/U2IDASTKaVk1v+3wAAAAIxK4QTbBKYWRMrDD4MSBQGEAU5GwFnVZgSAXSiCq8FgMMkp1GWXAJAICbhiGKeTw1F8SAnIpC4//tyxKuAEITDSVm3gBo3F+s3N4ADHoLQpzsORCDUPYpAvB8HcfaaHrPxIObpQrpEXOw612bbOgCYG8e6sRTCvR4KxFd5n8m/WRa1Cjanxvw7gAAEFKm3bLYAAAAAVIGFhp0Rybu/nn4xv6szpBc187CHwIJngR2SYFAFPsRgEcJ4CoAoJ06xnKIMgm4iYLQ6TGLAdyiLCeVjyHQcNFElC5Jg2lGpj84zCkTxyOBtD1LyGMhRITIXlD242CcHYyvEAumWRpiZbp+2zeMwY02ZpEha8m01AAAAMIaCbll31wAAAAMaKAwoPD/lMOBLYN9ZzyumAxoCRuZEEpmwtG7kaYsJIgEJgAHlgSGDwQYaH5iIGojGjKLsEShfUxgwg85Aigl/Q6hbAkKhaXNiifLOZUs1AYnNBbwp0on/+3DEtQAQKMFbuaeAEgyYaWs28AKy1q0hjDqQcTEMuijVnNThQx24ry0D25wujk8w4lDFr1yswV4YxGXyqXvr6/DK993n9qTv1NoAAAEBb3HbZIAAAAA4dGJAWVowIBpjmciNUBcDKwlACGAgVSaYkC4XACg5AA05CUCJvgFxJhmGuGpGUZJwvBMQ5TpFNDlEiQsrCfSC5jEEVP8qQbobRGUAnmc6XQlDtOsQl0Q0ZTWcto4zIZSqKC3nAwFY8QaTHCfD0/Vdmbyb+cTe/+JYvl0tAAAVU/klttoAAAADQyCcSyAIGfJuePOYIMhg1RPM4qUrPKLwpQxfqO6kxRDMDkLADoDVk7LCh49ZeVUZawixwjoHu9HyqSAPxXx4izlGUpgoaW1pVCkP06UuUgQs300ealOBuVbt//tyxMSAE3DDP7nMgAodGGlrOPACYSMXCCYGU70JY0FMt314GfaDN4U/q/14dNzgAAtLVuSSyQAAAAH18Bx6oYgjAwSP8ojfGAwcBQmCEMBoiDj0yIYJAZXo6BqJggcAoIGHkwxegUJI3RsRW9XDRkyVNKMyBS2goIud2GePC3N9W53UJKaiExfb2t0feGJFDMPsLXhAzkBQJgKyJiDYhQ9n56C6GZil6cXzAmLFIq5tX/q8/lf/qPDfCtIBCCBHqN62SAAAAA/sGOEnQcjGXCY+mGGAJ6UyYkRiEGLujQcODAESTKDMZBE1xkFR8BwwslSpiSZrNgMVpijbAZNByILXWYgwdAiGk6zN3WkRFc76Nbm1+Fz1KWMSalvPjQSG+yt084SKHYk8BflkzvsLfF8JNQNnY3Bj1Sf/+3DExYAQDMdPWaeAEjEWaSs3kAN3ZVM9+7h92v3+Y/2r37ncQAAEVOpJZZKAAAADGsNBCQDk8hLEj4YFAYBIphIHmBgMXcWQiUMABI9EOXITF6gsQRgmx4gShqBJzRGAGrOVHlvVsIM82RCBdzlWDnUpbYRySrIFwn53pRZTZglHEVRoE9KucmaFthe2dKL9brUKKYKiX0cqHOHv3/3Xfzr6b99sv4cAApElJJxyza7bAAAAA2xk2bM5sg044KClgDOiSYKW7VUC5IAlwqNFiaZDJVD27n0QsGmR5eCQiHrI3yrVDYAyi2IIXc5Rby7m+wJxIjDSZB23ANs2Umj4qoU/c0PPMWcsjGPdPpOd+m1zCldR8Huq4J4Ok1Dn9t7wwz9r16w9+mfOQEWmm227Lr/vrwAAAAf5//tyxNEAEcjDSVm8ABoKmOmrOPACRG/MQHFjQFFvmCmkAJphwbkpgQHEIMXBMAGgaBCBHMmOVlNuPqjZAceMCq3MSMwkuoIhjWTSIQ5sBnISACxIAwiEdwYG+yPaHVn7+tYiLIjKUQQlURrTiF41KVtWIjCVHW7Oah7SwAizOM1UVa9BjTX6gd65uSYYSelv6mrXL1Df+uYHvBclAAAUl+klslgAAAAInoCgKY1hoUSAcni/6FxADAKRTCQPMDAYuAjuugcACR6M8WGiqSQmoMM2e0RHYisClu5K0Ex2uwOlW4Cw8TTTbqpgtt2YEfeI31M2R5va9pfxmb1wI9sXbq0X2xxyCqOHazM43HG3l8Ikt7snrTtX/ud/GV95T65bxeK0p/cAAAbNBQZDj2d1NqdR1afV8QcqsEL/+3DE2wAQPMdXuaeAElaWbDc3kkMg8GjSN8VDFo9MXRZMEg+MHhcMQgHMExrMWwJCwwGFgDnYgHMCdhxvneWTnGqyDkVjHGqPKAFcEogZQsCJy4K2Taaa9VK19pptYXwzGpDDowDPvImm8cti8JgCJxijemmuwNGM3jjMfk+MjemISXcvnrv/c7+6f/z13tWGkBSxgAADEAJIMGwQg2rkfjOOLGNp8Ggz+kgTBLDkMF8P0xNghTGGFAM04lEwqA+TAJCrBgM5gVBZGCqC4YIQYZhCA8gogEB6TkgtkBcfMyPwodmVDjTjJCcyoWChMaoZiSwYIboNoqjoHHSyoQGDAImWFAdeo4DoMwLbfFgFMmYgwwFOSKFYAQA7IXEbWP0tDY3YeFpkdgSQwcwmKxFftqBbvPud/Pd7//tyxOEAENy7TVnMABpQF2aLO5AA89f2U3t1ecsgAAAC1tuSyUAAAABhKMXBEoooOCpkO0gFiBUFI+kwKGAsIiyYwD4XAiP5AB0TBkFJTiTGUKAtQVIixOTxcAkIVpkh+gxQtRbyJMLRpmQXVTk9AKQgQ7T6YlOoVkvClYy2zCVEeek5cl2gcJVXR2tUQEZRbYQ0TOPo0UdDm8m/fze+Ph6s7exdxQAABELmnZZaAAAAAVhAUFCJQwsLOiPze4MwwUCwIwJA8187DnRF1j6LibA4ApnleXgQwG4CsTJBxGS/qM1Fsm5YFKeJYC+wD5FhEmc0eLw0W0xS+uKNW1iP2ScZhJXxbMOiWHwwp95hQr2Z3S8MQ9FUoErubyb+3k3Y6ZgQJvFrSYAEdKS6SAAAAA59mg2ZSQxKNgz/+3DE5gAV7McsWe2AAiKY6Ss48AIkFY6cbI1INYxhAggAAwPEwLiWYkCWZNEIYFhouQwAC8wQBsChcYRggW/Guk4wSCH+IQlZIKQEYSowxBQhaxWQ78WexdUEO4qFksSfhljFvfJd1A/lI9lFDE7RJMoLtiZjGY9S0EipNvRCKCB56Rtin8nPk73VufW7+VTv1zKHkdUABAACaye7agAAAA/mMzq1pCGsZwF4LRpEXTchlMbFswqOgEGAUOwIODGA3JiIYfDwBCZhQQlUJGYZwGWiZGICJVp0F6UAKSBdFlxdhCllDWlNVws8cJxG/gJmD6r0mGIosMiWTnGH6bFHZFBzDG4R6RLKjObNozPQRFrsipbD4Q/H4Hp5BKr/02Xb9S/9Dz9ff+p3EAAAkgpJRuy7XWgAAAAw//twxNwAECjHS1m3gBJNlmdfO5ABuvMRVAcxFzw48LZmECpiwGCAhWZ7mRlklmoqpnphJqElPI7z8GeF4C0GaJcTQYhyhmEIQsBIFoCDhsHxHNBFEqZS/wEsAfkwGFDSy4UyHOB5yn8PNAHoP49U2okqrh/nuxIh71Ev2eTx3LUfGo9d+uv5f5N4qkP/wAADy4vzdGDz9PsjoWEjGBSjFwgDbdPzXwcjPs2jBUMTB8cDCIQzFQKUVzFsMDDsMjD4JTEoEToFDbCBaAClQOnmZAEhItoYogZU45qpzIoCUGkCqg05VRfCWjW2Ew0yBiS8qVe68qRneL5spxf+ng+eldqjm37gvecngmakstl9G9cvks5X1T8+vh+dXn4f+VW99rLAkSJtgAAAA/cmw2+Lw+5Vs8ius0BAE//7csTjgBKQwz9ZzAAKDphqdzbwAzqEMwaLczkNI18DYyyPsxjJIwQHgxHBwOHox+CEwIFoxxBIwOCkCBCKucQ2HPCAiZAqaM0IwoyNM6kQfFSQJOCwJLtUya65YIYEwZMJ23ESbVhbiuJkkleKmZMt54Xisy+KwTqdbq6kEw5DsmZ7ZgmEy2E0MIuy21RZXvq8/6ln7nfyqb+vzCoAAAFWpt2W2gAAAAOapdAwHDTLJ4MvhQwCGUx1hAEjTGQFMBCAtkPAFaxMC0ACSDfi5GSXAfYP0VosxLkcLoLEQUcAzj4dNJ5ZQ8pjUO9D2c40SlznU6lm0SBvOWMsrl6mnNraFyfSeivErDVEC52YlPBUNLFP4mcVanLxraj6n8HU9H1wAABrUQxkOU57ELBnamp/f4B0jLhi2EZh//twxOmAEvjDNFndAAp2GGaPO6ABQMppedJp4Thq2vxhSQ5i2EpgaEBjcFxMThiyDpiaFh7pmWKHZmoYegQbSAlAzsOQDQDfJDEwjE1wQACwFgyxJtYGA1M19oFvQxiMwifvLso0uE6YkyiHHyYlJN3nwlt2Q7kT0QrcCxujj1PuTU/59+53+V/+vh/1XGZVCTkbgAAAAMNk8MfBUPxoqNbAvPiZPPmK5MAw4MUAuMSzNMfh2MpliMqjNMNAmMGgoMOQ1BgZmJAiGHIiJFiAgBywkeMGUNqiBwUiVDxYwgsBGhEMBJsxIgwIVKt9V8xJW1Sxc1CnKy1OleEHTsAQHiq1FduTS6NnKQjpO8/VxvvgSlsU8X48kVkzYXG28uMJq3vt6/WV77O/5MWfpsgsAAABWqRySSAAAP/7csTggBBMw01Zx4AaVBdmizuQAQAML5QOAU6QQAABKzUZWMEgIQg5N8tyZ2EA0OEE6VhbBMcGgNowtqIIWdgP4VAVZlGqCzV50gG52jKU5SGMilWlTUYE4RJJzMkfqQSba7TylHElTGHpU6HuCZZeqYzpMvMtDFM3njdGNl4G/B192n8m86tP4ekKAnmAAAM6UeIw6RwTH0EkML0PM1YCEDDYC6MJwUAw0wAzCVCNMMIEUwLQHTBACMMAoJ4eDZMCcJMeEKAASxQEiY0TBcTMeBjDwc4UnNrLTMzEw4FGRkyU3HkgIMzLyUzAYFihAI8iAR/kQkkUj5AKgTXkO0NL2VM6bYbbV34dGEyNRlFd8V2VrEs3AkYn5JFbs7hRs8gahbWXvnV79Jnrt3n2//KnnPvbAAN2u32g//twxOcAE9jDNHndAAoCmGlrOPACAAAAOD3cNN0uHCIJiIN1DeMfB1MtzQAIZggBzAwPjEcPzBEIwQEIAA8wDBwwTAQwMB0OCEmfAZWIEBRlFoszLoKBOiiws1dAYlDmxqPtZfF2IefqZdpx3Nj7Z0BETS8hyG7LoMpeV7GhN0Wztu0rmXll8nmm+m4RT0duXwS/EM5avfa/lmk39KSqedsABARWpp2SyAAAAA7G1PUXQM3gYcA2qOABka08A0JlvlYQQEmIigJEy0Lci8SsIaRMQNYh4vTLCsDBIIGAOk+wUh4HEhxLibmDFLGdEQ5UON9+VopJ7SszgzNzFsxDkYDqmHuZR8ow0YiZWV+K2zJmIvvX7pmcttuqyZ35N/UHXl1SEo1JAAAAAZtdOdsg6cKrEZRnWZsFwf/7csTpABUAwy5Z7YACSBZn3zuAAYeiCbLJUZGioYlAeYViKYMiGYiB4YkAqYdhKGEMLAqTDgYKAmOHmiQBwwdIEOGQEahyZAWDMYxMYdAAiQsOhAre19u0YXm/jOWxMhqttNSZ485fYvtKfd4878UeGTT/HNguzRyCYzkuGVFJOUOWF67e+p38+8+vzfanfqdiVQEJPefo3bJIAAAADjCUM3H45m8jQJ0Ao2MUAszoYDRYzMYiYvMAAqFwIGM8BIoiIgOEqB6HM4IgNUHggLM5FC6RZYxYmMtHTGxEucBh9IFiSJSzkOIsIEQQjInuxwv206VK0soiIcFg4XVRLqRxj6/KF/Jxz7UceGWsaSDYXAzXHsiTvNFed9JyA4HjsPyrlJb+nw5Y7f+k/W6fX29fbAAERk+jdtto//twxN6AEDzDS1m3gBpNGGcPO5ABAAAAOeKjDi04HRDVAFN4MACsRMFEzVSAx0aC4OOgaVi0jDQMmDEHFBwiBAgbpdC/kSHOAxC7BzjiHaabS8JY4FXDEgGKJsJGX5aOFhNc6jAKmMyDhSTc5LCHNxzaME6G1C0OuYJ0xUEno7icFEKXnKWbxM53NF7njNIGe4Z8RQAAAEam3LLIAAAAAdepjGubZ7badPCGejYOEH4MOKiaOMON0IS2bMAoBJmFQBQOJcXgNAvo8CHgX0WXgXNWoMG2RBolQxmuxl8IcWBlfI8/z4MRDKpt0UhG0Wi91JUi1mOumFqZnjsWQsR2JZQJddM69Ho7Yp+54xne/N/eD/PhJnZJOGGKFIfXU7xwzSbH7DMEZCIoJCE2YjIuxqAHwGfyX6Zzyv/7csTlgBPYx0dZzYASGxjpqzbwAq5ibmhGBELwYXQPQIF9MLAGsxXRiDFpFwP9cTmX09E1PVZz1Ak+BnNdmzoGImejdUU6paM0ihwSA5SZBDmHhICYgSOCEABA2tMyIPABAYYhgUSBTkYWDUikEEpgQNDQOHzFw+ymI2g8RgQKQaKoOxF417NUob73MLbxnkOwt7lFZxsT2wt85Te+c3upWx+fucsPtb+c3hS9vTeRuij0KgAAZav7JbraAAAADAQYxIJN4BDABc0/ZNaWEqRUBBQU25opGBh5IlliCzMwEOl1i6pZVEpapZpMtlCDukOCxWmAwkmQuUrZKvSIt1a4zuneVK1ny21Xw6kovuFQOyeCnCnnySAl7OpbYcyailuTwRG+vxS0aBTXnTZI7r3Vu/b1rdXn2N/l//twxOUAEAzDS1m3gBMLGSQDPbAAM3vt6BgAABBO43bbaAAAAA6DXkRRocBm6PJzsKXhBQCWULLGfh6E9GpWBKBXYsBzyMPMtoc4StCi2MTKHAP5rLgeaIQwuAuKGl+TqCfhJC5CAIQQxNmec7gfUdMobOlCla0Ijq440m0KFaPlPGzBYWkozFNlXrtbxXvL57dP3+sxcT95ekQAAAAFty7/aAAAAA8TbDbJAMfIgGC4+BLDdzUMNIEwsHAqGjD4hBSkMcBoBEAwoATCIDKBEYYBSxEIyZIchUCnAshKBAewleqsbfgpKmygjdIfht6oeZs8U1PNPWq3SXNtMRDCD7z0O3ZTyZy3JgduO2JLL5XRvA8szA8P0bZG3rQqNyer/1+a+rz6g4LWpAAQUR2jdkkgAAAAOTjQz//7csTVABFYw09ZvAAaBRjpqzbwAspQMVjHAbKL4AhKaCOamIjBAAAo0EhQQGAwyYIEpVAiF5CC0AAdJKIGiLTIsr+AhVlKuWBjDylzVLWcl9UAxM5U71xl+IivNrDc33R+A1pctJxpS4r0t2vOI8bd4jOsya81Rp0Tg996d6JVKZ9sMMPhKIzPyq/9b95dy+r+9Vb303xaAAABRvbdssgAAAAMbzkAqgDMYAgkDIwwWDxASTFAXMGBgUAi1kJYyBFZUQVJpfJmA3RhGWSw8gUgnoVor0ptL5uCwFjRI/TSRI8B+BklAJMOEMtTElHqbTRjKEuKsQyPBZ0kh0RWjpO5GIatG4tvkqrVo+Nt7LBduLj2WtppP5/jxt+bygCNNMAAAAHmBim6MJn6vbHQcKGKykGMQ8G2qfmv//twxOGAEdizQVnMAAJHGGjrOYADA2GeptGEIemD40GHgQmKwTkQBmM4RGIYYGJgFgYmTnGDZDDUADFggyWY8oSkC0hjBhjUCx0VzBojDjYDTceZYReCdjvsBh6JJnKxQC47dqB3+QpiNebzk89Bb6ZTzbt3lNeRvTKHpm7c/JYrM09+/T8+3r88efh/9pN/X+NVAAEUgujVskgAAAAOOKQzQBDhqBN8NEHIcWMIhFZiQSGRhkYkG5hEJCoaKAerGGFwEiYIB6Fgkoa0LBC4kTXkNKA66/VfMGYM37Ln5kcPrMgMYKgGQDoMrJZq3KgdxEBVVrEVYokLSMxsyCHo9jalndufCnmRepWwNtDzzSpz3wmq0nqX/ua3uvl9L+PK/PtawZNssYAAAANggnMLA2MJOFN+U2NmzP/7csTjABCcw0tZx4AaaRhmjzugAaMVy/MAwnMEAhNfiEEkgMMCECCnMMggMIQLMJw9HAUFA2HhIBVYIAOsIi9CgiyzDFSCXiZpq2yAIxyUKU22lw44uF5irQ26ORt2KaBXAeBlXYs4NuR2IGd6JxHOC5JBkYmJ9u7qyp+JRP3vryyUduZ/Rb1jcv/b+DfDigwADLqHMMRkW04IDkDIMIKOQeAY1P1GjDlDhMTgEMwrgcDCzBoMzE4QwOQ2zANDTDBkzBdDGAQIJhaBemFoGGbIcIRnFjZyqGdOHgrmM9UzWAozEFNfGTXDQzw0NLIgM2GJhYVElPCIBbUkEAw3DCYEgIwBLfHigGBLHoEYClZRrIRtiDdH8TwBQMoslXKWwWYLsQx2JM3bHPuxg9ceiMDwxSUvPu/rtTP6//twxOWAEhjDR1nMABo+lqdPO5AB3/nW79meAAAgEmsW32wAAAAEJsAR9PGKIykfTq+1PWGsABcQDIyGGTFI/NUq4xiPDCIIKBEYaAJZgHFIEBlCwcGDuuqjaEVR6WjLTCZkbZguBkySTptSdutAcshrBZMtWaxhqL8vVG6OihmVti7I22ku7MGwLSS+UXr2cGV7k6o1pu0prSGnw+/rfd8+x+/oO6r/VQAAAAe23bJIAAAAAE9mCAgKxUjjUus9tVMDAy8YkEJimXHQZDEwQmuHA6YACBH5HEbpdDpBWCvn8ZShTZjPRMxxkCG6DQEDW1UcqIqBqEgDlD/R6Etpy2R0VEKydNDOSCFREOPNTIS5pUe66SahUbQvoFMyq+Jjft8+Drxc51E155wAAAABuS/a/gAAAA6jBv/7csTnABYAwSg57YACNphoKzmAATPZjMwHYWAx76QG8IYYyNZgoCkgDAIaNDGQzaRwCGQwXAgJEQUEIVZas0WWDnl11L0U0OcErxHQrUaGnugonI2B+2zylym2a5TTbztJZQy1zaNre4RSQXFL7K0D26sApIAh98Ze7dh8JdhRw38v+CLUbt3O/h/8p8NV/1Zr3vptQAEEJNdo5ZJIAAAADhaeFheYPCxigMmvAgYOFpkxDmDSYFAKFweYRAzNjB4WMJhYDAFHwFA5N8PifDoSS4KjLBUFR/hJVwFAckpnBZwKDXMLCS+feBYEquy/jxytLtAZBDC4zB9lsEftWEF4eT2vpO0DCpQ/8jnIOrSy3PvhG4/LK0/Qb+z+t5Zfb/X1efU+gACAVn+Sa22gAAAA0vdNQYBZzcor//twxNqAEEDBS1m3gBI8GGgrOYABOC35n5WGCSSJflEwu0ZgBgYiTzWojg+4cxdS6ELFAK+JAhxJwfANIrGIikYTgYoxiAlEeZDEQJ0qi3rwdIcBd3NZRpbTtJzOxmWwF8jmUIEIKujuWzvRilZl6yJVq4Vy9Rkrh7nF4G+5fG5aZieEE7vAAAOwo9PCbbPl9oOJ0kMkFQMLiSN20HMjA1MEDhMJhOMHR2MMyBMXxRMSQJMNhGMUgtMDRHAoOmeWfqp7qkII0CFnyqCZopM0YT7gg4kGSmMUrqYRHWMxhjcQUJdNQ+yxOAWntigiFWJ5TWmdPeFqPwxk6E89ExQWIl81SasPHflcsq0XOfv/zmu/a1+VvX3t/fQ8FAAAN6ZRYz4C2jeHCzNQRWkx5wAjHqDnMQQM8x5Bfv/7cMTkABHww0lZzAAaDZhp6zbwAzOmIJMPIXcwmxKjCKB6MBAKwwgQYjCyDHMKoCEw1QpDAxCVG2k1gXNmNTgl80MiKpyYcdmeCABEBZ1M4GzPC8yYoMiJTIwgKAokKIJhUBfQDAosSl4CEKTmCAtAUNAqaywLgUqwo0Et0VlsttDyjkFS5eLaKJxJ4Zam41lwXGbjdmoPmKaU298/P/7NZ7rf9q/r53e7dQAAEFf45bbaAAAABK5RoMD6zRWg1EMAompuoYZoCmUAYEGEASGrDiYCTATUg8IcPkyCdmKeYumlMJ4XIupoEUihZC/m8pFEIEJU0ydsA/y6j/LGry3RZywLtS4NQ3VSXiOd6kPhsZXNEl5YlAyOZ+IWi2ROTwdYj49mDeYWMz+3ccxwBBZWf5HbLaAAAAD/+3LE7IASkMc0WdyAAteY5Us9sADKAIAg5xwojOdPMGvrSOaJpj4yZQJGWmwyAo/smMEBCsGEYC84OOWXDHsHi6dMyy+KIyxtI9OVyHiT1rulL27pmKtciVSlk7KnNft6HepGxr4gJh9eTtdoYx8BQ89NNEOOnCL0WlE5KdyStyxS81b/eUot7rfvPuXzvzokONpgAAAAAJQZJAQfOOEZ+ICee7afrOGFAFMQCEMoSbMTRbNC3WMAQyMBRKMMwyMLBLMQgNMYxUMFRjHyTQZAg51BnicaVZgNmgATCoGgpkLjmcgYhogMRs00qIq3MHVa6cHpFKXspgaXQTEOSF7o42XjiscgygtPBaiUombz/cicYgHTR+vTclNqrzVvW+3O/l/9t5fe3kgACAhVG7bJQAAAAbqJmUCgG//7cMTZgBBQw09Zt4AaGJhp6zeAAzUOxpHyeydhAeRASJAMATSEIDOwYCtCJgZMwyACQTiTHOMQzwtgrwgEinMw6leuDXNA3VankUQNkK1OPSGHWooEdTkKcTrMs7z9weZPHA6LppwVqicWkaUpmKZOORcz7MJDDs8usX/vC3m39lfjtH1HBWAAAANbNFIyHyMzIAJAMHMAk3pFAjQ8S0MQwacwSglRwIkwEw3DKQIMMkEYUwpQowEJcYPwUBhYAFmDGFSXqKi05JE+Mc0NcLlzFrTGJTWmQKZHLY0BAz8Urm4XGuUBQMieCgQ4JEY5rxQYetPYeLls2SOaiiwhi2DUJE8zM6dI0aBJtl/Ig3WWTcYoLzoRV6a3Z10m/vO9AdLvmt//a3ftfrtfD7CgAAEAyGVEo5bbaAD/+3LE5wATDMM0edyACgqY6Ws28AIAADx3gWJjBQoxgNOKBDBBswonC4kgJEIGAgp+jEyIx8oQdVwXSYWC4T2ZWFS9au4piDhDhbuHGG+SiNJVIOAqBBBQhEbm6reVYZlEflbB0oYdldLItQRJezim8aX1fZ/EmyRKA68Vc2JQxNz7VIbeOUSqfsY6pf1lWy+j1c3M83c+5qoAAAkkpJRu27bbAAAAAymNMqOB47h4oOE6zIRVLpfqzWUK6GgVZyNauEAEAhGiQnsc4EQc4axch/nsL5QFzJucAcA6QyiQm8caEJhIJ5WsAN0Uwd6LaF8XFUklcyv2UBKqIWcRgsx/XME8E4zIdFNxWmdAW3FgvhxzJndsR/JR7XMbEEExuNAAAAA7efk7Tsc+n4A49WIyAVIw+JI3rSczgP/7cMTsABTwwSpZ7QACOxjptzeQAg0wRJUwAC4wlHwEjuYhi2YugiBBIMOAjMChDMHgrIkT7jOk82wzJBBrpltqKmiKKwg6BAIKmmkIkgtN30s3uSnfhriwL8qtWrlI1Pzz/9cVvHxcTb5TkVrchpz4vJnbsvjSPTdiec5As7T9vzF/c5nqxd/WO/5e39+6ZFrSYAAAAP6KCNzEGPzUPO9rnNBwNM6A/MMCbM8DMNpA/MnjnMXyQMEh6MLQ4MTwgMfg5MKA8McwMMGAhEsoNCnGRmyEhYeY4qCixZkwYMwqIsDTAAACeCBTQ3oe9M92EOUBtyYdEFvqtdFx0h1UlD/bOptRtktVYdg2vZYU36jlC9VpeblO07rYrEZhMFzOV7Wt6/f1efe/fKnLzgAAIq9Ru220AAAABlb/+3LE4oAQaMNVubeAGl4YJo87kACgAJOU2lMNZHDAR1TOKgKcGjUKCRWApAMfQBq2KGM0BfESQouIthpl6H8dYpZ5ksELVqnHObBOz/O86UKcGiY8FMQgvCsLjGdFjXCeq0p5nY+Zjewq9czHWjjsfp2c7WRTRWhyh07ljPcK5p6zyWw43zPUJYMW0eU6sE8DMkMwO9GlY2r2dDE3EfMZ4F8xeg7DGDAgNAlFIwJQvTAZEHFiLjDFDeHQKTE8DHMSIQ04xgAwGUdR06GeyMnjmBo8Ob0HGgiJt4ibMcGnLBu7kFBcRoohIEgBEBtoQDAGXyhbMFE2esSAQYJBq3nySNL8WwIBCwqpgpzMKWEw0jcovEWYS147LsZQqfgGeiFIvms2CNXaKU81n+r8ot5z2rnzet4fc7Yr+//7cMTngBOcuzR53QAJ+Bgp6zbwAlQAAGCtTjlskAAAAAhGAGGptgjGGiGazio9zAsCR0GCQ3MIh8zmODFYoEgMjmTAhVIIBaJIH4CkGSZQBiNwA+EnQQJ4dRIAV4OYZYw1kvKKLahhN0gTwhJpE/c3Z3mBYZ4agnpG3E7BMTAdOR+dTMC/yDOBA1wu3IKNWltQ5FOU2fF+NWxi//e18+JlAABAUqjdskoAAAANDAQYCBFykkbdgnpxIXCyUJAwoo0YWEBDmXUTHQRs6BocAiQ+TgGuWwyg0AbavSQWsOlDGMvCLJ8Y5tMqkP5TyEjXymPYkg/locUVcoWd5y8sZOFQiNGglygYi/UJ8ulc6TbpFpVJyseoG84+fLrzfPVkeBWmZwd1gAADRFO8Mg8G8xChrhgJI1NDkDL/+3LE7AAWnMckGe2AAiqYaSs48APoLYMN4eEwoAThQDQwpQLzFECgDAyDCOA5MA8B4wewCDBpAuMKQAIwYgGTumMow4nAJsB4hxow4AYAYKQz0aZpESIoDfDIDSoC1ZSxbaxEsU1YJQ7IljQcIqLpeJx+wJWhuBPZ6hG6MqzhyH5bDczblUWkl2k62N5JfGX0vZ/9//+9+8v13LW73wEACBSHeOWWSAAAAA5aVjLiLARWMbB0mvIKFJno+ppEICMAAsaBwoIDJIVBhJL6IxFUFoBAWYBeL3A0CbC/lVyyRpMxmOPyW5VhaaiE1JMYvNBdV7JklKmgp2regDQkIFJ/2c3dtM+6ig01O9jM6rY1lRWhlsVi0KjFqAdp20C+n0f2L0vNWf1u53Vv/wq8+e+KAAgCT/JLbbQAAP/7cMTegBBAx0tZt4ASfxhmCz2QAQAY72mHvAGkgaDgZYMBBzBCsx4LMAEEdlRqygEKSFVyvdPOGA6SXIlcAf2ZGoSjgCAuBJRHC9KgyBaRVHAQAhZ+F+KI0h4xVCDrORGOZjrpPFNEZlQd5k3JRFN9gXo6FRE6+V0UoYp6WUcVs3LjEtn+O6+cvL4i+VUAAQg1ppAAAAA9uGozNSE/78Q6PmIwSTIyGCo0TOU0qIg1bYgwrIUGgIYqDUY9BQYpAAYohGYihQYDB0YIhocJZpCCUgDpIuAEiaQxskiUZpFtPKCDGlMBBrCN8YR/S3SVnFfOAzhXqsEFLEX7IYIqXHOgJ99vnRw24GlbGLwfLXjldHUeGhpLcpkNJXmPt4av61zn/f/X31sQQGAkWVEq5pNttgAAAAcofGP/+3LE34ASHMNHWcwAGgmYaes28AMCpoaGakNiQupoaGmmJh4BGqi93OFAMIATBwgKhKOLzO+HNYM6KJzKzQseSWnZIw1yFoXKcdAk2pbIoad554BbC7rvQFPswXiyOzCWgwRZyyv08axfCffalxstLlzx3oB+E7lsqs2sd/Rfvcuy1Z3d1Vx1bn1INyNgAAAA3AD8GiMa4eGe5rKdOwQZ8m6YnAAYYCSaNJgabhYY6GyYbAuHFuYdAQYxB4IgDMGRDAxHGYHCImcgAaFCPHTQgRUgAjyEsiBhBsQCAqZUFCgNVOdW47DDGIPq19WRt1a3Jbdr74s5ykqunAdK8/r2z0r68VSCpia06chjdJPWIpD8A24bwpsvo9ayu8339cud3eDAAMeQlgwTQQje4U4NGZMA4AUaDAMHDP/7cMToABM8uzT53IACF5gq9zeAAsBwFkwjQpjJyHcMYkTUyYjOzCbFwMAoJYwagAjBgCDMIABsw/QfjC7BiNtLzL0U58zN9NTGw1FowldNAKBoWAzOLJhgowZ6pCpiZ0Qq1FAcspmQ6FiQoTFBAABYHZYtshCffhkKpME6mquAsenZQLBTOn8uS6LRyvjk3V7IvDLoVlUIyzGhqXqv/e/fKndY/vtXmr96AAAQUecdssgAAAAMMgoxUGwdXDBwVMt2cxQwF2kgVMDgAYCBicxmCAeNA1JwSB6PoEAQJAYDiP0QlMF/DkAXiuLEHoOYpxN3ZSIiyb4QoYZICCFvL0NVHITk2WapOxbCUC22JUIypi3VHrZCePjBqQlRoUfj1nO5HHrIpssG8rWGqsus2+PA3mJ5gAABAJn/+3LE6gATEME2ed0AArCYJUc9sAK3JZKAAAABLaLJgasMREzzhU11zMSDAABJ1FvzWz81AIIQNp6GRMACwbJBnE0Q4BICCBGB9nCtwTEQsuli2ExIQuzdyrUtschJ0QYB0LZ3nLthUagSWhcyTIcc8dJqhOTu4p+MqulXeSb4Gmk0ZHh/zfPk3iv+0/Ekj4gaBTcTYAAAAP4++OhYsMOFCMbhePvIKNMiRNBUGMNxdMGxMMYAcMezRMFA4Bx7GK4cGJwFGGAGGGoYmDgWm4KAwcpUQnjhhEGBVEZECQB07CgeRAjHFRwMg0z64lCzNI+SOnQq2wIoU5Epc2CX849tFGHb+Hn5dJ2NODblFeIYPVCo1Ur4OnAjYY9Bda5/3/19f93/3yo3asABAACZN2yyAAAAA9uvPwkzQ//7cMTaABFIw0lZx4AaAxjpKzbwAgEDGhvQCOAw6xGGBY8RGDgSXIIDSEaFisEAayAcBJMgIwzjuL0IgTsSVKktPEyUKG5RLjsJSkDiUyXTTCd5hL+U8a67j1SrEfipshsJyOKoth0lsTySZi1gGk9OaIbsNIt6/Vc0lcM6jQP5vjUHWJsqJUjjQAAAANPP9PYzdOhXWM1T9M2j4Gg/NhFQM/xKMXCPMCAxCgXmAYnGNwEGE4UmJIZhAtmFAZA4gQHSeYoqaCizlVALZjLBkQlIrCGJo5jraeCSa21mq1qdO46b7N3VSnlOKF81WQS6tuIRGGIe+BK0DQztsj3PpXkNO8csl0siG30pYjWl+NB25nyv93mr/7/L/v/KBygAAAcZC7Bp5K3HJasYYk4d5i6ijGQsNOZcxJT/+3LE5oAS6Ls0ed0ACgkYKSs28ANkhjJmQoZeYV44Bg5BQmBSLGYDYU4KBcMPELAw4wxjEIBzMFAKI8ck6tU2S86UM9E84k8xt85So0jgEijKEzMPTN7DGqTUiGLqrIomAACBGjMTKyIcywMIhwJBCkOJE1gWeXGvqrKJLbpVYV0u2rN1WtliWj7MztqAxF54y8FM+z3PrH5qkq7u2tawpvu/++Wf3e+eAAAQV+jdllgAAAABUwMEBUynNTGSiHlsgDMBgAcAhi0phQBmDAEWYKAWoCWgLZoNw+ElOAvYvB5GoEiH8hQLclwjIF8yUEGwPsRhNF6AchARPj3LghaRZA0C+jtmIMfp2Iq5+HEc67wRmEVFTtwbm0+8iTmWcCEro5qz483x2isjrMKs/kzAAEgUujdttoAAAP/7cMTsABK8wzZ53IAKw5hlCz2gAQDHgwUHOYDTQ1M7uyNxXGJI5mglYCbDHx4vesEoQHELtEwMgsWQAEDoHAMREHyNo4yYNg9BhIW1rlOnk/DMGOXAYCKkNVToaZZ9Ghot6HJ5D9sJirlDNIBQm9tD4KCdl3XazcfLmoGs/KRMyb8vZ6ST4p4H7vwt1VA202AAAADDhQjG4XD7qAjSgnz2+6T8aVTB0SjGIHjIE0QQFRhe4BjYL5igBRhcBRheGJhEFpgOMBiWCabxCeN6GLqHJYC0tWQiDEQIyBkRBEejOHwgaAmKR8AQHMrlpFEWsIeMBa01NzZM/jD9qbJQsOSoybk28EyvF6pFD1SV4QXYgGaocm4WXgyj2Wf7v/vlz99/H6Xl20qAACCFTcttkAAAABuIiZgGAbP/+3LE2oAQyL1LWceAGgeY6as28AJJAA0j5PbOygXBQMniDAU0ZCBTkWxaMLAShAYIMrDOG2LQX8LAK8WgfpeiQMyrSBtnQnkLNRDSjPg8WBOk0OM6lhRHYwbRaPQ9V6HGIYYpJJSXngda+/em0pUJbzRhk3RxIk4iMvsSze1Jvmb51H/m6qoBpIAAA0ZzWDGVGjMXQcYwNQIDXwQCM146IwwhSTBYBHMBgEkwWwfDHYFoMRsNswZQex4P4wFgZiILkwSAVTBcADMwNN6bOalMu3PqlOulEalCeQDwTHNQSKwYCZkyEwIgYBIpjwpEFUyUbWIKFQIsEKCCsjiqwuk29qxGHxaZxh0Ev41+2/tPBdyfwcKLP5bmcoBopHKX01h+r36/P9c/+VO3GZwAAMEMW17bWAAAADmlRP/7cMTogBM8vzR53QAKDRhpazbwAwAQZi2GhkALpssAxiEH5lYeJg6LAQAIIE0wtBwACgYegcYSgMNDCIQYMJQRDAxPpQ5wOCxQ5JL3GeQqUIaBSI/MGQBorJ1pevw1lJ1uD9N/Wcqq60AOAq6LP5qrPPDDeL/yeCJR1J6WsNuyuzAcIgqgmc4YuwHcj26X7nf1219x4x0vagAEFaf7LdbaAAAADI8sQNAk5IJwhIAoGFS0wYDAAEoYp9eYwECMDYC09izyJyrANfYgpe8AjGsKsI7KhLorkiXVD3RcRpby2GKw4o9JLsQWFDiJztblkAtNfiHNsuYgyZdeTW8n8ldPg0B13OlLi1oHl0ZqSTU/+r/87Y/7/6/H93/mAAEINTaYAAAAPag2M91RP+fGOj5cMDkwMggmNLz/+3DE64AUmL8uWe0ACkYWJ6s7gAH7NQCANTV2MLx/AIBGKQ1GQQMGIgGGLoKmJoaGAAaGDIZGKGciQdQGwjYBiDmg4bI4k0CkWHizJgTmIkzhe7Vx4dItDjVZs3jDF0sEgpaEEvq5Fio0KPQ32FUcNuh6/JewqDGv3Yewku724rIYYmZjlb93/52z++/r6PV146oAABCTqJ2RuAAAAA+ZiMqMzy+M/ZZNLBTCggxcXMHAzPWgKgRhIGEAZe0vyBhYhBygRRzH6AUmUEdEyLqAsg3QTYMwdowi7HUoQRopwao9ZKxvLs1Cel4LVDi2h7Sgy4h2qB8utqsyUifuB6lQZbwz4BfWVUt0CErnJPXZs0+f/8/P+PC8us0imnEAAAADfIRzCEPjf73T+uRTy2rDV0nzHgMDCoCT//tyxOIAEGDDUVm8ABppF+afO5ABEQ8DXEATKRUTHYHDFsPzCAIDCIYDFAIDEgNTDUJDHSEtTYeAWJ2QA4o1xQ5IeANuUMZCMwcOGOIBF8MJZs7bIku2CMdWWyxQlhzWGCNwa1tpCuWdtdtsqalAkPfAOcdryncFQp6LEo+O9ldyfwvfd5+Pxfl2925wybcAYAAAAx5C4iwHscbzDBp1JmHHuWkZtyW5gTAbGJeBiZCAjxh5ARGgsgaYGoFxhxgZGFSCoYnQBRhgAnmGKDWYJwdJnCUFGg00yBCocqrG/qA6zGQiIkWCJaM7CwQPgw1Ap4aiOFxRYUTlT9EQgRE48VpQl6kRg4iAQc/k8tZpuKd4sHq2t9PrDqZJlNrYbBRw5bpcn3kEDxGANpuS1ptZu8zj+7349ta3e/X/+3DE5YAQ2MFJWbeAGmSXJo87kAHL293vHAAAqIVNu2SUAAAABw+MSA0WhJWCDCs7MqpYdABa1GsgBhkINmOgem8muWpWwDiEAhAA7Bqg/Cdi8DrBmnChKAOlQDcUyfKMsLIiVhdlI4FkQpCTqQlQnutdrVh+NG0OFSo1XQn6ALcmGCxPHpdWNRUN+ZJSq20f5m+t2+ZvjazXLrUPSgAAAAIm9Z7aAAAADi5UMVm01MSDF5JPvLwzEVjEx0MVhIxWETFARKBQYFABh4FK6MJhcWHQqEAgEk1QxfAuEO+bQrwKwsOC4WQxMKjLeJAM7ZQ47gwDGXuuK2KbwM80UlMHRTG1KIeh/qHJB9OVTCWRinidJQbieUoyp9s4bdncffi5f/d7+fr93vy/H93tzgAAUIRSX7bYAAAA//tyxOeAFfzDKFntgAoOGOlrOPACH080cHfRgMzGPgid2OxjZCml1IVASABGBRELHIxORzDAFMJA8IHwOCYQLAKCAWWUVItpzJ4l2kitrrEISp3uZsw52mtVWoM5eOTQdNQLD0zI4opJ0oLxhdG9cBdkrF24NZsOHLoEq01x0J+T0FDnG8JDnJNz37vfrtj93v7yr+72NQAEAVenJbbIAAAADe9854cBTuhwFpFCM1sEMhGiQHCgOBgQt0DQ0wYCS2kKfKkw5RvD0pIYZFBtvBaScklSwRxdHWDiE2EuP1PrJ5J49UTIxkhTivUVTTJKYhNdnQZB5FrgYGTKX13pD0ocrAyQiYOJvQkthatLNqTzdde82h8ADSMRzNZlPE2C1rDNvGUMPwlAwaBEDLtFNCoPJhfD3mC4EAb/+3DE4AAR/MM/WcwACjIYKCs5kAEJYahgbhomHCCuYGICphRAwGFQC+AQZxABmf+mTbz0yzNKzCpSrXNI+OCPHEBik6RppCoUqmoYIeAwQgeLECsAoEpQRDUFiEWhoz9jMoKADXWSWVpRFpTX7TuRxuroafeEQDK5bXgi9BVmg49dFH5qJ3LX3ef3l7d3n75v7tgACeJSRtgAAAA/9PjaxuP2p08ZdzQoJAzNEBFM1FQOwhkg0mKxsIR8YNBBh0CGOgKCA0DiWNCQISkecjjwTAVQhOJHUFLBJlpqNJJJDMthxz1xuIsFB6zmpr7YLUf1PovGMIHAyBmSWTS3CvxWHnIcX26WlgK7SL6HvFpwDDcpcJ5mGPBIblrV3/z7Rbu9/nc/uvWAAAAAn0f/+oAAAANaAkwMEDG2//tyxOOAD8CtTVm3gBqLl+WHPaAA3OTj426gDFJfEYHEATNeGQqAgAAQwSBwADC2YMBoYDxoVIaifkCAVwGwGmFYH/MgCUkNFrDgZlwrVyeCcPRRJVRnWShhUBBx1kvMbSJUSwqMpFocn+zdjp/bNhDkshjerbnS/UbxuzG8u/XURb2NTTPIOGMQcRM89oSDb6e8PbWV4z1SDjA/FHMRQWA0ZjfjQrJjMQAvUwzSfDGUCUMSgFsxjwzTDzB8MIsPYw/xSjLU8w4OOwLziCE+g/PsrTDpI31PEi0zRtMkRDZAU3axNGUBbXMCISYYJj9DoYQSGUhZMzGDjIKJkiy9QUGGbx0vivC8iQDiAusuWyusIKQsCp1QMxKBnEjUB8ajD7T467GlrS5tMH33Iv1R/h2WZ3L/2+yn6C3/+3DE5YASaL8++cwAGgmVqKs48ABw7enMe1QAAAAjTjkkkAAAABhkNGMBGbQAxhQTmd8yZQbAIBINCZgsGCIDGSzmFgOAgiXwEhEhNAQQMBgNdKlLY21W+ixDDPb4NE9zpLPa8zV63VgS61yG1wQS1pMZxWZSTBo0HYKAJMJPtP4mlAbIIAzaZXgeapNvNUgSP0fGcYvPSRXKj+538uXPoP/Hk7jc59wAAAACqN///gAAAAWlRgkBmeAIYdEYSPTLp9MRBIwUChIDGBQCZpJ5mgMDINV2WiHggNDRFAIoXhXhwHgAYBVl5SyULwhYMAf5vHuaDOpXjKa0BFFjPtHIhHIew2vtkZvCPNzaOq3BKQlVk3Jke/ZcqdYRkzFifyTe+7fzem3WczZgAAAADSXXy0AAAAHwdYcb//tyxOyAF1zDIhntgAI0mKjrOYACfwMPhioCHllwZUNpn1FGCRKicYYDhjkcmIwyJEcwyDAYAgqBDAQLBQlAaAOALwnItIBiWw0w6QJkIA2C2miW9MwaKFUGSeDcTJyK061COpoPOdHx2k5KG6M9KGfo3oiXYmvq1xWJWzJclQcdEnTPzr68/l/3qnluE++AAAM6dCs0YhqzGZB3MH4IQyMAUTA/A4MXcgYwUweDB9B7MFMFUwmgUjAiAOMI8EYYB5MHoBAwTQMzBJBhEQESCx9YnOYZiYDqOIQRWFUkzSjPMNMAHGm3SuUFIF90qmWqWLVZQ58HkgXpRtzUdkkjdrOPuq8jTexnKFwf7aw6/E1JMm/lj9x+b3CKWMUlJ8t3dv/l9H+7+KbjxoAA7TkkbAAAABrKXnR2qcX/+3DE2wAQLMFFWceACh6X6Cs48ADeBncBmLDEIg0YbDwGX5io1mFgIVAAYXA4hBACDg0MVUBYRhwaFiAVBgCSAxByFGLQb4yEsS4aQ9bGaa7QSIN1JyJkoGNKQB6wuCtOiKyl5UUu4MQhJxWIOlDTclHZOTHI2oRkoWg52xR9Y7ZvUu8+T/Hn8nUDkAAAA42F+jSMPiOMkIQ1HF3zJHAJMi4PcxSAETH+EsNEYwMwsBPTCnFYMLIKww5AZndMIIMUw4AoTELCoMAUKk54qA4IagGGvMZmo0KLZlyaY0YGbEhrS6JHBjhiZEjAgbMnEERwgEIjFFICCqggsIgIREQgYaAN+XuTaGghTJflEyhClTFieKxosuZo1tdUOKqS5rmSRMVZ/AMP3Wb0j1Rycw1+r3Ncnf3e/fM///tyxOiAE6SzMlnsgAoSl6ifOPADuuDH0AAAAIbNuSSwAAAAAaOgIIAyumtzgaVIRg8fln7hoYNExVCggCA+TBRKIwCBVFC5w8AAyiSgWg3SDIQDaDmH+Jmp04T8tFCRYpgP8etSo1NqAmBBziUZPDwVpo8wl2ojGiFUYyhPCqBqpX7vBb3SemaIbZ0NhNOp/Lv57JuC57bPF+J81QAAzE5W2AAAADQYxjEMYT2iADaByj6mvjWtHjCcRzGYJjQowjRMdzHMAACOQQSLKzH0BwgljCwDgoBhmhhgDRwiRpiwCsER0EDkTlhAQUBRMBDwANQEA0A77jyyhXir1LBnxVAP6linLYqQ9K8kqkc0iXGzcBOJhz2zrw2YtXnLj3Uj22IvXUtpWpRqKVe/c7+Hb+rnjzJOAAAaCXP/+3DE6gAWXL8oWe2AAg2YKSs48AOOW2UAAAAGBwoYaCJp4EGCBCZhl5lhKBQEltzAYGhwyWS0o0eUmQcBl5kQMRHZYStRKRRRyU1aTGZash0WmNaa1H3fgKDo8jaz6G2nrIfZv3UkUufWH/li12VNizglb0Zd3J37EgmbenUsuPBEg6o/FWsQ3I8Z3de99fuf3efr5FlM91X4AAAAAmTUjjYAAAAGo+HAsBPgw6ITjQTM4pEBEABChAEEBszqVTNgUAoLpBUBEQUJhayADSLCkhCAggA8CRvzqKkhp1hwIWWweaECiQZ2olLN4ngN+MVWGZyS3N06zVOCpzlqjoO0KeH+yLGx+q1JOSPlQtkYYLJSnrP8am+N/Os+SQCqWAAANSNOwzUy8jAoGcMKQFI0tiQjEkFlMXEY//tyxOCAEwSxNvndAAonGOlrOYACwwVwlTAjA0MIQHYw1Q3zCdBxBwq5g/gtGBsBkAQOjAwBRMGgC04B40RY1QJPkaSmyQkCIx4EyAkLLTCJk9jGGy0phQrO3ZVoSpZaiKiQ1RD5xkmVrspjTiwq/Dd13n4wZ6q9prc+RSy/1yN5QbJoFzlF2HpyF4yvl/9c/f9/fP19j7sxAAAUkqbllkgAAAAOvyT1EMz8DMCBAdephGbqgJAjAwMuGChRhgODioBiwIimXPdKGgEFNZUq4muDjlEy4yumDOKwOMxRgbSoddR5YIvz7GpI59Co7NSN/s5mQvxCesJddXb9+r13WmR6DK0DzkbrzPtYirwQxEtWfq9/L+/rv8+/9yeQ7aAAAMpw+k0TTDTPRNkAR1ZhjDCGA4FEYdYNBir/+3DE4gAQUL9FWceAEoGX5gs9oAAghmGYM2YQQKgNBYMHkG0wPwRDBmA4EhPDAgAYMG0BkwYQChrscRUCQRpDBpgCKBa0ygYEBQQwIm4QuUyS/TDQFtRRLWGaarerUoCqspe7zZFb442kPWGkvlI3sxjd2WP32GZA+svlNd3rEPXqbjaUr200tua/XPw+9++f3+fdnAAEAAKIlI2mAAAADlJhDRY0DkkPzYJnTJMATH4GTCIHzIQUDQoezDgXzCcSDAIODCYJDCMBDDAHyIRQEORgMA5P0FRBbTo1Kks6IFp0N2V4jKNFFUKZSIVKGBXAXjLKAwZE0vZFp58qEGJU6CpUdpEkuqxhDTbL+uKwt+8FnxRPtuLzZjoJlQRoz22GzbgOPyOvb+rf7n21+u/r8PoIbAAAAAqb//tyxOKAEGi/S1m8ABJ3F+ZLPaAAckkgAAAAAURMCAQw1UTao+NQlYwuQwuAUPTRg+LQBYDAYDgYCIbkgFTjGgknyMc0AX4NwWsWAl6HQSjLCVxKNsg0UkajQJ4XZQlMgiQK9GnvGTCe5vkkYTFjkxJqqkfY4rJ5gcKl8doSzv5GGOlnUDze2vbcXUPX1ufyvXUAYAAAAyhiWjCdCrOMxbA0zlTDlDYKMiMJQwDQzzCsDcMvYlQypRgTEqJ3MJsaIxEAXjDAAlMOEHMwdwWDCxCUMNMN41LlNw1Uc0Ds70s/3UqWjhq0cQZZNg0B5w10cwwgzJUGDUDCYko8FBwsjJlxVBgEStYmTGBDP3K1YYlimSyxK5blEluTBVLWD0zjT0CU13jQIHfeUyquwOTtKdJ/ZTf/Dv4dy1f/+3DE5IAT2L89WdwAEgcX6Ss48AM/8+3iziN4CAErX8stttAAAABgoAYkEi2oYABmW9oWei1I6LoBhQCBpuYYCoisATPYKm4oeBilsUHYKRNT0W1AcPI1KDK/EZ05VSPYyl74BVWbrQOQjOyFxGHu7DsLfbNKuVJiJ84L5X4w+N1H6lz8yWeuNNze+OSb2d8fiNy+pZ+vz8e4/V7+XZ/6jxIAAAAAdO++ygAAAA3yFjEY5NaC4xqSz6R8BAVMeFAsCgIK4UDpikdmRg4YUBZhUBgIrwUYiBw0QCEKCQ1jXue1ll0+FwLpFCIXNcWm/jA4pDcHUDtQ83tOtlHBKBUEFwLGJdjVt13s4MhjDXn/o6apAcOSjN3aWNT92qtd1GgwLGtWvuf/e//efr7G7twAEAAFdc+9uAAA//tyxOYAFdS7KFntAAIZF+nrN4ADAB8/THF4UCTYY2AZ3g9GMkKadWQyGwsFRUTFBrMUkUwQEy1oCHREKiYcBcDAZaHFu7IS9KDyDLEFLk/kt6FIZ2oKU6jkIednbdrthUrWnXd5hKnC7Xmtx2lf6KYPvJ4FiOEATjzw9FcYFlsolM/cZtSQzHox2z+Pfy//uf+H2/rcTQAEBSOpHbrYAAAADe9854cBT2h0Go0OAzWwQyEaGAUEAZZgtkDQ0wYCR6dREhe6mq5i+LDl6qbt3weVFlPF524P16HZTJcavYDfh7otDkRfObHBwwxNk1WDXlXZGMI7PxuK9YBm20fj/ITTvJKIaroHNeZXDbJYjItTfOVvy+Z7973Cdjd/AAAHcUJnbtln1/CHGK0GMCoGJhEG9aHhjCgAlxb/+3DE3gARnL8/WcwAAi8YKCs5gAAGjDUdjEYNTFsTTFUJzAsIDCIMzFwEzFgHy8J6zgEU2zQkMvcZYKR4lmOwiTichAkAT2GriXet9lSILP4PWKjowOYgpucH1oH6yGo7tbj9za7moXn8i8awk+UZzkO5zjb1oHuSu5Rfc5+HLP1+fzn/dvUgQEogAAAA1rjRjHoBfNU89k1fD2zHvCTMQoHAwrxWTB+C+MK4lAw9A9zDfACMLcIgmFbAQHZgfA6GEWBwYNwQ4yCYe8gbFoeFweFgYdILXjBqC3RngQAijBwAExKyZQSZEArtHFiic6TIMBokohIrLXJgKmK+U42CuXt41nOO161FbTDIR1zKVukTgK+/t6W1KXjz2IPp57O/+Hf5ye1NKzPHbAAAQVvsmstoAAAABVSl//twxOOAEHy5TVm8ABpCl+aLO5AAMaVjnfqJyLgZSJpwF1TFioeajCCcWAECavC2jaKlTqBuEZDkLuOBNimEuOsK83zKFnI41SrhIBOBDCdDMH2YwnhSl2IWOsR8XF+YgNdXEXAQ4WomryYfB0j0FwOBOla4HKq2u6OwtTRtY7bvxe4bgb1D7j4WkkyADHgLmMAIP445mEjS4RiOO0bQ0XFazBIAgMT0EUxkgsjGeCuNEA5kwMArzD7AKMK8DwxPgHDCKBTMAUJcwxg4zoXjBbjXYjlWhHgEY8xGA2ZsaCAxgISw+AOB7MJANSTAwEDDFNUyyUYCRFGAhAhQiEcjUKhXYuJrLgpU9mXpwrHphwIjEuddUWeq3FLUmuNWk8AzsP6afLm2o45Nc+vz8f3+Pe59o9UGvuP+/v/7csTrABR4sS557QAKEJgpqzbwApAAAQUvbltkgAAAAKxKYiAoOeIKBAEl5qEsBcFIUFw40Z0DBMOAUAk9ysCKuBIBY0EiGGLUWEGkKwkhITqCqJcWMXNcthoIcfa6GMQAS5LxNQ8hNiGJ5VHoqMm4jE6oeCiJKQ8i2A8tl4ZENlFJiJFRo7ZM0aTZQKhfn+9fXn8vvGieVQABXJrrqAAAADT8ojDklTIocjBUITgRPjQhJAAJhhmB4JBswkBYygHQyVEMwXAwaDAMFQeAUwxAEBBUEGLsQIjoLNRhbqoSpEUMnG7kRZAvVu1O50dbvQwNKGuMPfNx3ozeS1jWlD3t5i0hVkkm6zrUTyT9Xb8YUNFPXZNTvNPRTDn3P/n3vr8/Pl7xewAAEAwABWrb//cAAAADz8UMziox//twxOmAFdDFKDntAAIKlilrOPADaJjJA1OFAAxIKQIQQCMDAANC4jMIhQCCYwWEjEIsMNAECAAOGYOApwBnI+gqjyWlegva0hj6yGfxZS5nTQxYJkbN1DHFWFzglmTw0j8Q+q1lLnT0hlLXo5dcOo4ja4MmtvJeleUcl0pp41MNNtvdKJDlZ+g1yz//3/3//dm1AAAJKRSUktu11oAAAAMVlxhIEkpHsIKC64jGy0JcBny/2koeJlpWp1l+5EAkg+BISQELQ8LWPk0BYEocI0iPUAKMT0yBvjgDjNo3i9nmQ05w2SSDfU7YQMmq4KaCiVWbSoij1xTIT7O2IJWIarFddKVaY7rTn4F/E3P7a/8/lngMAAAADlENSMWoLY6ZZYDZHYAMKcqIxxA6zAjD7MN4KYz00MDAYP/7csTigBGgvT753AAKRhfodzmQADFMGYTkwqRIjCyCmMOoA8w5AbTCyCRMTkEowqQTz44s42NOvXzP0E1MHHTozN1NKPjKhkCEoqFBlUZDIGNkoYPCw6glJjEwIEMLJGWkRoFgkhGyggFixDkIQcmC0Ik8JQl6qJirT5555pWVX0bdV9VyUi13bYNTPzKZqrAEieeJSGbv6sd/Dnfra/HnPm59bwAAAFOm3JHIAAAADdg6MKE01rbzbhyM3gMQgADCowKITS4LMfiowMBzCgDLeFxgYDRAChoJFrEOE2XAL44Bji7l2F+APQHyQQOBmQkMxHA8RCxCyVDpMIiUOMU0UMQsnys4yhtmoWGEdheiFs9y8v2Jcs9S30MVuYoaDYFHMqaa+v/3Xbv5vN4bAAAACNTbkksAAAAB//twxOWAD/i/Vbm3gBLZF+TLPbAARgGHg54yKcHJn79hybkXsCBI21BA0YYqFFpwMCPymihGPDSZwVhggFEEJAPoQNBmQSMliEhLiLG2SomSARBfRcEYfouxgRCXJJYZEFUchSJVkeE+RpYkBRGPVU5ue0pBRjQ+gHE+bWZoxN9b9u0bXWrya14cNKKRgAADBKGsMIwIA0xiZDEwFBNElJM1BiNTBDBwMJoDAwzRAzCHAlMWUmAwGwTAUH4CgjAKB6YMAH5hLg1GAmESYQwF1xgSxoA5m0hrIJhRSBSsRkna9AczMscBCcdECMCkZKXZXomNK2tJdhUJI0aYdqt6+9d/2mKpretqytRcKarP9PQfZp6B5bsory7UA2IrMUVz/5/7//rf/ft/X8EAAAAAqjUkcoAAAANNB//7csTcgBEsv0dZx4AaBhfpKzbwAjBggDbqA45LJPprTCQcsmYgAJoFZ2ClMWDEAYjA2vCwMgoP40Q9k4BBhHC5IUoRznSyFgUhql5PhmWhzFktOJgi4HmRZdR4hoDNjGGlzrZbtqD2t883irb5cKaCqrLUIsD88HThrf1/rz+F8b63pd5zPqoCBQAAA2q2DjNfC6MTQqowahOjegTUMywZwxaCrTC2CWMEMNgwbQ1zBLFhMbYWAxHAPhITQwUwRRoIcwkwUDC7BePGxAaALsSG2bSqZmGFpBFiAysL3TVOEQnHMGdNaPJBiHYWDo4AUiSAB4GwMWCDQIiFBgiCVfK9g+kgCgZMzSwo5GW4N7S0sahmBpbaeetB9LP8t2bl+pnR/U/eP3/tc+z9/6oACCCFTbkcbAAAAB0M//twxOmAFAjBMFntAAoAGOkrNvAC+nEHmZZAo8bDVQLBgSM2BgxYOzDYOMDiBE0CB8FI0ZFQNAoCAhgEEI+mJ6aCRLCB4KnJjRB6GyldeKrcXbTLjTmV80tisQY86SVTwLfcMqAo1bYfqtak7N2bXIxCGGUGluxVoMQgWzJrkbicvp4GvyfK1ue+Y/7SS+86ViTG22AAAADVD9z21AzpV8jNM6TMBEBUODWZRDQUNDF4rSIiTBoBQUYRjgDBgyE5g6GokQZheAS3g/U8USbU0z0lGABZYaeEoDBVGhEHS4qOjAF4r8Xu6SnUqY+y1PeYalKnfZpZfKu3VvXzvZ083AsD5P1L38nJBQvzhAtHjm/tJL7NHdv/c/W/79e95wsMAAceDDxptJhHISUgZzidJkYgJGRkJWY7Qv/7csTrABScvypZ7QACI5UoqzmAAnBiMAVGg0feYHYBJguibAoeQMKtMMwGcwlwVzCGDpML8MYwbwoTf4iHYc/8ddwduwblOF+wZDICIMphaYJqjiIzIRy2wCKBxMSRBgEFIy1QsmIkQkYlY8bYIQg0CbSWrz0hJgSRT8Xb8WU0WbMsflK/p+UStIqJto+DywzDlNCZmnr9/L+c//q/+P/9z4cAABBDptyRxgAAAAFR0DBQAV016ajTJIMHkEsm0o0QICgiCgYBQXIgqmcBQKtoMASUAZJBUv0ogvZiCDTbM3U3g2ORmEvKgGfRINf7OWgtDZYyKo1KAW4RR8aXS2oq8731HqqvJB+Li3Ivfi1WA5bA0snKF5qWKT87v/z/+/37w9k8gAAAgABty5tgAAAAz4NowtD89+jw//twxOaAEcSxNnncgAKfGCUHPaAD3ihI+tlAIXIEh+YiB8aRG4Z7j6Y7H+YakcYwAcNCyYlgeYPgwYkhEYliMieShADcwJQIyazpA4ENvwMmmIIPOFkYeWWm3OtCgBgDfr+fFVd/mPLWn5rj8SlO+TKXL8okCLQWoxmYeq08vJHMr8h534zFpWpj1UTOnkhn/q/+P9+5+v//rzwAAAABt23fWAAAAAxBCIxYEEakwwwBcxtn0xpVQDACFAxMFQGBAfGJxEmPAgg4SSECjAcER4GDBUFggDUAqzQdVCUAyhkhUT7O8ke0qGyYKmqWTkSd751s8QbeFKWOYt9SEdsQDI8ph12+adXZgqNdkooYfpbF6zXfrj5Suf20iGo/MS6O/9hb3vQkrcZTuGOGEqiJZjZQcsYTGG6mlf/7csTdgBBQsUlZzAASaZfm6zuQACEvxjkg5wYTAJbGEdgxBhQYK+YUYB5mJRBNBiLoMOYSECEBgM0YKOC9lAf8YRqApGBcgjJ0ZJm3zibCOhgFomqogZLIhlZ4GzwaIRcaheZpgsmLRyYqDZgkpmGCoY7BxhQRA47CoTMUCsaHACORgYKGKQgYFDBj8AAEPlUOAoPMVIg5km8qQiGZEAWRL4JiChSHANtksYPTyhxqETUNdl3mpvLGUR3NTgdVm8N3/grlbD5/4L/Kj5B+EMfnL/3rv/3//9d/+//4XLYAARJZxKAAAAA81qY2dXYxLJYyMGk5EGAxaLEzjM4wGBwwgGUMI8xBFwwKAMDFqYdBWYBgeYUA2YchgYHgeFoG3AJEChH0RiWAaJpi0SrMYA/I0BHkaAXteJcS//twxOGAEYyjQVncAANtneODP8AAum7MSeeWtFep14GdNTzkvnbeGleaNV4m67YJN6ppp1ZTFtyimn5VYxdXOFXpb3v5///3+f+H3/tXAAAAAUtORyQAAAAGh8qZ4ZRM+wcCzMgEMKh8zOaRoBmHAEYGARMEgaARYQBgPHQOxMeBSTADEDFECHgFeVAtwry5DjTSOH4utg+CRF7HgTsVxHLs5FI5MCGiiNovLcuFUo4tkwss6DubqdVifc6IKY8aLW1FCrEph33vtnz+F8b8/bf41QABkRa2yAAAADxomjFErz4/TjjmGDBM6jH4HzKUqTM4TDT1ZAKJoMD0wBGAxuCQxIBYQgCBQKMVQYAxHHjLGTZbMZ8VFBAZKQXTDowY+JAIrBYgLpuiguXUcpsK4GEP0msutbWchf/7csS/gBKEvzj53AACERio6zjwArouBoLf3Z9zL+WMlqv9OYTEuaHAz2ShS2UvNjXlUVlMslNHc79z99/v11unEAAAAIfaT3XQAAAAGuQ4GFhBmkcPmsxKGV4KhUFAgVjB0QSh2zG0VDBIHTCoFx4MAKAgiB8wGBoIDIwKARdJd5S0FSUIRrRSdJti8qlKkC2EqcVarAplqa3kBTsroZq6Umhlfak10LNmH1X86Mp5EHmafI7r9WmzS6muPdKqsooq0vqQfXnanPz/+fz7H062AAAAQmbckcgAAAAKMAw8HPKOzeYs/nuOVeC9gYJG0oJpAAY2LAEBAwJAqYqTZQRF+grDtAMFQDkIEGWlzoM8uCBI0fbOQYmSUXCpVioVIjyIOA1j0WXA+4KSIYajuIxlYhSw8QDatM8f//twxMWAElyxNvncgAI8FmgrO4ABZeFOyOLTuuz61iDr6/35vG+d+bxVgAAAANKP/WYAAAAABAGIAgeSVxkQ5nX92euMZgMFGIAYY3G5jENmpVUYvGwkGFVDAgFAwlBxWMBBdBR9kmS2Ja0MqudNCJKYyWGxCBwkon1hEIpG7UjmuOrLGWSvtN1Y1JsINb98orjKG+gnOqy+AJa/0Im3OmIHnIrdgK280ftzPPy/eH/+P/z+/W3BAAAEApackkgAAAANhDQAIAr1Hhc8itPlzwCKlgTMUCAuFG+lokCgwEQzLWjQOAidFMuo/AC8G8EfDrEnb3w8FCozOIWhR7FzJqZInZvmKqkQabQeCYPIsaCgrhxeLWi5jMJpGYEox2c1qGWFWpRQW0lXh9QFibfg/FPP4Xxvz+D4YP/7csTGgA/Ev0lZt4ASM5goKzmAAQAAAEzcm0lAAAAB9neHBUcYkURhYdH7IUaGGJiA0suMIjAw0CTG5pEAeQSGEAmEEkw8ASYpPWDQiMaEbwAcQXESlUJUYTkR7lK5nQYIz9n8Uj7MG54TTO2Qyp/W6vZD0gqSuZd6EcnXXeyE1ZdWztXsmhzULpa8xF6V7o7J6nfy/+//4//f59b49QAEAAGk1JJGAAAADgLTOMKcyuDTDAINCAMtUMnIwgCwcLyYPAIUJ4BUPBg7CAynmYFAamAAqG2DmJWKURwcLCUowF1kWNXIwnh2uSCIWQk81YPQT0x0PLJVJ28E5lUQs+65ljLVDoSMByZnxeH59JyJQyXiAiNEGbwfmnm8LpjjdAdrAAAGVIfaaJphZntm4GOeAYYVwxRgYBXG//twxNOAECzBR1m3gBooGCfrOYABHqDUYooH5huDJmDgCUYC4Nhgdg1mB6B0YMgIRhTAJGBwA4YGYB4OBWE/j+sDyzaOFURHKZQ5oFF3RSwayJpgTCZiTxIB2gprs6ZJ1Z6oUE7VGPv2vO86kipGY1KS9UqYONCOSmGKsXnZW/VNI927rV+vdGZPVnkSu88IVQAJGzKi2AAAAD+ycDYgrD8VwT1C3TTkUTMQGDDcsTMgnjUwsjLg2TIkQjGUhjEkFDFMJAUgpgqMBYFMwkD4GSmCiCJwqwZgIFUaYARQU2bKiCIOuIIxALHEuFTNCTUSLRmcphqlimUedYcAZK2JcERQaXCny019eyx488X7hmXUcu6zhurmOlOSSKdk1JRVO/j+v+/9r9d//s/DAAAAEqbcskYAAAAM8P/7cMTfgBAcsUdZx4AaVZOmSz2QAAMYAxmiHm/zabFTRjsQpwggFmKiANJYwsOwgMBwKSwMDABiiFKDwjBbwPgwwjiiG5dVgvx9lyPVGpovY7lYmhcDeQgsZtnYgTqLujyxpuh0jziINgM4xjaS8AyWxohuoRNTcT5ls7MrnyXerddeN8W83m/joSpR4EAAAxViQjAgDcNtJIozQipja7DTNGxL8wLAMjDxBlMHgEcxqA4jMqGhMMoSsw2QBTClAoMJoAwwEQETDGCFMJ4A050YRTj+EDfBz4KTyWxmgaFSouVXJkhBjAQ9QGF4d5MAAh0mAs5Fh6jCBpQHAwwQBy+KgEMPVKrVSRMcQWeSZJQLJWwN7KW/+FTtHQq/dGBoerStwoNkEBSa9/2P/v9/P99+/9TVQAAKql//+3LE5gATYME0+dyACgmW6Ss48AIkkstAAAAAcliRiCrktwZN2i7OBQQqgi2xwFNaOgMPIE2KpKMzCCUwkFDUjxC9EmDZEOE2J89E5Mk4CWNilMs5WVWjwD5a0ODnFvOgdJPWgjjFayeKQ91DKQQK9BEXEpdoiOqI2IsS1hHKYhp2Qp5v3+d/XavmvfzZcPqeAAFTVluwAAAAPNw4zysTVh+Mfj8/kUDPqHMaAMw6LTD41MgAw2CTzXB+DC8gNJBSFweYWIxeQJGGQFuJIAdQyoCCWUncisHQXKFgAa6KbC8Wstyctr0ESdK5+XnYvQOFE33vt3vzkEOopRcfmy/kGRSU0lyQYQXelM5MM0gOepYnK8r33ef2dt4Vb/Nw/LKXPGcwAAiSTbsgTAAAOQxQ2KoDFhORON7Dw//7cMTpgBUswSxZ7QAKAZjpqzbwAgeAzOZkDAyYPBkZHk2ZGFBgIFImBggDgoYkAAGDhCVRtBdW8DDkpd1zGRqPq2OtZb9ON1bEulC3nEb6o67UJz2vS9mWVCt56qljBujYG8bn135A+tXcvfqBMY1amGXQDTzMCVIi/8ak+E1uU4T9699aM00ewlYPenzKnQAAIIfW227bGwAADnZQ3FQMgFgUJmjQJ1LWaWbBwiUC66A4SM7DRoAaogeJAybxMAkYBNohS7aeSuDOFXkhweaHXjcFChfacKK6ZTDlD0z3mU3Ym0WF0Ch9NEX1kDY2zxLGqr9YRkDuUkAxijzz+bl8i5qjbedgPvaZ0oHnJDdpOUkAVJiT27DyWnksxTcrLX6PSAABArS25JdZIAAAbCnBDeArhG80OnP/+3LE5oASYMc8+cwAAkOYaN85gAJuMDJhmElr19msgJk5IW9ZuhOayCAlJwLQAvATKHEAFKJQaBcwYhCB/h5D9HITcl6uXwKChVaJLmmCUxmMu68fs4vjPVC7R4wELHiYKSJ9tBoBngqc1C+ps+9EBHmyq49KtFlO3MDPkM10iUMZ1Im1wXmc+Yrgzbk7gUkFFhJJKgAApwDBTJOAkg2kpDH8LMtkQ0gEDLZ5MCGgHGExcEiArmCQAUFgKhMkHAEASgwhCRUci8LiNGHUnkGCQ6m80kcwtSUGJ2xdyU5U/1dy9wZh9Hbeq9+V+KxuXfajU1e/mNeWXc+fjnSb/eO8uWdOsZMWZ5TZfwoWAIcVv/5hg/v5JcPHjAY0Xp/58HJX6BnqclGBxICGh0AZMmpmVDBQiGgTCaUCxv/7cMTnABJUx09ZvIASVhkqKzbwAs3ASdMyIEEcWVvEIipwigkJMxVAX5NFMpBGWoMgEWozoAgh4iwwuCgAXeu9wSzwQAaCzFiDBV0JmO06lqngx+5qT31gNA+HjGPYDKIUGMRNnjdMRVYbWkqy3Oru41LIfd8k4l5wOqSjbH68FJI4Bn/6vAAADKBGjjhWDN6K81+jCO9mwW6IpCYPWptkYGoAaaBsd/MeuSO5QalB0o+I8t+woEkAsfMGPNQMDtxoR5cNhKKoOOprwEicQjxkKlGWqEgBjtbWADQBGU5Bh9tiOCQnyLGj2M3UaeK+2ManUqNQuOwYjML1Rs8eV9BZbq9/LBo8vPGivx7/iD4/uCT9Wb7/gpU/X7xpRj//K6uYU4QTnrWAVakZpFJ0UpGPEoATaZXC5qb/+3LE5IOQZJtAfcwACk+ZJ0nNJXsVGHy0FhgPXGD/J1kWIGADDKyZUqRhAjACV8VAGfpC0gyQx62dDwICjGox6611K9lD1JzI5w1PwyktCeE4Bw6EoEh0D9y6EdDsWPTRQmKssXymysX1tS3wQvOUm1tvXo38n8ne6j9kfxRx7kt4g8yLpJ//8otxj9Gps5IAAF3hfJ+ReAbowAHPGFAK7GGAZtQoYa5AZuNBDwIWmFgxoYqFiMWcAngDo2BpkPFzTYJLQrKciInIXxN3UUi77jyN0Wmq0M4kLDWQP5DjpOcuuH6aNSWTw86OcOEMYGTBBD3pJIiTT9MScyM/m0dD4pJYUWM/opad/YtP5Ggso/2m2P//iqo36/1O9GwkAD7X4GShrIecHHGjHxtZqZS2GfHRuSkY4cmRhf/7cMTrg5NUrzpuaemKSJmnzc0xOZyEGRyTDkUqCdtDNCCKJmHioIYqKJ4A3akLCqxSF4aZOAu3A1x6lltDhNSNNq78moXQTHde1VgKWYQCcDAN7WcPQ8IKRoGB+QfSqOGjK3iGKo+4nWnqlGMQmBgkNfaHQGKGwKLpDF73M4lGmSCvRQAAC8CwEzQ0nKEOcFA5hFigaCGBUMYYGxl4AjReGkoY2FRCMBQImKCGRrA+MqlongC8ITgaeRtMI5NU4pTyILMixkenWQvehE3lBBLDVDnQaZBS5l5tclmb0JjtftRKjftKSRqIBp+fA8Yn6O7FKrlZgsptWlWNv3mdpa2OdiKTh4MAO/8r2/4pKS/8p3J/sNniP/g2IRHgugGgoyBHAgVmgkIYgN5rwTAEbmNAQZnAazTRgKL/+3LE5wOReKlGbeDNijOZqIm8oXoQ4dhBpyFYRxtGQynGMnJggB5CCkgFKQIHliK5xELCBAQcBg5MBl1VIRiWxlaLMI7TWo6sJDFJMw61ecu0olLBg4XAMNtwhVwJ2IxYyGoWoe6WtIHHD3GXLhUosEAQ6ToAJxEHQHdHLEQIHCTTLPsVTAAAFN2UGktgOyDQZEvocQcmBDZqAMYQlmVAgQrhgwF5WLk4oEjDJDANCDFh2RCAVqdFKWYhAqWIMjTEm3hR8kMdhK+lV2n6qxldrD4xnlF2WSbkpaS1h+xeYDkXJB0wCZmlSoqx7L1Kmj369aHP9es0NJEYoIGWBhDv7FJMO/4qVJpmhWKMD/vX3P//+dA4GYkAQSi3ao6Nbq6H6QqRgGVJpk2S8MBTnM4l9c19+8kR+/qzbP/7cMTtA5LsvURuZY2KM5VozcyleDN2cXkNcLhgXutQ6LiosyvUSCia0f0VDxXzlS8o9yLB0SLv7SLFK838tkylP/raJyiUZUd7KprBkSABYiAoqCCR4oKmTnu/UDhNAABkVQJ11SmKbkGH0yViTLYBMhuYyIBTHq8BR5MyK8avG7hEw02hVIc64RIkSropCSQww83olV8OpgltTMBzQnTXXTkl0A4FBEzNFiJKAoBBCEMWBXfGsGkiLAJYcZKE0wDRNxQUiDCClL2o4StLaXU6zqLkPkzzqUE2qQmJRKiBAdv4+6wFtWMn1iNK4vH976+PBq2bf1vvX9ZKGwKDAY4NIMO5UEzSVNFCpEMcCgT5UYkgIAlNy7ZJGq8dKIjBwEajgIDguwiBOgyyAqgmUofptE9R6uShcRT/+3LE7AASBMdKbeULybagrN2HoL643xRdK8lIx3OVSuGMkioL3+xUm7ZEJCELsiEE7/esakgwYhHftR/vKiHc0YQId/Wmybv//7SZp+x+04tCI5pjCL2/IqRLyiNxQRGHtdlcKSeP8Kip5P//8K0nAAABcY0Fvsx0GBMUBs0KMpz5IFwQ24LnzbAkqhBxIASBJNGkoIetiIabcWmiYwNASE+NjB6D4p74vgBTCwZkBpyTJEDd9CcunOcydR9kW4zUlMQWknW7L+ZZvUzPKmxuRpTKBc69iNBod0sPh2Y4/xrlSIjqmk/Uq6FqEf7lNnG4Z//6kmUAEsBR0NBZz+ogLkGvhICJWgVUwVAjNyXfrSEnH2ED03QIlEHBIp7nSGJiEUJfRixSZpgEY0PEIpmiCF3BQCChDdC+b//7cMT/ghZ860BOaeuSBJ/r3ZeY+7skeJM55JixM0yaUpWKDjb32ByAOvlpUWQpDxF9mSSXEjayQUIT3IBgCH/9HH3JqC1oR//MtGS3/ec3zGeqEmmHkO/bXRlE9+JgcWAQWP+Ig6AzbOIQyIMeIDAKBcH9LWDlAAABljoQOg/IMEATJWZGg2cvCAEwhVGkALPnwQVEz3AWkbprDzKJQtHK2KJ2iS6tymaySamvK5uKwMFSnRLSnWGmoXU2QrGldOKlORDilj0xLFLrJGUFIyePN1B3VSlxUUT67C30xZuY3N1fP/9rvKZzS/+YMWLfaQCRzWMD4nxEaPiUJCeu+GhJYQ1BUBnLAkJJEBv4uQJgeNAoWgDRHFfRt0yXPNOqQM9gALDMhLki9ENTfAJvDGhRVwwRFAURKQH/+3LE9wOUDOVGbektwiyd6o2mGspQWBABKEkox3AaoGidPy0wZsBkxDQTDCzkBC+DbryDEcnjfrboB0E89TeH1UqW0iUCcylK3MLGfadmKll7uH3XRt71dh6pDxNPPHgnMRB4/0CIh+jmOQb9VHUNOf9Cf0P+d/OJEJJ/LCfo1B4AAACNqpg0GHDw2BgUZLRiHYxEqAUchgBjzMHAQARmnsZRBKkASNAgGEIUFoHUPoWEir8vhSiBCQLJZ0lE7Lxkir+tfM+QTEXQ8iEiV3ZW9LvxJErGa5q1tatA6ef2WRXak5nngwmQZ456uyC1jnHX4pQmY7dnHQfu8ePvVB8zrx11IN/mkJzfq7ejs151FTqpBwg+I35bt/MoBAJTcumlOxGyhFC3x0zaQGxXS6rq5YvJIRp7ajfcvf/7cMTzg5MMy0xt5emCVqepCb0d+D+5yaX5zeu0R8lABYpcofiswogb/5Kjjb+DauvVHF/8F8+qcRJlTxt0UGTpVW6gKL/2Oop7akGCdW/URTyiIoRuZmb0MKNR/71GHJDqidYbqoeKBxUAAHRFMMAo7cKTDwIMMQIuoYPOQZbAqSTKI3HQIZcJ8KMHHoeOQgDAOMrATVkWLmEyg4umUNU4YLywGRJ0SH/qypPu4DUrE3aHBBmZhvWpMSMWKbM4dRZSnm4g4hDkS5lhHlG595b+NeWqIW5vK1SMySvo975fjs937LIRAIhod6u2+MGVBscbdU8kH4/fPnzZV/z/zJscaz//k5/6Sr9HgpO9AiBjWBjkqEWLPXzRBBRcsXWCPb40ZSvk9BHScEpQYKmlhVNIo8ru06l+Iqv/+3LE7oATLT9KbmTvwc+sbN2Flqrzbb3qsNFnN83RdbipzXq0DpBg3DnN4igWQBwEKrlBI8H/BR/+gYP4+ST/kHzxDMqupiBCnndviTf7336WIgoQp/0cndwkKXfn1fRSWKV9p1rKCHWY0VVnOCGBRky7KgAAS72xDo01sZDMyzMWJjgAfWKOAq42YwJdFkRmBInIxwNbHRDJGNkSauiTcm3MZiHBKSn+axgldUcsQzRoTSI2tyNY42mjhWupyxQO2aH7awRDisxuBGOX9vNImkUjpJP7O69I3vwpOyDiGZNKoUxC7dYYO4Zmf6iG7gRX2SdWpSoU70eZkWZphI9qsxAx6OrMUQRXfKAZc9yxD+E1SAyojEMJAeRf00YlTckUpXxIW3vOVYwOwoaI9JsFIBkD8UKzKAgHJ//7cMT6AxXVJ0ZOaW/B+y1rzYQXG/tVqehRVhMfpbztgh4EQlBEbNl7etUl+ub+xRdZD73FQ0QaSyUQYXfzqG7ppUmZVXXfNwf/uv/VZH/8s1be/ftqTmVHIOVf/OivsmEjxyve6T3de3pbWFoovoz66ADJK1sAALU1MHAD/U9CcZPEAqkMNdDITNAAagOIRAVRJnogBzLE5VgKBB4vL7BhDJjETeNtKHjSXpUxwLDyzqKnp25UJCHEQJlHOSpN0CDJuREGAh2nGSJQIoCO5xpswESHiOSE87tjEWI4G6tp4iFCNx5La3BPO5LiUIMEWGpJ+LQBz9qHI+a8aDoiQ/e2wopp8x/7TuZr/3/EfXiUUpu+H7/+lPaDar8JKa6Q0vATjFCADNwblmGHnYGjSIWDxJE8x8iRoHT/+3LE9QOS2ZFUbSxYykEmKo2sLbF0WMmfjKKuIqcGjvmD1uuLFGlsgJoxxLanIVP3WnO08OOkTUtT8h01pggBEVGp4sqqNflj8s31ew31uUP5w5U591q2BUykbBQmLTDnmpfXIfT5KP3TpnqCUcb8V/ekafz9w9+T7+LvljTU5C3xf8ImlcdytX791V9TG1zI2s4nj+bcq9lVbSoIJgBRbMGj4zXiXZMH2cxMASqOzUTQMDBIwe1wEaTBRrM5CYOCZk5gCwqC40MugEAAExIRC9g4VANfsAM9F2HhUZBQMXmNdEVYoVAsURhZCRKbTHnchg7uv0gMNJZjuEoxgSetE1CNOgWKn9dqj5K32AIQwRRpZkmno0Kgi/H4fVyXvnlZklY3G5TfynlUHftWaqqksbFFpiWVprVqn//7cMT0A5VRU0pNvRiChS7qDbwtuDdNmka4z2GnxXuHlaUnbOuqX7lv5/rzlmuw9xdSn7P/Osv3/89k1YAShasXeKkZpyBgeaGRpkPyw5SqetH9+rooAYRiwQBkyXOgoARG9TM4nMFBo1QwwwIGAkGZpCcBmfB6YMBRispGTgIqMIWywg86MYABwo94NLsFOCYEQAwxOlcZRF+UJcJ97gorWZAzK25p6PCgWYkIZGIYGqGNy9qFUjAg1Gt9m2lcflctGhD+NPfycvQ0rHUfqL8l8eSOWvQcpZZYqCo7UGw8juAsNCKbEkuykQJoy1Sx7WKU0kky3udw9Q2zWKmo6m+kjq9nI98MjYT6ip0TRar5v33fH2bHN9NjTj/nl6ACZFxCggk1+mqAAAA8W7QrMwQ9JIZVYCb6IRv/+3DE4AOboTVCLm2Rw0Ev6MnNLfgk+KEFUJhzbUcNEgd/AKMSZkJ0mLAgoCVRaPAhBCYaAvUErFqSEOBOUBUAcslTsz8RcNHUDVGrLugiMPC4oiNgwAFSQH3ptp2rXkRMSyq2r09JFrt49K9LkapForopZRWuQJKkJzaVpfbu38Wgau34Ccemfe9NS/W9ZZlApHxUCNT1DKDoedJxPQNlNCo86NfRnoQsoafPIvLVhsh6GyVJldJjYRPH4RFEoWHR5gSnwwiFXi7Hf///vB+BwICjLsuR/MIKM0uAgwcmtkSFQEIQ2CpezcSWDlAwcg56MjMRjdLwQITNAJsUlpxEJxeq7hEJd8gADUx/n+j00tdwAMPcxpzFmsQEzsqg0t2cmShnesA6AlU1UGB1/QfD0CUtt9RYJFID//tyxJsDmVlJSM5pEcNMM6kJzSX47YlEmTtld/dHcleS/Z7seoqExYtiNoHkaEBx6lL+KvQCZ0tTPVGfScKVN+/zySJAkbfkcnu+MZlp6sx9raJIpmTc12nREJA7zjNS7q77ccSkw7cii/l5w91kG4bfq6jnY5G35Gxmr64ASIEhwmMjVkOEAJVo09jB4eM9vYDEwABszyIkDzJJkHhiIgcRVBuIGGo0GYgCkoiyYokRVkJhvRbOguGIg6ixpR6F6vaF236fUCJ3UjihzTWyNlXSBRhd1roNRGYymlEhcA4pMTcKDoVAj/SB32OP6pPOKzLWS7ECRKXTFK8CCK3Ja9PZlUddGN56mmBSDN79/fs4XpopAxVOH4fz7l4N3gkmizj6LIdClKj0aHGNb7+dxee2e2qqNLq6/Rv/+3DEXoObIWdGLmlxw3QpaMXNsfjnqa+qi7rk5kiQgDQ+wqOeQgKHt9s+xCiuofRpELCYGBowlQH3KqpMZEAwwKTB8vAgXFB6ZEFRa0CoUwIAQCGDMJbacACsGDKK5lpegOLB8CoOGTFCR4i5wCJ4BMQGFJKWRVSLUFrLxMsApNDzFYzDz2MvEihTEvkYOPHEiCQJEDCw4zVXLfR7VmcHgHr4tDlM7YZEoxLpVUm5c0oLgC1I1OUrrKYcj2/lUESKOONp8ZQzq9Dp8/fmHj+W/zSqeXpem0nEz7kLn23O6czW3L1ib+az/+0ovL1u738b8WGicE5ARCNqLRxpAR0U0rUEUkepRsE7Dv4sk6iAFgBLlzCH5MOOAUlR6SHUREu4bDjZhD1z46WAMGwXrTSLWSMc9GpByHq7//tyxBWBD+0dYOyUWkJfLGtdlI9ZPluRiHoJWnD+Cu4Opft/vcp7UrqqhhkYmJZFqLCRFGNoH5x6GZAFfQ9RHjQr/pQWpmQUySXBiO7S5YXIXt4ZTIGUKAxFVk7qxiXCZwbLzUCvPn2d0SIJTcq01hDycQ2Q+CXYoK8N0UGAU8PFgUoTaSIVbzdkSJxHpmkvQmS2nXBK3BvwEXjrQJlehqlWy6nLmGPdPRy5HpwRhGSSvd4Rc+dbWRpAmYaHd3lRIrre+A0Dd34w509KqIk7QT/nL3GED9TdE9KHyEYk/VL+c4FTyy81G2LpSXhL6EdNKRn89Mlwt9vUSm86fes22/5VViM0CP2uHloNTHLRo/GdtA84iga5RGwatHoUKMMYHg7JQIPVkaKUHH3AKekgAoSMuYwu/hgw0C3/+3DEHAETtO9ODT06QkIlatmsobhsochmS1SYrZe2dg2ckTPka5TNRKJCI6ZiAaMjFNOOvXlzFHRMf8eSl1OoIGHDENgJks7LTnURST5sgWMcT1uVCmdmhN1VQyef++bNSgBGgUMDAeXigaAtbYn7+zRRV+yuz2fqo2QCAFbDBEFMdbBQN/zkimIMYDOr6GRBwc0cSMUoVspJAFwoBghcN9dKWUSSbiTpMnio6Hcv0dPqamE1lPZyjtNVwaNcn9wa/q+hSIiQmbdqXXsqsF26uqRJCFZMZsUAXtVRjs5fo+BopwttVI1H3P2n/Q07neLl2IoZPCVpXV++oxTtDT8wB7DKwDebDconrsYqgAAAQCraiSgATJJJpJqAOivkJEbEXNe+AC+M0VBpA8QO1vUQmciYBHtaUVGV//tyxBaDD4y9XSy+T0IWHusJlAuIE/Kt2rXlG55MdpSQIES0KRedMkKqGNhbgRwRMuqqZRRLazFO6RYNF7VIltbOm9bNrPXF0pDhFcHhaATjRVTBAo4tcXHkzXXb9TvIsT7oUWAANsvYcAxh51jw5DdYgU+xAhYbtCQdE6IqEWbo03WLQ2opLILHlslEpLL3hyetKyI5Vp6Zu1l01Jyx9SgpG3t75cyujZD4RC9lPb1Szlu61VkBm1NhOTREfSJgmKvY+GHP2ZbIekr9LFEIluUGjW6CpsdgBg0401Jhi4k/cCeeUXIqCSxPgAIA1KqrJIYKn2lmHSKXkAQMcs+AoQoAQ+GBXWjQsyiDwJRPy1OkcsSARR2mCTD0Ud1Re3TzuE7WoE9rF69+v94X7x9/p9VIeYzkgs7xu4b/+3DEKAMP1PlazQy8AfUe7E2HmfAVpfoGhyqEWL2MAJqNysiyC92MqNd8zc5tFQph2HH0FVJKMjCicLWHSSbs/QwxSmAU3K7i6kACTTgmYcYUMCD1YaSZnEQocjKFEZemszlSwRjzWFo6Yys3CRJ5bngwzkamwalMz3hWgwt/MYwgkb5r15Ne+YG7R+eHQZsengL+276UhvzIT5HPr5Gtnu/77yza+lBZEyK1uebtFxWNmONPDjrXuJJQtrUdbmKSkAQA3TbRhHwHGKJGiQ2ZeY+FCXYFlILTHL8x0wQZa6qpGgLRcmuhxzrsitXIGmcFv5yvDGmvVVN4nM28M+XIjT5QxjKzLAr1Kff3uf9yn07nZbiVxj+PA/c7w9X99VjK5HlfWoWnfPacHuIl1IEi4sXaPLLI3Z12//tyxDwBD6j7XMyYfEHyH6vlgo+IAzSv00IwgMAvyYa6wMMW5gYrvKwsBknmFDxYSSDbSBkuWpvusvCJwinVVi3G52OxXteMSaTUkdeOVQOxB54hN7u2r9uR7leFcHNv8msO2cOb+YPMmZwciI1XDy9MS9ivgZ12v9q+keQ+dCo5ALAUFnCQI6kFSC2ni00D/S3yH0rUSpAAev1b45HeFoQwqT2lgFIzDOlK5gkDtpmMuemPoMROoz93GFpgTrG3sgRu0i9Zf01NalcsqR5t6+M7e1/H0vTlHQGWUmu273PxtYZ3AjyTCOhph9f1ShTGTrbHUu6CPVD7LH0uESIcsYC6FwrDnU3W9SOpF41Pq1L6aAwCuZWmQBKkV4BMbUcRGMGsgaoNWkbR0saIqGcjjbM1srQiEMMNqyn/+3DEUYGPSM9arWENwdwca/GJD0B5KKYn9Nxi9FS1KaXZYP9hZytWfzrUlSnjoJ+VVEyTNNdnTEizpzuP6kRkYy5zOiIX0RjBzKnFvQ4gFgwyxaLEi6Gmo5SKAYvYOoTZ6OSqEAAA1NAcMCGHpw2Yikw5YIrva1EOBcnEoDtE6gnORkrGcgyhcQplZUy1qEqn7G1RYDDiNi58tdvbMXbxc+2wWIe3Cy4pTEttYmIUhkcwjdszuEVaz6NzxQtgySWUXUgUWASjBojpvKSTWF1MY3t7t//vwga9nqXJJ5Q5xCBxZZg4wymg9H+UOwq9uOYDm1qMiGTZWv08fTpGscJxvOdN/65tthngYljz3svQI/UgJfOID/fxXOOjI7rnVNqe9g+rJMoRQwgd0c06RJZgyOTIs1/Me+ih//tyxGqBjkDLXsw8rcHNIKwlh424IOIIpGuKqQs1qx6kesVsU2qAAANXDyniXSVjvl5kobKYa6p1IR+H5S0i8PrYhuCIzBdExWZjLFZW9EvvQFnNQBnLpn9Y1aGHLFmvb5nlUzu4k0FWszzc5ajjA8gLIqwvSHJhR2jlb0iQ6CMFHDC6hcPCJynNgAww5zr2qsNq23w8ZgZJNHfR8WG/8iC5weQ2pKaiTBQifYpSJjO0zoKhtnk4o+MvoNChUeZXtyEVYNzX82GDHatvRAmE7drZ3JpkUg5qxS6mJqNWdLbFvX87Pwfq5MY5bOjubjOVvWnL5EWpn8edcNN/eiJQiMqQAYXEK5y9Ku4yJJqGb3Mn9c5YvisX0UBQCEAAD1sto44RcrEi0I21eUiJKUP3eg1S1X1FOY4BCSH/+3DEigGO8M9gzER6AemZ60WcGbhvC2OEIsTE/UkFX205J/4i5xW0Bo+v8Z8sSx6hyVzF222+ca+oXXz4cJHvIL18/1ZfDCSIZYmNIYgR5RNphiYpWH62/+uqHLXxyd0AAAIAb9lzBnrHq0RAFb94qifKGlstXqqoNjahZ5xBoSLZvsiyT15ERe9Km8RFWgPJZbR6M9P66v8zXgBw/VKVt9ehHs+XC7RtoZ8UWXw/YEp4MCUeq85PjSJ2HVAu1RhsjOBRQbvtQxxlk7mrm3pcgAAAABqTfZmSlDyv2h+UDsCiocpGupZxVWZGNgbY6lUUBaJQnqfT5bCkbCrVWz+hLURHx5pG7F3cVUXkteTERdOcgAuiyya2213ujEUwSOkzExtWboIZXU+dVQ07yHXadDYecRJAABml//tyxKMAjZzXY4w8bcHAGOxxh424TPS8kPXcKWOXWixN11Gai2AIA1ewONoTRLrjkpU8tEJGGS51UoqJYCDogsC1Kgnm8lkXlmMBPJM1b+MGXOTML1Q4UtftJnFKuGFatqkyl1cgLnlu92rY+7o3EOEcoauaLdc1Fkw0yIvBt6rWsEO2cJKf+5lZukdoq0QtADHpNvQlJJD6TGtq+xOUpRXAIBAACk3A4ilLqD2L2O8VbeKcZBoosj00UEzMZ5TyvlSvgMPKwsucxv2j9g3i+Kay7CttvY3Fa1IAEFHt3p3+ks3xs5cjUcrULC4DO3NUBQqHjqxEXUkWcNWbIWKDanpcxqL7GMY8ZKMYZL7HskVLGcxAAAZ5siWpPIoCMiix0QFUCKSbTBDC3WYEWviNOPHT6d0Duq8KSEv/+3DExwEPJPFfLDytwe0iLCWBi5DgFbs6/DZohR1qsMOI+FJqdwppdYanXpKb6epfuu7UHVopvtHuo+mGf3uGpB20TeZcCDDR8INCZdsc/jVZlkppliQC9ZUIGKyePOIFhpWZZYNvvURZa6irWhjWdv///1IVAwAAAlOGpxcfwc0hZaWv1uhOiosMHqmdNhhRFD7AFNnpZAi3RNUpH7ZGNDyqBmi07cWuSx6WYzMtl8FRaS1KRiEUgWtSSCtT2Ia4SnEQlS5ZzwfeznZKtaMD3IgWZ6YMD7syJYWgTVqyJQvdnjlvrDah+VxqVFRdjImGveNE8qAjQ7sFDqHKqyCd6Haf2PeU//d6GtoblsCkY4hgTIkoL2IniWVfqb4QkV4IQ4tZrKVAZhuTtu9LI0hFBrQBgUagBSVZ//tyxN6ADkTLZUewcUIcmqsVkyOApLX6WPMCbaTz78w1DGTbOvJrNebkE/GOPrDpYcNFpLGEc+Ab9LMkGgiLkOgxsLlRQXRT795xH67/yYj3bukUqKzLj9BTg6QFgkEjIhB03BYqpgo90+Ye9BHuYoVQiUo0qvIQGuM//prrraABQAAAE3iQkYEyBqMhXKmpMJOrNf9LRIClbCOCCiyEzqg4VwwlserY5Yr5ZldvIjYbuHsSVsp4T1zrm942bwX5VDHveF8VnziujixEO0h1DVIQYw4qAzuqlV6y5VVH6drVQ9bSrothxYWWhtO9sSoINpSqo+gSV8dNEUGQoAACQk1IlQWrKhiZBehWYnC8aT48dTZAgI1votBIF+G5olwxYd9zQRv3fkimb1VDZLPLHtFkVV2TxZ1Y7b3/+3DE9AGSaPdXDKB8QmYdqoGsGbjqtrL7w3JPgUo9LW1Lf3i48CC3sGbNUbEKHEi5kxWuoEVhvExS+Yyjvsjvgy2MUtDfdCPusO+NO65QqlkqCKKWHl5GZ9+nSuHKNd0h/TMrclK6d0xWPYQgAAAYi4CYZBAAhUBpIgcAK7EjA+JKkt0LVvcp4enlDnhDjmrBl2JA8S2ONxFAZXSpoyOkoo3L5UzSK6gK3NTcjgp37NBWpJHQwfKY1HwzSxuTz8vnYFs3hSqHOWCsQnFVQQtgVDmFJ7lSBPlwrseIKjGU+ji4VIHmZStoQ+claV5qNuYIzTq3fUtaf5LPJucyl0+CImWFJX4fosQ7rHMSUCD20LdRFkqANn/oGuh3h3iTcrKrC67kigkES/Yq4DVW6oKR9r4VHDTXke6a//tyxO+AD2EXYYw8rcJXM+v1h445umnNval4152XAjVepDcSkrix6Syqf7JYzKG+xltDY7XocYpKgh9mb7GcrtHe/C2T18H1GsjLnDFS7vlcc7s1Wqpx1W3gxVrgdW0gPauKRQ0w5MB5U0isa5SR4bLUMUzETrYSG+/6UUKIIQABKpsLAh1BNdgQXQJfljKCOKMrYkRWWNIBg1zwWGJK+HweST6OUpKjwimcrJWBickjfD+E3uMWOnUFGu2wcvp9KdtCMo9xt4Pg/HctwNOcBy1jcvh58PiRyGk641wK34MjsjNvteUiLJKKLhCii29QRDLBqVrRFCrYYI010GUbnNY61n/vBAAEAqXCiAv02BHUBtMvFRTDVc9txrtjUMAUZxldAVOlX61qu/6YywlIIw2Os/oG9etn0xL/+3DE+YGVoZlVLKB8wiKcKsWDD4iYDW4/mb4RaI1JTHVCO5ZQNXoa+5Y7Q7FJIjH6Hkp+L1Faos200J4EzTL01EmqiYZS2uFoJ3K8khwA4aGEiolLn3GBUWNBFgRFXjTDxYQRMMl1WpLiosKywvdOcTMbQslq121fz8ZRgCAAAnZXgsOJ5opFRUso9cMhHy6GCg4iBGSAQHHItA8TV2EzzsvuvVzBkd9n4dlikhsxqnrNQhihjE7KI1J6R17lLTSilzw63KwIwh4SnvS29j8DcQYL3VuKcGtLtjXppth9sFM3hlIQdiVQ78aWZukfASGdqhUNkIeDDhVh4VQpBgsQVXkNSVzZ8BHvkaviiIQHBXmIzQ0emYMGorJR2DtFaaURku1KwaUwJ4kDl0NDRsuPuxuItZSVaHOQ//twxPCAEQEhWyw8b8JvmmpVlIuIQprANC16nkjpxuvC43RTcopXkledLKYxlanq0OtyKzr1e3ZtyW5dTPjpIlkyz+chRj5bTPL2xQTH3ZvAW8OhWiofynDYYkUWnIpEaT11JYPOhF60kqE3beQt262fp/Hf1jGAEAABVBmIJUGk5wsUICUvIdETKwDTgaUiKtoLThThDl3PfRHaJXUqX6nFD3Ho4w7M9D7nRCbZVfj8S5SSqKxVu0Z+YpaO1KJc9UCp2Dbamdirc5EZd1zyFHiw+gyqW0sH/h9bTAr3uea3QyXZXTl1cHRwFKgNBtxsBWXh8BKrO2KHmGPcUcwDAkpZIOkdROplIvH7G9m7FgQjs5acMHjZCKIQMTrrrip0lKudgQDw8nUICnAcNfChb8LKNo1x3mkXAv/7csTwgZIM+1UMoHxCOZ7qYZMPiGKoZydII83SBZVOJC6QltlzChRISU1uLPWa7UuwcQf6qk1PFZm66SGafdQSWQVeU0Rhlm9u4G7xjTmQi//SMZ73v+1/u5uee/coLoARQLFgUGjVAMOllGhpIgNCjHNMkpG5wlZF8Ytm/Txdv/pVQCAAAFQu8raPhF0CgEcBO85xRZUhJioQbk4yLbaRYlMP/F5CiTRpLsqtQyVipNUbtLqaCZ+XIvRCRSqA7EpoYAfdtLkdlncMqKIPtaDIVrV+lvUsEyjUVooqrUGnkBqzd+kcW57U/EqTseI4lei0pSPNS1B2yUhbA3qllsfplB4FIiBSbaIUJHBehYpRAjtHe33LdP+zVpdwJGEUAhSvWWMsD8sGDADfazhnUroLrIXw1EAsm27y//twxPOBkwDlUQzgzcJdIWohl5ooiyTMLsqwcYTDkheppMxArTZ2geS3L2B3sNUkrldiUUb5TFnDHCXb6+sRDMWd9nO08RkO4WgRdjUHMKvkmcTbt+92WQwrWd7MHa8GLlwAVFmsUF3Eli8ckcsAo3myy1Ty6uONSipXHgJa0We7//0qAFkrGRFICj3lR6MdHj8mggs9aIAMbO/xahX7gJPlBsMrpIjbsAos1MRoZ+qZi0NTOV+00Vp85hQ0c9VhuIROrdnrmcWp9RyYCG4rluxrCUyySRSlpvo5CkoOeTD0m99Vu4HRXZ2ZwRlsRJg1cp084UMWaByd4Km1ul8ECOmkibVefuImjIFsIyhpE73brKo9rJvoiAiajYqAP5tLJAzVCetQcAss9YiUD0S0SFJ5Y+IRx4GGY//7csTtgZNVH00NJHxCKxup7YMLiOPCyRrzd4BftICmf5TG1m/cBVHcY/Ym5fbvSij033a1SrT0kdpYIumMKs+GKX5RvUMlcCRPSvQM/MR09VHqvVNWRpib+sO8MzkTDoQq1/67t4QRjyNRou1SzBNUawZxzQEJYoQkLHuM0rcQDp2jpc7+rbu66oAAAAFkCUBAKExLPUBEzLMsMKJUyiYETd+oy4eArQOFFqOMmU7NA2ql0pgZEe9OKPO1JW4y+VQhb1LM096jkNNPvzM2+44ds3pVDBJ5f0dufnW3GkG5uFMQBVlHoz1p4LNa2ZktKHxrZ8dodCMbErdFxtolgVT0tIhhAMkE4o3Y2fUsQtTUPRPHVKOqJXCv//t9aAQIo04cXLSSVNoxz3Aecx50vS/xIc50tKgarYYQ//twxO0B0mEBSiyYfEJZH+khkw+I9HnJ5uCF+EZSYyfpVkvxa1AlWWSuDbCtdPQ3K2LxX4g8VyGrX2bXe0FgRqJcc7jUx3BZE5k4TQ08IspOk2cYcPHvDPTBu946Txw1W8pwkD7ypiLtPxRLpEkQXZCWkkI7elON29VCGY0EIAEATmf0UByuCUAe4yU2L5oKGSIDnJyGGgxEENsKFKMMyy0eXWWLqAoEtZryNbjrqMDFleOKkvFJ16XfkCCFDpDD0xR4nogl+4fR3lr/SzCPxWRR2VL/EI8RJNrOXzdWddEnwYsvzB88Fp4uYaso83LxRZ1Rrsw6RPU6jJlNg1TUug3gUxX/1zZ1EirZ+20bmvkPCWNwpizZAJXniamRLHNB9svoizdMC+eWuqYduYlxBtykrX7/3Vwv/v/7csTqAZJM50cM4M3CFpwooZMjgLnf+6QDbisOMJHMSux5QOzArrm2Ov2ZFU1uwGOHxF21GghWWSAaJisZXQ+svLAbyXE/aKHo3DT5Vle2Jq99eancWk57sZZU1mLdkBYKR9pq3JvW7ouyoqpbMiIYhSzsr+RtTcqeasInQN2Qh3bhko29ntuibSt5ta6VVFbUyg6dDxdaPUbRFGCqrr///orMIAABGZu7niFgauSN2D337gKyik2cUG2eyVA2babyOfZhe96RN9Ferxeau2HK5XrdlDb1sMLP1bdyCb+uZWf/es19C25PvK7nq6CTG5M/Cg2lIcOknpnwwwjIssqR9tk8jpaRhjMKxhk0RYx4BU7rv3Uw6HpvYq/hMwsAIAViS5Fc7oZt1MTQEoJZ6ZmEwhWFAQPJ4cJT//twxPCBF+EjOw2w3EoqKCfVlIuIaiEulQKpalpcR2a4wFhuJPgPC5lRt9Ju0yXGwnJD9FVpZfSQDMPjAktmL2eGEooXRZmYMtJdYVZRL8AM3NCzlSnYkp6+F4122LSktG8WE8ujiThJ6WQXVAkhpUPq5oum5Gq721dMzpate2j/V36O6/basmy/8aW/2V/2poQAANS7lvkDYEOetsgVjhhrQ7yni7Qy0kFXGCSZmUqGgZyHX3QlvLLFsPPTqOFAd58U8Ld1oVmWNXw5LZbfvUNiwv2znnVqVK25mCzWT13HOl30D1Ne5ktpRF2ltCSINMM41nCTq5WWyg+uonHKs1tbW7RGqj5rxiXr2tU59Trf/8+UWSgk+ifAdAXzqcVFwEbI/9n1tSQDUttpCg86oS0UKpIDd0OQEf/7csTdgQ9hAUEsGHwCXzPmoaSXiAaYFTExK4NJlsqaMFA8ZujQCjqINSGUJ7Ew7UQZzlMvJZp09aeml1bLPvzTQ7+XMq32eULhGLPSj/5KtcGTD9jGq9E3gq3QGAJY18wjdW4Kj0DOxRtUdpVsCHM/emkUCwViz3XkXkuNDgssagssboEPRSAABDTMRVAMGMzAQAGAJmDKgkRnMtiFgm3BJsGBDHk0DMgleCyjQyxWOMGIiTWHJSGGgh2HWElbbYhIqjfFRT0yuQmAvh6XUkqnZVTJeV61qWzVLZmYJTpFGEaFYexsvDSS9YGipK+FTLLKq0nK1QnIjiQcw5htaLXNC08udD2yWRD4SI9wb7sttDRB6zCNLGqxQFeU1HezymcrJtb1pEQSDLWEoKuY2hWwORa7ux9Wp9SF//twxOaBks1DMsytHAINIOXZpIuAqDA1pilBpo9oZb7IjSvFNlMjBqyJjPjooeIzJYDBB/JaJohOM2IibVr7MR4LASwamVaC0sNVWAzuhkAnlu/q3i6MVh0v0xTLCeqXb1qw8Jhh48PpL+dWvZB0IS9fI+khf2zK8nwtX+S+xgXlJE/1ipCHFp5Vgo/ikxtOqc7NVlKWl/Ho/+bl/3m0lej2q1DdPddB6gYAAA+T1CosxJ5uKNpsIaTLNDPRxIbBYyEEjMNKrGjINDWCM+SZdXV6x6ulqLCYklKGJZ2gYvSVmZQdWR2SCt448q1rV1G15abu+f/eJHBc0JSoz2/3PRiAbG73biUNWie7+R5MoVq5mHD0eyU1AfhsMJ6p3yifr/ZQUv9NGgX/ZwkzuaCHVqsfd8MVzSJUW//7csTrgRZ5ZR6trL5STTNjiaSLkP65TDQWeeoqEohGtiZ6gIVAnk4tas/zYUVXlbCBAqRiSmTJrrghS8cxLl4kntCUt4OgqjmctqOl1qnrNTEkAEwBTFNjJNFFRef6kkktbJcxNa3Cp1biU9EYaWeqokr6EXz2Wle2lbl1P5GvDX/JVKf293llTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUAKDhKQDM8XqC0DUJgeFY4E80Nh1EIOSCVDM8bduXcorXV1acHxlGrSqeb/klSqyaSaxURDIyQE7l5udvm5RpwGWZcXG93//twxNqAkjGLEM0sXEHIFmDBhkZQa82akprjc2TjS2dnZ2LLhNVTRpxR8XF5ufzTs7FlxebNGlFXF5s07/1NSUWXG5s0aKOPgHDQsKhkyLC+WCQqK1ihI1FW/1CqahdMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7csS1A9IBbtCmJNFAAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV";
  var EF_BUILTIN = { id: "builtin", imageUrl: EF_CAR_IMG, soundUrl: EF_CAR_SND, durationSec: 5 };
  var EF_FALLBACK_MS = 5000, EF_DEDUPE_MS = 12000, EF_QUEUE_MAX = 4, EF_IMG_WAIT_MS = 7000;
  var efQueue = [], efActive = 0, efLast = {}, efTok = 0, efAudio = null, efAudioUnlocked = false, efTimer = null;
  function efOkUrl(u) { u = String(u || ""); return /^(https:\/\/|\.\/|data:image\/)/.test(u); }
  function efNorm(e) {
    var s = Number(e && e.durationSec); if (!(s >= 3)) s = 5; if (s > 10) s = 10;
    var mode = String(e.mode || ""); if (["full", "fit", "side", "classic"].indexOf(mode) < 0) mode = "classic";
    var op = Number(e.opacity); if (!(op >= 20 && op <= 100)) op = 100;
    var dim = Number(e.bgDim); if (!(dim >= 0 && dim <= 100)) dim = 0;
    var size = Number(e.size); if (!(size >= 25 && size <= 90)) size = 55;
    var side = String(e.side || "") === "left" ? "left" : "right";
    return { id: String(e.id || ""), imageUrl: String(e.imageUrl || ""), soundUrl: efOkUrl(e.soundUrl) ? String(e.soundUrl) : "", durationSec: s,
      mode: mode, opacity: op, bgDim: dim, size: size, side: side };
  }
  /* إعدادات العرض (الشكل/الشفافية/الحجم) بتتقرا دايماً من الكتالوج الحي عشان تعديلات لوحة التحكم تسري على الكل فوراً */
  function efDisp(live) { live = live || {}; return { mode: live.mode, opacity: live.opacity, bgDim: live.bgDim, size: live.size, side: live.side }; }
  /* يحدد الدخولية الخاصة بمستخدم: (0) اللي فعّلها من الحقيبة (1) المهداة له قديماً من الأدمن (2) الافتراضية من لوحة التحكم (3) العربية الأساسية */
  function efResolve(uid) {
    var st = (S && S.appSettings) || {}, cat = (st.entrances && typeof st.entrances === "object") ? st.entrances : {};
    var grants = (st.entranceGrants && typeof st.entranceGrants === "object") ? st.entranceGrants : {};
    /* (0) الدخولية اللي المستخدم فعّلها بنفسه من الحقيبة (مشتراة أو مهداة) */
    var ae = (resolveLiveUser(uid) || {}).activeEntrance;
    if (ae && ae.id && efOkUrl(ae.imageUrl) && (!Number(ae.expiresAt) || Number(ae.expiresAt) > Date.now())) return efNorm(Object.assign({}, ae, cat[ae.id] ? efDisp(cat[ae.id]) : {}));
    var g = grants[uid];
    if (g && g.entranceId && (!Number(g.expiresAt) || Number(g.expiresAt) > Date.now())) {
      if (g.entranceId === "builtin") return EF_BUILTIN;
      var ge = cat[g.entranceId];
      if (ge && ge.active !== false && efOkUrl(ge.imageUrl)) return efNorm(Object.assign({ id: g.entranceId }, ge));
    }
    var d = st.defaultEntrance;
    if (d === "none") return null;
    if (d && d !== "builtin") {
      var de = cat[d];
      if (de && de.active !== false && efOkUrl(de.imageUrl)) return efNorm(Object.assign({ id: d }, de));
    }
    return EF_BUILTIN;
  }
  function ensureEntryFxStyle() {
    if ($("rv-ef-style")) return;
    var st = document.createElement("style"); st.id = "rv-ef-style";
    st.textContent =
      "#rv-ef-layer{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;pointer-events:none;overflow:hidden}" +
      ".rv-ef{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;direction:rtl}" +
      ".rv-ef-bg{position:absolute;left:0;top:0;right:0;bottom:0;background:radial-gradient(ellipse at 50% 46%,rgba(46,28,8,.55) 0%,rgba(12,7,2,.80) 55%,rgba(0,0,0,.90) 100%);opacity:0;animation:rvEfBg var(--ms) linear both}" +
      ".rv-ef-stage{position:relative;width:100%;display:flex;flex-direction:column;align-items:center;gap:14px;padding:0 10px;box-sizing:border-box}" +
      ".rv-ef-fly{position:relative;width:min(96vw,640px);will-change:transform,opacity,filter;animation:rvEfCar var(--ms) both}" +
      ".rv-ef-glow{position:absolute;left:10%;right:10%;bottom:4%;height:16%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(255,190,70,.75) 0%,rgba(255,160,30,.25) 48%,rgba(255,160,30,0) 75%);filter:blur(10px);animation:rvEfGlow 1.4s ease-in-out infinite}" +
      ".rv-ef-car{position:relative;display:block;width:100%;height:auto;max-height:48vh;object-fit:contain;filter:drop-shadow(0 18px 22px rgba(0,0,0,.6)) drop-shadow(0 0 22px rgba(255,180,60,.35))}" +
      ".rv-ef-emoji{position:relative;text-align:center;font-size:min(34vw,170px);line-height:1.1}" +
      ".rv-ef-user{position:relative;display:flex;align-items:center;gap:12px;max-width:92vw;padding:8px 14px 8px 24px;border-radius:999px;border:1px solid rgba(255,208,96,.85);" +
      "background:linear-gradient(135deg,rgba(18,12,3,.94),rgba(66,44,10,.94));box-shadow:0 10px 26px rgba(0,0,0,.6),0 0 22px rgba(255,190,60,.40),inset 0 1px 0 rgba(255,255,255,.12);animation:rvEfUser var(--ms) both}" +
      ".rv-ef-av{flex:none;width:46px;height:46px;border-radius:50%;border:2px solid #f6c443;background:#2a1c06 center/cover no-repeat;display:flex;align-items:center;justify-content:center;color:#ffe9a8;font-weight:900;font-size:17px;overflow:hidden}" +
      ".rv-ef-copy{display:flex;flex-direction:column;gap:2px;min-width:0;text-align:right}" +
      ".rv-ef-copy b{max-width:60vw;font-size:clamp(16px,4.4vw,22px);font-weight:900;line-height:1.2;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.9)}" +
      ".rv-ef-copy span{font-size:13px;font-weight:800;color:#ffd96b;white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,.9)}" +
      "@keyframes rvEfBg{0%{opacity:0}9%{opacity:1}88%{opacity:1}100%{opacity:0}}" +
      "@keyframes rvEfCar{0%{opacity:0;transform:translateX(125%) scale(.86);filter:blur(12px);animation-timing-function:cubic-bezier(.16,.84,.3,1)}" +
      "12%{opacity:1;transform:translateX(0) scale(1.04);filter:blur(0);animation-timing-function:ease-out}" +
      "17%{opacity:1;transform:translateX(0) scale(1);filter:blur(0);animation-timing-function:linear}" +
      "50%{opacity:1;transform:translateX(-.8%) translateY(-4px) scale(1.005);filter:blur(0);animation-timing-function:linear}" +
      "80%{opacity:1;transform:translateX(0) translateY(0) scale(1);filter:blur(0);animation-timing-function:cubic-bezier(.5,0,.9,.4)}" +
      "100%{opacity:0;transform:translateX(-125%) scale(.92);filter:blur(10px)}}" +
      "@keyframes rvEfUser{0%,11%{opacity:0;transform:translateY(16px) scale(.92)}20%{opacity:1;transform:translateY(0) scale(1)}82%{opacity:1;transform:translateY(0) scale(1)}95%,100%{opacity:0;transform:translateY(8px) scale(.96)}}" +
      "@keyframes rvEfGlow{0%,100%{opacity:.5}50%{opacity:1}}" +
      "@keyframes rvEfFade{0%{opacity:0}10%{opacity:1}88%{opacity:1}100%{opacity:0}}" +
      ".rv-ef-car{opacity:var(--op,1)}.rv-ef-emoji{opacity:var(--op,1)}" +
      /* ملء الشاشة (full = قص يملى الشاشة، fit = الصورة كاملة بدون قص) */
      ".rv-ef.m-full .rv-ef-stage,.rv-ef.m-fit .rv-ef-stage{position:absolute;left:0;top:0;right:0;bottom:0;width:auto;padding:0 10px calc(env(safe-area-inset-bottom,0px) + 12%);justify-content:flex-end;gap:0}" +
      ".rv-ef.m-full .rv-ef-fly,.rv-ef.m-fit .rv-ef-fly{position:absolute;left:0;top:0;right:0;bottom:0;width:auto;animation:rvEfFull var(--ms) both}" +
      ".rv-ef.m-full .rv-ef-glow,.rv-ef.m-fit .rv-ef-glow,.rv-ef.m-side .rv-ef-glow{display:none}" +
      ".rv-ef.m-full .rv-ef-car,.rv-ef.m-fit .rv-ef-car{position:absolute;left:0;top:0;width:100%;height:100%;max-height:none;filter:none}" +
      ".rv-ef.m-full .rv-ef-car{object-fit:cover}.rv-ef.m-fit .rv-ef-car{object-fit:contain}" +
      ".rv-ef.m-full .rv-ef-emoji,.rv-ef.m-fit .rv-ef-emoji{position:absolute;left:0;right:0;top:36%}" +
      ".rv-ef.m-full .rv-ef-user,.rv-ef.m-fit .rv-ef-user{position:relative;z-index:2}" +
      /* صغيرة من الجانب */
      ".rv-ef.m-side .rv-ef-stage{position:absolute;top:30%;width:auto;padding:0;gap:8px;align-items:center}" +
      ".rv-ef.m-side.s-right .rv-ef-stage{right:2vw;animation:rvEfSideR var(--ms) both}" +
      ".rv-ef.m-side.s-left .rv-ef-stage{left:2vw;animation:rvEfSideL var(--ms) both}" +
      ".rv-ef.m-side .rv-ef-fly{width:var(--sz,55vw);animation:none}" +
      ".rv-ef.m-side .rv-ef-car{max-height:36vh;filter:drop-shadow(0 8px 14px rgba(0,0,0,.35))}" +
      ".rv-ef.m-side .rv-ef-emoji{font-size:min(22vw,110px)}" +
      ".rv-ef.m-side .rv-ef-user{animation:none;transform:none;padding:5px 12px 5px 18px;gap:8px;max-width:var(--sz,55vw)}" +
      ".rv-ef.m-side .rv-ef-av{width:34px;height:34px;font-size:13px}" +
      ".rv-ef.m-side .rv-ef-copy b{max-width:36vw;font-size:clamp(13px,3.6vw,17px)}.rv-ef.m-side .rv-ef-copy span{font-size:11px}" +
      "@keyframes rvEfFull{0%{opacity:0;transform:scale(1.06)}10%{opacity:1;transform:scale(1)}86%{opacity:1;transform:scale(1.02)}100%{opacity:0;transform:scale(1.04)}}" +
      "@keyframes rvEfSideR{0%{opacity:0;transform:translateX(125%)}14%{opacity:1;transform:translateX(0)}84%{opacity:1;transform:translateX(0)}100%{opacity:0;transform:translateX(125%)}}" +
      "@keyframes rvEfSideL{0%{opacity:0;transform:translateX(-125%)}14%{opacity:1;transform:translateX(0)}84%{opacity:1;transform:translateX(0)}100%{opacity:0;transform:translateX(-125%)}}" +
      "@media (prefers-reduced-motion:reduce){.rv-ef-fly,.rv-ef-user{animation-name:rvEfFade}.rv-ef-glow{animation:none}.rv-ef.m-full .rv-ef-fly,.rv-ef.m-fit .rv-ef-fly{animation-name:rvEfFade}.rv-ef.m-side .rv-ef-stage{animation-name:rvEfFade!important}}";
    document.head.appendChild(st);
  }
  function efBuild(uid, imgUrl, ms, fx) {
    var u = resolveLiveUser(uid) || {}, nm = u.name || "مستخدم جديد", photo = u.photo || "";
    var hasPhoto = /^(https?:|data:image\/)/.test(String(photo));
    fx = fx || {}; var mode = fx.mode || "classic";
    var el = document.createElement("div"); el.className = "rv-ef m-" + mode + (mode === "side" ? " s-" + (fx.side === "left" ? "left" : "right") : ""); el.style.setProperty("--ms", ms + "ms");
    el.style.setProperty("--op", String((fx.opacity || 100) / 100)); el.style.setProperty("--sz", (fx.size || 55) + "vw");
    el.innerHTML =
      '<div class="rv-ef-bg"></div>' +
      '<div class="rv-ef-stage">' +
        '<div class="rv-ef-fly"><div class="rv-ef-glow"></div>' +
          (imgUrl ? '<img class="rv-ef-car" alt="" draggable="false" src="' + esc(imgUrl) + '" />' : '<div class="rv-ef-emoji">🏎️</div>') +
        '</div>' +
        '<div class="rv-ef-user"><div class="rv-ef-av"' + (hasPhoto ? ' style="background-image:url(\'' + esc(photo) + '\')"' : "") + '>' + (hasPhoto ? "" : esc(initials(nm))) + '</div>' +
        '<div class="rv-ef-copy"><b>' + esc(nm) + '</b><span>دخل الغرفة الآن ✨</span></div></div>' +
      '</div>';
    /* تعتيم الخلفية: بيتحكم فيه الأدمن (0 = شفافة تماماً). الوضع الكلاسيكي بيحتفظ بتدرّجه الأصلي */
    if (mode !== "classic") { var bgEl = el.querySelector(".rv-ef-bg"); if (bgEl) bgEl.style.background = "rgba(0,0,0," + ((fx.bgDim || 0) / 100) + ")"; }
    return el;
  }
  /* تحميل الصورة قبل العرض عشان ما تظهرش صورة مكسورة وعشان الـ 5 ثواني كاملة تتحسب من أول ظهور */
  function efLoadImg(url, cb) {
    var done = false, im = new Image(), tm;
    function fin(ok) { if (done) return; done = true; clearTimeout(tm); cb(!!ok); }
    im.onload = function () { fin(true); }; im.onerror = function () { fin(false); };
    tm = setTimeout(function () { fin(false); }, EF_IMG_WAIT_MS);
    try { im.src = url; } catch (e) { fin(false); }
  }
  /* الصوت: عنصر Audio واحد يتفك حظره عند أول لمسة (قيود المتصفح/الـ WebView) ويتعاد استخدامه */
  var EF_SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  function efEnsureAudio() { if (!efAudio) { try { efAudio = new Audio(); efAudio.preload = "auto"; } catch (e) { efAudio = null; } } return efAudio; }
  (function () {
    function unlock() {
      if (efAudioUnlocked) return;
      var a = efEnsureAudio(); if (!a) return;
      try {
        a.muted = true; a.src = EF_SILENT;
        var p = a.play();
        var ok = function () { efAudioUnlocked = true; try { a.pause(); } catch (e) { /* */ } a.muted = false; };
        if (p && p.then) p.then(ok, function () { a.muted = false; }); else ok();
      } catch (e) { /* */ }
    }
    ["touchstart", "pointerdown", "click", "keydown"].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });
  })();
  function efPlaySound(url) {
    if (!url || (UI && UI.roomSpeakerMuted)) return;
    var a = efEnsureAudio(); if (!a) return;
    try {
      a.pause(); a.muted = false; a.volume = 0.85; a.src = url;
      var p = a.play(); if (p && p.catch) p.catch(function () { /* الصوت ما يعطلش العرض */ });
    } catch (e) { /* */ }
  }
  function efStopSound() { try { if (efAudio) efAudio.pause(); } catch (e) { /* */ } }
  function efReset() {
    efTok++; efQueue.length = 0; efActive = 0; clearTimeout(efTimer); efStopSound();
    var layer = $("rv-ef-layer"); if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
  }
  function efNext() {
    if (!UI.roomId) { efReset(); return; } /* ما نعرضش لو الغرفة مش مفتوحة */
    if (efActive === 0 && efQueue.length) efShow(efQueue.shift()); /* واحدة في المرة */
  }
  function efPreview(fx) {
    if (!fx) return;
    if (efActive) { toast("استنى لحد ما الدخولية الحالية تخلص"); return; }
    efShow(S.me.id, fx);
  }
  function efShow(uid, fxOverride) {
    var fx = fxOverride || efResolve(uid);
    if (!fx) { efNext(); return; } /* الأدمن مقفل الدخوليات */
    efActive = 1; var tok = ++efTok;
    ensureEntryFxStyle();
    efLoadImg(fx.imageUrl, function (ok) {
      if (tok !== efTok) return; /* اتقفلت الغرفة أثناء التحميل */
      var useUrl = ok ? fx.imageUrl : "";
      function go(finalUrl) {
        if (tok !== efTok) return;
        var ms = Math.round(fx.durationSec * 1000) || EF_FALLBACK_MS;
        var layer = $("rv-ef-layer");
        if (!layer) { layer = document.createElement("div"); layer.id = "rv-ef-layer"; document.body.appendChild(layer); }
        var el = efBuild(uid, finalUrl, ms, fx); layer.appendChild(el);
        efPlaySound(fx.soundUrl);
        var done = false;
        function end() {
          if (done) return; done = true; clearTimeout(efTimer);
          if (el.parentNode) el.parentNode.removeChild(el);
          if (layer && !layer.childNodes.length && layer.parentNode) layer.parentNode.removeChild(layer);
          efStopSound(); efActive = 0; efNext();
        }
        efTimer = setTimeout(end, ms);
      }
      if (useUrl) { go(useUrl); return; }
      /* فشلت صورة الدخولية المخصصة → نجرب العربية الأساسية، ولو فشلت كمان نعرض 🏎️ */
      if (fx.imageUrl !== EF_BUILTIN.imageUrl) efLoadImg(EF_BUILTIN.imageUrl, function (ok2) { go(ok2 ? EF_BUILTIN.imageUrl : ""); });
      else go("");
    });
  }
  function queueEntryFx(uid) {
    if (!uid || !UI.roomId) return;
    var t = Date.now();
    if (efLast[uid] && t - efLast[uid] < EF_DEDUPE_MS) return; /* نفس الشخص يدخل ويطلع بسرعة = دخولية واحدة */
    efLast[uid] = t;
    if (efQueue.length >= EF_QUEUE_MAX) efQueue.shift(); /* منع التكدس لو دخل ناس كتير مرة واحدة */
    efQueue.push(uid); efNext();
  }
  function attachEntryFx(id) {
    offDb("entryFx"); efReset(); efLast = {};
    if (!cloud.on || !cloud.db) return;
    var me = S.me && S.me.id, q = roomRef(id).child("listeners"), ready = false;
    onDb("entryFx", q, "child_added", function (snap) {
      if (!ready || snap.key === me) return; /* اللي موجودين قبلي ما يظهروش، وأنا بيظهرلي محلياً */
      queueEntryFx(snap.key);
    });
    q.once("value").then(function () { ready = true; }).catch(function () { ready = true; });
  }

  /* هدايا الحظ بتعدي على Cloud Function مش السيرفر ده، فالكلاينت بيكتب الشريط بنفسه */
  function pushGiftBanner(g, to, roomId) {
    try {
      if (!cloud.on || !cloud.db) return;
      var fu = resolveLiveUser(S.me.id), tu = resolveLiveUser(to), ref = cloud.db.ref("giftBanners").push();
      var bev = {
        from: S.me.id, to: to, roomId: roomId || "", fromName: fu.name || "", fromSid: fu.specialId || "", fromPhoto: fu.photo || "",
        toName: tu.name || "", toSid: tu.specialId || "", giftId: g.id, n: g.n || "", e: g.e || "🎁", img: g.image || "", p: Number(g.p) || 0, t: serverTs()
      };
      queueGiftBanner(Object.assign({}, bev, { t: Date.now() })); /* المرسل يشوف شريطه فوراً حتى لو الكتابة على Firebase اترفضت */
      ref.set(bev).then(function () { setTimeout(function () { ref.remove().catch(function (er) { try { console.error("[giftBanner] write refused — check Firebase rules", er); } catch (x) { /* */ } }); }, 60000); }).catch(function () { /* */ });
    } catch (e) { /* */ }
  }

  /* ===================================================================
   * REAL VOICE v27 — نظام الحظ من السيرفر + زر إعادة الإرسال + التحكم بالتصميم
   * كل منطق الحظ والرصيد يتم في Cloud Functions (luckySend). المتصفح يعرض النتيجة فقط.
   * =================================================================== */
  var LUCKY = { enabled: false, gifts: {}, general: null };
  function isLuckyGift(g) {
    if (!g || !LUCKY.enabled) return false;
    var c = LUCKY.gifts && LUCKY.gifts[g.id];
    if (c && c.enabled === false) return false;
    return !!((c && c.enabled === true) || (g.luck && g.luck.enabled));
  }
  function newTxId() {
    var a = new Uint32Array(4); (global.crypto || window.crypto).getRandomValues(a);
    return "tx" + Date.now().toString(36) + Array.prototype.map.call(a, function (x) { return x.toString(36); }).join("");
  }
  async function callFunctionsApi(name, payload) {
    var token = await getIdTokenOrNull();
    if (!token) return { ok: false, code: "AUTH", error: "ابدأ التطبيق أولاً بحساب مسجل" };
    try {
      var resp = await fetch(FUNCTIONS_BASE + "/" + name, {
        method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify(payload || {})
      });
      var data = await resp.json().catch(function () { return null; });
      if (!data) return { ok: false, network: true, error: "تعذر قراءة رد الخادم" };
      return data;
    } catch (e) { return { ok: false, network: true, code: "NETWORK", error: "لا يوجد اتصال بالإنترنت" }; }
  }
  function luckyErrorText(res) {
    var c = String((res && res.code) || "");
    if (c === "INSUFFICIENT") return "رصيدك غير كافٍ لإرسال هذه الهدية — اشحن رصيدك أولاً 🪙";
    if (c === "FEATURE_DISABLED") return "نظام هدايا الحظ متوقف مؤقتاً";
    if (c === "PENDING") return "العملية قيد المعالجة، انتظر لحظات";
    if (c === "RECIPIENT") return "المستلم غير متواجد داخل الغرفة";
    if (res && res.network) return "انقطع الاتصال بالإنترنت — لم يتم خصم أي رصيد، حاول مرة أخرى";
    return mapLuckyErrorArabic((res && res.error) || "") || "تعذر إرسال الهدية";
  }

  /* ---------- إرسال الهدية (عادية أو محظوظة) ---------- */
  var giftBusy = false, lastGiftJob = null;
  async function sendOneNormal(r, g, to) {
    return await callEconomyApi("sendGift", { roomId: r.id, toUid: to, giftId: g.id });
  }
  async function sendOneLucky(r, g, to, qty) {
    var txId = newTxId(), body = { txId: txId, roomId: r.id, toUid: to, giftId: g.id, qty: qty };
    var res = await callEconomyApi("luckySend", body);
    if (res && res.network) { await new Promise(function (ok) { setTimeout(ok, 1200); }); res = await callEconomyApi("luckySend", body); } /* نفس txId = آمن من التكرار */
    return res;
  }
  function luckyMessage(res) {
    if (res.refunded > 0) return "⚠️ وصلت للحد الأقصى للأرباح — تم رد سعر الهدية كاملاً (" + fmtCoins(res.refunded) + " 🪙)";
    if (res.payout > 0) return "🍀 ربحت " + fmtCoins(res.payout) + " 🪙" + (res.mult ? " (" + res.mult + "×)" : "") + (res.capped ? " — تم تقييد الربح بسبب الحد الأقصى (كان " + fmtCoins(res.wanted) + ")" : "");
    return "🍀 لم تربح هذه المرة";
  }
  /* returns true إذا نجح الإرسال لمستلم واحد على الأقل */
  async function sendGiftAction(job) {
    if (giftBusy) return false;
    var r = getRoom(job.roomId); if (!r) { toast("الغرفة غير متاحة"); return false; }
    var g = getActiveGifts().filter(function (x) { return x.id === job.giftId; })[0];
    if (!g) { toast("الهدية غير متاحة حالياً"); return false; }
    var price = Math.max(0, Number(g.p) || 0), qty = Math.max(1, job.qty || 1), me = S.me.id, lucky = isLuckyGift(g);
    if (price * job.targets.length * qty > getTotalSpendableCoins()) { toast("رصيدك غير كافٍ لإرسال هذه الهدية — اشحن رصيدك أولاً 🪙"); return false; }
    giftBusy = true;
    var sentTo = [], failMsg = "", giftDiamonds = 0;
    try {
      for (var j = 0; j < job.targets.length; j++) {
        var to = job.targets[j], res, okCount = 0;
        /* إرسال الهدية للنفس مسموح دائماً. هدايا الحظ عند إرسالها للنفس
           تُنفّذ كهدية عادية عبر خادم المحفظة حتى لا تُرفض بواسطة luckySend
           الذي يمنع حالياً استهداف نفس الحساب. يحصل الحساب على الماسات كالمعتاد. */
        var useLucky = lucky && String(to) !== String(me);
        if (useLucky) {
          res = await sendOneLucky(r, g, to, qty);
          if (!(res && res.ok)) { failMsg = luckyErrorText(res); break; }
          if (res.balance != null) S.me.coins = Math.max(0, Number(res.balance));
          okCount = qty;
          var lm = luckyMessage(res);
          pushRoomMsg(r, { uid: me, from: me, text: lm, type: "gift" }); toast(lm);
        } else {
          for (var q = 0; q < qty; q++) {
            res = await sendOneNormal(r, g, to);
            if (!(res && res.ok !== false)) { failMsg = (res && res.error) || "تعذر إرسال الهدية"; break; }
            if (res.balance != null) S.me.coins = Math.max(0, Number(res.balance));
            if (res.senderBonusBalance != null) S.me.senderBonusBalance = Math.max(0, Number(res.senderBonusBalance));
            if (res.diamonds > 0) giftDiamonds += Number(res.diamonds);
            okCount++;
          }
        }
        if (okCount > 0) {
          sentTo.push(to);
          broadcastGiftFx(r, g, to);
          /* هدايا الحظ: السيرفر ينشر الشريط العام متضمناً نتيجة الربح؛ لا ننشر نسخة عميل مكررة */
          if (!useLucky) pushGiftBanner(g, to, r.id);
          roomRef(r.id).child("seatHearts/" + to).transaction(function (c) { return (Number(c) || 0) + price * okCount; });
          roomRef(r.id).child("giftTotal").transaction(function (c) { return (Number(c) || 0) + price * okCount; });
          roomRef(r.id).child("giftSenders/" + me).transaction(function (c) { return (Number(c) || 0) + price * okCount; });
        }
        if (failMsg) break;
      }
    } finally { giftBusy = false; }
    if (failMsg) toast(failMsg);
    if (!sentTo.length) return false;
    lastGiftJob = { roomId: r.id, giftId: g.id, targets: sentTo.slice(), qty: qty };
    var repeatBtn = $("rv-repeat-lucky");
    if (repeatBtn) repeatBtn.classList.remove("hidden");
    if (giftDiamonds > 0 && sentTo.indexOf(me) >= 0 && sentTo.length === 1) toast("💎 رجع لمحفظتك " + fmtCoins(giftDiamonds) + " ماسة");
    try { closeSheet(); renderTop(); } catch (e) { /* */ }
    pushRoomMsg(r, { uid: me, from: me, text: "أرسل " + (g.e || "🎁") + " " + (g.n || "") + (qty > 1 ? " ×" + qty : "") + " إلى " + sentTo.map(function (t) { return t === me ? "نفسه" : resolveLiveUser(t).name; }).join("، "), type: "gift" });
    return true;
  }

  /* زر "إرسال نفس الهدية" اتشال — الدالة دي بس بتنضف أي نسخة قديمة من الزر لو لسه موجودة في الصفحة */
  function hideRepeatButton() { var el = $("rv-repeat"); if (el && el.parentNode) el.parentNode.removeChild(el); }

  /* ---------- إعدادات الحظ والتصميم من Firebase ---------- */
  var THEME_CACHE = null, themeObserver = null, themeBusy = false, themeTimer = null;
  try { THEME_CACHE = JSON.parse(global.localStorage.getItem("rv_theme_cache_v1") || "null"); } catch (e) { THEME_CACHE = null; }
  function themeIsUrl(v) { return /^(https:\/\/|data:image\/)/.test(String(v || "")); }
  function setIconContent(el, v) {
    if (!el) return;
    if (themeIsUrl(v)) {
      var im = el.firstElementChild;
      if (im && im.tagName === "IMG" && im.getAttribute("src") === v) return;
      el.textContent = ""; var i2 = document.createElement("img"); i2.src = v; i2.alt = ""; i2.style.cssText = "width:1.3em;height:1.3em;object-fit:contain;vertical-align:middle"; el.appendChild(i2);
    } else if (el.textContent !== v) el.textContent = v;
  }
  function applyThemeDom(t) {
    if (!t || themeBusy) return; themeBusy = true;
    try {
      var navMap = t.nav || {};
      Object.keys(navMap).forEach(function (k) {
        var b = document.querySelector(".navbtn[data-page='" + k + "']"); if (!b) return; if (b.querySelector(".nav-ic")) return;
        var sp = b.querySelectorAll(":scope > span:not(.badge-dot)");
        if (navMap[k].icon && sp[0]) setIconContent(sp[0], navMap[k].icon);
        if (navMap[k].label && sp[1] && sp[1].textContent !== navMap[k].label) sp[1].textContent = navMap[k].label;
      });
      (t.icons || []).forEach(function (rule) {
        if (!rule.selector || !rule.value) return;
        var els; try { els = document.querySelectorAll(rule.selector); } catch (e) { return; }
        for (var i = 0; i < els.length; i++) setIconContent(els[i], rule.value);
      });
      if (t.appName) {
        var bl = document.querySelectorAll(".app-brand-label");
        for (var i = 0; i < bl.length; i++) if (bl[i].textContent !== t.appName) bl[i].textContent = t.appName;
      }
      if (t.splashLogo) { var si = document.querySelector(".splash-img"); if (si && si.getAttribute("src") !== t.splashLogo) si.src = t.splashLogo; }
    } finally { themeBusy = false; }
  }
  function applyTheme(t) {
    THEME_CACHE = t || null;
    var st = $("rv-theme-style");
    if (!st) { st = document.createElement("style"); st.id = "rv-theme-style"; document.head.appendChild(st); }
    if (!t) { st.textContent = ""; return; }
    var map = { bg: "--bg", bg2: "--bg-2", card: "--card", card2: "--card-2", ink: "--ink", muted: "--muted", brand: "--brand", brand2: "--brand-2", cyan: "--cyan", gold: "--gold", accent: "--accent", cream: "--cream", ok: "--ok", bad: "--bad" };
    var css = ":root{", c = t.colors || {};
    Object.keys(map).forEach(function (k) { if (c[k]) css += map[k] + ":" + c[k] + " !important;"; });
    if (t.fontFamily) css += "--rv-font:" + t.fontFamily + ";";
    css += "}";
    if (t.fontFamily) css += "body,button,input,textarea,select{font-family:var(--rv-font),system-ui,sans-serif !important}";
    if (t.radius != null) css += ".btn,.glass,.rv-card,.card,.gb-slot,.gf-chip{border-radius:" + Number(t.radius) + "px}";
    if (t.bgImage && themeIsUrl(t.bgImage)) css += "body{background-image:url('" + t.bgImage + "');background-size:cover;background-attachment:fixed}";
    if (t.customCss) css += "\n" + t.customCss;
    st.textContent = css;
    if (t.fontUrl && /^https:\/\/fonts\.googleapis\.com\//.test(t.fontUrl) && !$("rv-theme-font")) {
      var l = document.createElement("link"); l.id = "rv-theme-font"; l.rel = "stylesheet"; l.href = t.fontUrl; document.head.appendChild(l);
    }
    if (t.appName) document.title = t.appName;
    applyThemeDom(t);
    if (!themeObserver && global.MutationObserver) {
      themeObserver = new MutationObserver(function () {
        if (themeBusy) return; clearTimeout(themeTimer);
        themeTimer = setTimeout(function () { applyThemeDom(THEME_CACHE); }, 250);
      });
      themeObserver.observe(document.body, { childList: true, subtree: true });
    }
  }
  if (THEME_CACHE) { try { applyTheme(THEME_CACHE); } catch (e) { /* */ } }
  function startAdminConfigListeners() {
    onDb("app", cloud.db.ref("luckySettings"), "value", function (snap) {
      var v = snap.val() || {};
      LUCKY.enabled = v.enabled === true; LUCKY.gifts = v.gifts || {}; LUCKY.general = v.general || null;
    });
    onDb("app", cloud.db.ref("appConfig/theme"), "value", function (snap) {
      var t = snap.val() || null;
      try { global.localStorage.setItem("rv_theme_cache_v1", JSON.stringify(t)); } catch (e) { /* */ }
      applyTheme(t);
    });
  }

  function giftSheet() {
    try {
      if (!S || !S.me) { toast("\u0627\u0646\u062a\u0638\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u062d\u0633\u0627\u0628"); return; }
      if (!getRoom(UI.roomId)) { toast("\u0627\u062f\u062e\u0644 \u063a\u0631\u0641\u0629 \u0623\u0648\u0644\u0627\u064b \u0644\u0625\u0631\u0633\u0627\u0644 \u0647\u062f\u064a\u0629"); return; }
      giftSheetInner();
    } catch (e) {
      try { console.error("[gift-sheet]", e); } catch (e2) { /* */ }
      toast("\u062a\u0639\u0630\u0631 \u0641\u062a\u062d \u0635\u0646\u062f\u0648\u0642 \u0627\u0644\u0647\u062f\u0627\u064a\u0627: " + ((e && e.message) || e));
    }
  }
  /* ===== صندوق الهدايا (تصميم جديد): المستلمون فوق — الأقسام — شبكة الهدايا — شريط الإرسال ===== */
  function ensureGiftSheetStyle() {
    if ($("gx-style")) return;
    var st = document.createElement("style"); st.id = "gx-style";
    st.textContent =
      ".gx{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;max-height:inherit;color:#fff}" +
      ".gx-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px 2px}" +
      ".gx-ttl{font-size:17px;font-weight:900}.gx-to{font-size:12.5px;font-weight:700;color:#9a9aa3}" +
      ".gx-who{display:flex;gap:12px;overflow-x:auto;padding:10px 16px 12px;scrollbar-width:none;flex:0 0 auto}" +
      ".gx-who::-webkit-scrollbar{display:none}" +
      ".gx-p{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:5px;width:58px;background:none;border:0;color:#9a9aa3;font:inherit;font-size:11px;font-weight:700;padding:0;cursor:pointer}" +
      ".gx-p.on{color:#fff}" +
      ".gx-pw{position:relative}" +
      ".gx-pa{width:48px;height:48px;border-radius:50%;overflow:hidden;background:#26262b;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;color:#fff;border:2px solid transparent;opacity:.55;transition:opacity .15s,box-shadow .15s}" +
      ".gx-pa img{width:100%;height:100%;object-fit:cover}" +
      ".gx-p.on .gx-pa{border-color:var(--brand);opacity:1;box-shadow:0 0 0 3px rgba(106,90,205,.38)}" +
      ".gx-chk{position:absolute;bottom:-2px;right:-2px;width:18px;height:18px;border-radius:50%;background:var(--brand);color:#fff;font-size:11px;font-weight:900;display:none;align-items:center;justify-content:center;border:2px solid #0b0b0d}" +
      ".gx-p.on .gx-chk{display:flex}" +
      ".gx-pn{max-width:58px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".gx-tabs{display:flex;gap:8px;padding:10px 16px;overflow-x:auto;scrollbar-width:none;border-top:1px solid rgba(255,255,255,.08);flex:0 0 auto}" +
      ".gx-tabs::-webkit-scrollbar{display:none}" +
      ".gx-tab{flex:0 0 auto;border:0;border-radius:999px;padding:8px 15px;background:#1d1d22;color:#a5a5ad;font:inherit;font-size:14px;font-weight:800;white-space:nowrap}" +
      ".gx-tab.on{background:#fff;color:#0b0b0d}.gx-tab.lk.on{background:linear-gradient(135deg,#34d399,#10b981);color:#04210f}" +
      ".gx-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:4px 12px 12px;overflow-y:auto;flex:1 1 auto;min-height:160px;align-content:start;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y}" +
      ".gx-it{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 4px 8px;border-radius:14px;background:#15151a;border:2px solid transparent;cursor:pointer;text-align:center}" +
      ".gx-it.sel{border-color:var(--brand);background:#1b2236}" +
      ".gx-ic{height:56px;display:flex;align-items:center;justify-content:center;font-size:40px;line-height:1}" +
      ".gx-ic img{max-width:60px;max-height:56px;object-fit:contain}" +
      ".gx-nm{font-size:12px;font-weight:700;color:#cfcfd4;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".gx-pr{font-size:13px;font-weight:800;color:#ffd24a;display:flex;align-items:center;gap:3px}" +
      ".gx-lkb{position:absolute;top:4px;left:5px;font-size:12px}" +
      ".gx-hint{padding:0 16px 8px;font-size:12px;font-weight:700;color:#8fd3ff;text-align:center;flex:0 0 auto}" +
      ".gx-empty{grid-column:1/-1;text-align:center;color:#85858c;padding:36px 12px;font-size:14px;line-height:1.7}" +
      ".gx-foot{display:flex;align-items:center;gap:10px;padding:10px 14px 12px;border-top:1px solid rgba(255,255,255,.08);background:#0b0b0d;flex:0 0 auto}" +
      ".gx-bal{display:flex;align-items:center;gap:6px;background:#1d1d22;border-radius:999px;padding:10px 14px;font-size:15px;font-weight:800;white-space:nowrap}" +
      ".gx-qw{position:relative}" +
      ".gx-q{border:0;border-radius:999px;padding:11px 14px;font:inherit;font-size:15px;font-weight:800;color:#fff;background:#2a2b30;white-space:nowrap}" +
      ".gx-qp{display:none;position:absolute;bottom:54px;right:0;flex-direction:column;gap:2px;background:#2a2b2f;border-radius:14px;padding:6px;min-width:76px;box-shadow:0 10px 30px rgba(0,0,0,.6);z-index:5;max-height:40vh;overflow-y:auto}" +
      ".gx-qp button{border:0;background:none;color:#e5e5ea;font:inherit;font-size:16px;font-weight:800;padding:8px 12px;border-radius:10px}" +
      ".gx-qp button.on{background:var(--brand);color:#fff}" +
      ".gx-send{flex:1;border:0;border-radius:999px;padding:12px 14px;font:inherit;font-size:16px;font-weight:900;color:#0b1020;background:linear-gradient(180deg,#8cb6ff,var(--brand));white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:6px}" +
      ".gx-send:disabled{opacity:.45}.gx-send.low{background:#ef4444;color:#fff}";
    document.head.appendChild(st);
  }

  function giftSheetInner() {
    var r = getRoom(UI.roomId); if (!r) return;
    hideRepeatButton(); ensureGiftFxStyle(); ensureGiftSheetStyle();
    var me = S.me.id, targets = [me]; /* أنت دايماً أول واحد في القائمة — تقدر تبعت لنفسك حتى لو لوحدك في الغرفة */
    getRoomParticipantIds(r).forEach(function (id) { if (id && id !== me && targets.indexOf(id) < 0) targets.push(id); });
    if (UI.giftTarget && targets.indexOf(UI.giftTarget) < 0) targets.push(UI.giftTarget);
    var picked = {};
    picked[(UI.giftTarget && targets.indexOf(UI.giftTarget) >= 0) ? UI.giftTarget : (targets[1] || me)] = true;

    var gifts = getActiveGifts().filter(function (g) { return g && g.id; });
    if (!gifts.length) {
      openSheet("<h3>🎁 صندوق الهدايا</h3><div class='empty'>جاري تحميل الهدايا...</div>");
      pullGiftsFromServer(function () {
        if (getActiveGifts().length && UI.roomId) giftSheetInner();
        else openSheet("<h3>🎁 صندوق الهدايا</h3><div class='empty'>لا توجد هدايا متاحة حالياً.</div>");
      });
      return;
    }

    var TABS = [
      { k: "عادة", t: "🎁 عادية" }, { k: "الحظ", t: "🍀 الحظ", lk: 1 }, { k: "هدايا", t: "💝 هدايا" },
      { k: "فعالية", t: "🎉 فعالية" }, { k: "مشاهير", t: "⭐ مشاهير" }, { k: "VIP", t: "👑 VIP" }
    ];
    function tabOf(g) {
      if (isLuckyGift(g)) return "الحظ";
      var c = String(g.category || "").trim();
      return (c === "هدايا" || c === "فعالية" || c === "مشاهير" || c === "VIP") ? c : "عادة";
    }
    var counts = {}; gifts.forEach(function (g) { var k = tabOf(g); counts[k] = (counts[k] || 0) + 1; });
    var tabs = TABS.filter(function (x) { return x.k === "عادة" || x.k === "الحظ" || counts[x.k]; });
    var tab = counts["عادة"] ? "عادة" : ((tabs.filter(function (x) { return counts[x.k]; })[0] || tabs[0]).k);
    var chosen = null, selQty = 1, qtyOpen = false, busy = false;

    openSheet(
      "<div class='gx'>" +
        "<div class='gx-top'><div class='gx-ttl'>🎁 إرسال هدية</div><div class='gx-to' id='gx-to'></div></div>" +
        "<div class='gx-who' id='gx-who'></div>" +
        "<div class='gx-tabs' id='gx-tabs'></div>" +
        "<div class='gx-grid' id='gx-grid'></div>" +
        "<div class='gx-hint' id='gx-hint'></div>" +
        "<div class='gx-foot'><div class='gx-bal' id='gx-bal'></div>" +
          "<div class='gx-qw'><div class='gx-qp' id='gx-qp'></div><button type='button' class='gx-q' id='gx-q'></button></div>" +
          "<button type='button' class='gx-send' id='gx-send'></button></div>" +
      "</div>");
    $("sheet").classList.add("gift-sheet");

    function pickedList() { return targets.filter(function (t) { return picked[t]; }); }
    function giftOf(id) { return gifts.filter(function (g) { return g.id === id; })[0] || null; }
    function avatarOf(t) {
      var u = resolveLiveUser(t);
      return (u && u.photo) ? "<img src='" + esc(u.photo) + "' alt=''>" : "<span>" + esc(initials(u && u.name)) + "</span>";
    }
    function nameOf(t) {
      if (t === me) return "أنا";
      var n = String((resolveLiveUser(t) || {}).name || "").trim();
      return n ? n.split(/\s+/)[0] : "مستخدم";
    }
    function drawWho() {
      var list = pickedList(), allOn = list.length === targets.length, html = "";
      if (targets.length > 2) html += "<button type='button' class='gx-p" + (allOn ? " on" : "") + "' data-all='1'><div class='gx-pw'><div class='gx-pa'>👥</div><i class='gx-chk'>✓</i></div><div class='gx-pn'>الكل</div></button>";
      html += targets.map(function (t) {
        return "<button type='button' class='gx-p" + (picked[t] ? " on" : "") + "' data-t='" + esc(t) + "'><div class='gx-pw'><div class='gx-pa'>" + avatarOf(t) + "</div><i class='gx-chk'>✓</i></div><div class='gx-pn'>" + esc(nameOf(t)) + "</div></button>";
      }).join("");
      $("gx-who").innerHTML = html;
      $("gx-to").textContent = !list.length ? "اختر مستلم" : (list.length === 1 ? ("إلى: " + (list[0] === me ? "نفسك" : nameOf(list[0]))) : ("إلى: " + list.length + " أشخاص"));
    }
    function drawTabs() {
      $("gx-tabs").innerHTML = tabs.map(function (x) {
        return "<button type='button' class='gx-tab" + (x.lk ? " lk" : "") + (x.k === tab ? " on" : "") + "' data-tab='" + esc(x.k) + "'>" + x.t + "</button>";
      }).join("");
    }
    function drawGrid() {
      var list = gifts.filter(function (g) { return tabOf(g) === tab; });
      var empty = (tab === "الحظ") ? "هدايا الحظ غير متاحة حالياً" : "لا توجد هدايا في هذا القسم";
      $("gx-grid").innerHTML = list.length ? list.map(function (g) {
        var lk = isLuckyGift(g);
        return "<div class='gx-it" + (g.id === chosen ? " sel" : "") + "' data-g='" + esc(g.id) + "'>" + (lk ? "<span class='gx-lkb'>🍀</span>" : "") +
          "<div class='gx-ic'>" + (g.image ? "<img src='" + esc(g.image) + "' alt=''>" : esc(g.e || "🎁")) + "</div>" +
          "<div class='gx-nm'>" + esc(g.n || "") + "</div>" +
          "<div class='gx-pr'>" + fmtCoins(g.p || 0) + " <i class='cn'></i></div></div>";
      }).join("") : "<div class='gx-empty'>" + empty + "</div>";
    }
    function drawFoot() {
      var g = giftOf(chosen), n = pickedList().length, bal = getTotalSpendableCoins();
      var total = g ? Math.max(0, Number(g.p) || 0) * selQty * n : 0;
      $("gx-bal").innerHTML = "<span>" + fmtCoins(bal) + "</span> <i class='cn'></i>";
      $("gx-q").innerHTML = "×" + selQty + " ▾";
      var qp = $("gx-qp"); qp.style.display = qtyOpen ? "flex" : "none";
      qp.innerHTML = [1, 5, 10, 20, 50, 100].map(function (q) { return "<button type='button' class='" + (q === selQty ? "on" : "") + "' data-q='" + q + "'>" + q + "</button>"; }).join("");
      var sb = $("gx-send");
      sb.className = "gx-send" + (g && total > bal ? " low" : "");
      sb.disabled = busy || !g || !n;
      sb.innerHTML = !g ? "اختر هدية" : (!n ? "اختر مستلم" : (total > bal ? "رصيدك غير كافٍ" : "إرسال · " + fmtCoins(total) + " <i class='cn'></i>"));
    }

    $("gx-who").onclick = function (e) {
      var b = e.target.closest && e.target.closest(".gx-p"); if (!b) return;
      if (b.getAttribute("data-all")) { var all = pickedList().length !== targets.length; targets.forEach(function (t) { picked[t] = all; }); }
      else { var t = b.getAttribute("data-t"); picked[t] = !picked[t]; }
      drawWho(); drawFoot();
    };
    $("gx-tabs").onclick = function (e) {
      var b = e.target.closest && e.target.closest(".gx-tab"); if (!b) return;
      tab = b.getAttribute("data-tab"); chosen = null; drawTabs(); drawGrid(); drawFoot();
    };
    $("gx-grid").onclick = function (e) {
      var it = e.target.closest && e.target.closest(".gx-it"); if (!it) return;
      chosen = it.getAttribute("data-g"); drawGrid(); drawFoot();
    };
    $("gx-q").onclick = function () { qtyOpen = !qtyOpen; drawFoot(); };
    $("gx-qp").onclick = function (e) {
      var b = e.target.closest && e.target.closest("[data-q]"); if (!b) return;
      selQty = Number(b.getAttribute("data-q")) || 1; qtyOpen = false; drawFoot();
    };
    $("gx-send").onclick = async function () {
      var list = pickedList();
      if (!chosen || busy || giftBusy) return;
      if (!list.length) { toast("اختر مستلم"); return; }
      busy = true; drawFoot();
      var ok = false;
      try { ok = await sendGiftAction({ roomId: r.id, giftId: chosen, targets: list.slice(), qty: selQty }); }
      finally { busy = false; if (!ok && $("gx-send")) drawFoot(); }
    };
    (function () {
      var pct = S.appSettings && S.appSettings.diamondPct != null ? Number(S.appSettings.diamondPct) : 50;
      if (!(pct >= 0 && pct <= 100)) pct = 50;
      if ($("gx-hint")) $("gx-hint").textContent = "💎 المستلم بياخد " + pct + " ماسة عن كل 100 عملة (الهدايا العادية)";
    })();
    drawWho(); drawTabs(); drawGrid(); drawFoot();
  }

  function renderGiftCup() {
    var list = (S.rooms || []).slice().sort(function (a, b) { return (b.giftTotal || 0) - (a.giftTotal || 0); }).slice(0, 20);
    $("gift-cup-page-content").innerHTML = '<div class="cup-hero"><div class="cup-hero-icon">\ud83c\udfc6</div><div class="cup-hero-title">\u0643\u0623\u0633 \u0627\u0644\u063a\u0631\u0641</div><div class="cup-hero-sub">\u062a\u0631\u062a\u064a\u0628 \u0627\u0644\u063a\u0631\u0641 \u062d\u0633\u0628 \u0627\u0644\u0647\u062f\u0627\u064a\u0627</div></div>' +
      list.map(function (x, i) { return '<div class="cup-rank-row"><span class="cup-rank-number">' + (i < 3 ? ["\ud83e\udd47", "\ud83e\udd48", "\ud83e\udd49"][i] : i + 1) + '</span><b style="flex:1">' + esc(x.name) + '</b><span>' + fmtCoins(x.giftTotal || 0) + ' \ud83e\ude99</span></div>'; }).join("");
  }
  function openGiftCup() { $("gift-cup-page").setAttribute("data-kind", "rooms"); renderGiftCup(); $("gift-cup-page").classList.add("open"); }

  /* كاس الغرفة: ترتيب المستخدمين حسب الهدايا اللي بعتوها جوه الغرفة دي */
  function renderRoomCup() {
    var r = getRoom(UI.roomId), box = $("gift-cup-page-content"); if (!r || !box) return;
    var map = r.giftSenders || {}, me = S.me.id;
    var list = Object.keys(map).map(function (id) { return { id: id, v: Number(map[id]) || 0 }; })
      .filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 50);
    var total = list.reduce(function (a, x) { return a + x.v; }, 0);
    var medals = ["\ud83e\udd47", "\ud83e\udd48", "\ud83e\udd49"];
    var h = '<div class="rc-hero"><div class="rc-ic">\ud83c\udfc6</div><div class="rc-t">كاس ' + esc(r.name || "الغرفة") + '</div>' +
      '<div class="rc-s">أكتر المستخدمين إرسالاً للهدايا داخل الغرفة</div><div class="rc-tot">' + fmtCoins(total) + ' \ud83e\ude99 إجمالي الهدايا</div></div>';
    if (!list.length) { box.innerHTML = h + '<div class="rc-empty">لسه محدش بعت هدية في الغرفة دي \ud83c\udf81<br>ابعت أول هدية وخلّي اسمك يتصدر الكاس!</div>'; return; }
    var top3 = list.slice(0, 3);
    h += '<div class="rc-podium">' + top3.map(function (x, i) {
      var u = resolveLiveUser(x.id);
      return '<div class="rc-pod p' + (i + 1) + '" data-user="' + esc(x.id) + '"><div class="rc-medal">' + medals[i] + '</div>' + avatarHTML(u, "lg") +
        '<b>' + esc(u.name) + '</b><span class="rc-amt">' + fmtCoins(x.v) + ' \ud83e\ude99</span></div>';
    }).join("") + '</div>';
    h += list.slice(3).map(function (x, i) {
      var u = resolveLiveUser(x.id);
      return '<div class="rc-row' + (x.id === me ? ' rc-me' : '') + '" data-user="' + esc(x.id) + '"><span class="rc-n">' + (i + 4) + '</span>' + avatarHTML(u, "sm") +
        '<b>' + esc(u.name) + '</b><span class="rc-amt">' + fmtCoins(x.v) + ' \ud83e\ude99</span></div>';
    }).join("");
    box.innerHTML = h;
    var rows = box.querySelectorAll("[data-user]");
    for (var k = 0; k < rows.length; k++) rows[k].onclick = function () { showUserSheet(this.getAttribute("data-user")); };
  }
  function openRoomCup() { var pg = $("gift-cup-page"); pg.setAttribute("data-kind", "room"); renderRoomCup(); pg.classList.add("open"); }


  /* ===== معلومات الغرفة ===== */
  function openRoomInfo() {
    var r = getRoom(UI.roomId); if (!r) return;
    var me = S.me.id, isOwner = r.owner === me, isMod = isRoomModOrOwner(r, me);
    var owner = resolveLiveUser(r.owner), cc = roomCountryCode(r);
    var topic = r.desc || r.topic || "";
    var banIds = Array.isArray(r.bans) ? r.bans : [];
    var lvl = Math.max(0, Math.floor(Math.log10(1 + Number(r.giftTotal || 0)) * 1.5));
    function row(label, valHtml, id, tap) { return '<div class="ri-row' + (tap ? " tap" : "") + '"' + (id ? ' id="' + id + '"' : "") + '><span class="ri-l">' + label + '</span><span class="ri-v">' + valHtml + (tap ? " <i>\u2039</i>" : "") + "</span></div>"; }
    function html() {
      r = getRoom(UI.roomId) || r;
      topic = r.desc || r.topic || "";
      banIds = Array.isArray(r.bans) ? r.bans : [];
      return '<div class="ri">' +
        '<div class="ri-hero"><div class="ri-cover" id="ri-cover">' + (r.roomPhoto ? '<img src="' + esc(r.roomPhoto) + '" alt="">' : "\ud83c\udf99\ufe0f") + (isMod ? '<button type="button" class="ri-edit" id="ri-photo">\ud83d\udcf7</button>' : "") + '</div>' +
        '<div class="ri-head"><div class="ri-name">' + esc(r.name || "REAL VOICE") + '</div><div class="ri-badges">' +
        '<button type="button" class="ri-b id" id="ri-copy">ID ' + esc(roomDisplayId(r)) + ' \u29c9</button>' +
        '<span class="ri-b">' + flagEmoji(cc) + ' ' + esc(countryName(cc)) + '</span>' +
        '<span class="ri-b">Lv.' + lvl + ' \ud83c\udfe0</span>' + (r.priv ? '<span class="ri-b">\ud83d\udd12 خاصة</span>' : "") + '</div></div></div>' +
        '<div class="ri-stats"><div class="ri-stat"><b>' + count(r) + '</b><span>متواجد الآن</span></div>' +
        '<div class="ri-stat"><b>' + fmtCoins(r.giftTotal || 0) + '</b><span>إجمالي الهدايا</span></div>' +
        '<div class="ri-stat"><b>' + ((r.mods || []).length) + '</b><span>المشرفون</span></div></div>' +
        '<div class="ri-sec-t">التفاصيل</div><div class="ri-card">' +
        row("\ud83d\udc51 صاحب الغرفة", esc(owner.name || "—")) +
        row("\ud83c\udff7\ufe0f اسم الغرفة", '<span class="t">' + esc(r.name || "REAL VOICE") + "</span>", "ri-r-name", isOwner) +
        '<div id="ri-box-name"></div>' +
        row("\ud83d\udcac موضوع الغرفة", '<span class="t">' + esc(topic || "—") + "</span>", "ri-r-desc", isOwner) +
        '<div id="ri-box-desc"></div>' +
        row("\ud83d\udce2 إعلان الغرفة", '<span class="t">' + esc((r.pinned || "—").slice(0, 40)) + "</span>", "ri-r-pin", isMod) +
        '<div id="ri-box-pin"></div></div>' +
        (isOwner ? '<div class="ri-sec-t">الخصوصية</div><div class="ri-card">' +
          '<div class="ri-row"><span class="ri-l">\ud83d\udd12 غرفة خاصة <small style="opacity:.6;font-weight:600">(مخفية من الرئيسية)</small></span><button type="button" class="ri-sw' + (r.priv ? " on" : "") + '" id="ri-priv"></button></div>' +
          row("\ud83d\udd11 كلمة سر الدخول", r.passcode ? "\u2022\u2022\u2022\u2022" : "بدون", "ri-r-pass", true) + '<div id="ri-box-pass"></div></div>' : "") +
        '<div class="ri-sec-t">الأعضاء</div><div class="ri-card">' +
        row("\ud83d\udc65 قائمة المتواجدين", count(r) + " شخص", "ri-members", true) +
        (isMod ? row("\ud83d\udeab قائمة الحظر", banIds.length + " محظور", "ri-bans", true) + '<div id="ri-box-bans"></div>' : "") + '</div></div>';
    }
    function paint() { openSheet(html()); var sh = $("sheet"); sh.classList.add("room-info-sheet"); wire(); }
    function inlineEditor(boxId, rowId, opts) {
      var rowEl = $(rowId); if (!rowEl) return;
      rowEl.onclick = function () {
        var box = $(boxId); if (!box) return;
        if (box.innerHTML) { box.innerHTML = ""; return; }
        box.innerHTML = '<div class="ri-edit-box">' + (opts.multi ? '<textarea id="' + boxId + '-in" rows="3" maxlength="' + opts.max + '"></textarea>' : '<input id="' + boxId + '-in" maxlength="' + opts.max + '" placeholder="' + (opts.ph || "") + '">') +
          '<div class="acts"><button type="button" class="btn sm" id="' + boxId + '-ok">حفظ</button><button type="button" class="btn sm ghost" id="' + boxId + '-no">إلغاء</button></div></div>';
        var inp = $(boxId + "-in"); inp.value = opts.get() || ""; inp.focus();
        $(boxId + "-no").onclick = function () { box.innerHTML = ""; };
        $(boxId + "-ok").onclick = function () {
          var v = clean(inp.value || "").trim();
          if (opts.required && !v) { toast("لا يمكن ترك الحقل فارغاً"); return; }
          Promise.resolve(roomRef(r.id).child(opts.key).set(v)).then(function () { toast("تم الحفظ ✅"); r[opts.key] = v; paint(); }).catch(function () { toast("تعذر الحفظ — تأكد من صلاحياتك"); });
        };
      };
    }
    function wire() {
      var cp = $("ri-copy"); if (cp) cp.onclick = function () { try { navigator.clipboard.writeText(roomDisplayId(r)); } catch (e) { /* */ } toast("تم نسخ ID الغرفة ✅"); };
      var ph = $("ri-photo"); if (ph) ph.onclick = function () { var inp = $("room-photo-input"); if (inp) inp.click(); };
      if (isOwner) {
        inlineEditor("ri-box-name", "ri-r-name", { key: "name", max: 30, required: true, get: function () { return r.name; }, ph: "اسم الغرفة" });
        inlineEditor("ri-box-desc", "ri-r-desc", { key: "desc", max: 80, get: function () { return r.desc || r.topic; }, ph: "موضوع الغرفة" });
        inlineEditor("ri-box-pass", "ri-r-pass", { key: "passcode", max: 12, get: function () { return r.passcode; }, ph: "اتركها فارغة لإلغاء كلمة السر" });
        var pv = $("ri-priv"); if (pv) pv.onclick = function () {
          var nv = !r.priv;
          Promise.resolve(roomRef(r.id).child("priv").set(nv)).then(function () { r.priv = nv; toast(nv ? "الغرفة أصبحت خاصة 🔒" : "الغرفة أصبحت عامة 🌍"); paint(); }).catch(function () { toast("تعذر التغيير"); });
        };
      }
      if (isMod) {
        inlineEditor("ri-box-pin", "ri-r-pin", { key: "pinned", max: 140, multi: true, get: function () { return r.pinned; }, ph: "" });
        var bn = $("ri-bans"); if (bn) bn.onclick = function () {
          var box = $("ri-box-bans"); if (!box) return;
          if (box.innerHTML) { box.innerHTML = ""; return; }
          var ids = Array.isArray((getRoom(UI.roomId) || r).bans) ? (getRoom(UI.roomId) || r).bans : [];
          box.innerHTML = ids.length ? ids.map(function (id) { var u = resolveLiveUser(id); return '<div class="ri-ban">' + avatarHTML(u, "sm") + '<b>' + esc(u.name) + '</b><button type="button" class="btn sm ghost" data-unban="' + esc(id) + '">فك الحظر</button></div>'; }).join("") : '<div class="ri-empty">لا يوجد محظورون ✅</div>';
          var ub = box.querySelectorAll("[data-unban]");
          for (var i = 0; i < ub.length; i++) ub[i].onclick = function () {
            var id = this.getAttribute("data-unban"), el = this.parentNode;
            Promise.resolve(roomRef(r.id).child("bans/" + id).remove()).then(function () { toast("تم فك الحظر ✅"); if (el && el.parentNode) el.parentNode.removeChild(el); }).catch(function () { toast("تعذر فك الحظر"); });
          };
        };
      }
      var m = $("ri-members"); if (m) m.onclick = function () { presenceSheet(); };
    }
    paint();
  }

  function wireRoomExtras() {
    on("room-seats", function (e) { var s = e.target.closest(".seat"); if (s) seatTapped(Number(s.getAttribute("data-seat"))); });
    (function () {
      /* ضغطة = كتم/فك الكتم — ضغطة مطوّلة = التحكم في مستوى الصوت */
      var mb = $("mic-btn"); if (!mb) return;
      var timer = null, longFired = false;
      function clearT() { if (timer) { clearTimeout(timer); timer = null; } }
      mb.addEventListener("pointerdown", function () { longFired = false; clearT(); timer = setTimeout(function () { longFired = true; timer = null; try { if (navigator.vibrate) navigator.vibrate(20); } catch (e) { /* */ } volumeSheet(); }, 480); });
      ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { mb.addEventListener(ev, clearT); });
      mb.addEventListener("contextmenu", function (e) { e.preventDefault(); });
      mb.addEventListener("click", function (e) { if (longFired) { longFired = false; e.preventDefault(); e.stopPropagation(); return; } toggleMic(); });
    })();
    on("room-menu", roomMenuSheet);
    on("room-info-btn", openRoomInfo);
    var tabs = document.getElementById("room-tabs");
    if (tabs && !tabs.__w) {
      tabs.__w = 1;
      tabs.addEventListener("click", function (e) {
        var b = e.target.closest("[data-rtab]"); if (!b) return;
        UI.roomTab = b.getAttribute("data-rtab");
        var all = tabs.querySelectorAll("[data-rtab]");
        for (var i = 0; i < all.length; i++) all[i].classList.toggle("active", all[i] === b);
        renderRoomChat();
        var bx = $("room-chat"); if (bx) bx.scrollTop = bx.scrollHeight;
      });
    }
    on("room-gift-dock", giftSheet);
    on("rv-repeat-lucky", async function () {
      if (!lastGiftJob || giftBusy) return;
      var activeRoom = getRoom(UI.roomId);
      if (!activeRoom || String(lastGiftJob.roomId) !== String(UI.roomId)) { toast("افتح نفس الغرفة أولاً لإعادة إرسال الهدية"); return; }
      var targets = (lastGiftJob.targets || []).filter(function (uid) { return uid === S.me.id || inRoom(activeRoom, uid); });
      if (!targets.length) { toast("المستلم لم يعد داخل الغرفة — اختر هدية جديدة"); return; }
      await sendGiftAction({ roomId: UI.roomId, giftId: lastGiftJob.giftId, targets: targets, qty: lastGiftJob.qty });
    });
    on("room-games-dock", function () { toast("\ud83c\udfae \u0627\u0644\u0623\u0644\u0639\u0627\u0628 \u0642\u0631\u064a\u0628\u0627\u064b"); });
    var tbx = document.querySelector(".room-toolbar");
    on("chip-presence", presenceSheet); on("chip-guide", giftGuideSheet);
    on("room-grid-btn", function () { if (tbx) tbx.classList.toggle("show"); });
    if (tbx) tbx.addEventListener("click", function (e) { if (e.target.closest(".room-tool-pill, .dock-ic")) setTimeout(function () { tbx.classList.remove("show"); }, 120); });
    function openInvite() {
      var ids = (S.friends || []).map(function (x) { return x && typeof x === "object" ? x.id || x.uid : x; });
      openSheet("<h3>\ud83d\udc65 \u062f\u0639\u0648\u0629 \u0623\u0635\u062f\u0642\u0627\u0621</h3>" + (ids.length ? ids.map(function (id) { return personRow(id, "\u0627\u0636\u063a\u0637 \u0644\u0644\u062f\u0639\u0648\u0629"); }).join("") : "<div class='empty'>\u0644\u0627 \u064a\u0648\u062c\u062f \u0623\u0635\u062f\u0642\u0627\u0621 \u0628\u0639\u062f</div>"));
      var rows = $("sheet").querySelectorAll("[data-user]");
      for (var i = 0; i < rows.length; i++) rows[i].onclick = function () { inviteFriendToRoom(this.getAttribute("data-user")); closeSheet(); toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u062f\u0639\u0648\u0629 \u2705"); };
    }
    on("room-friends-btn", openInvite); on("room-mail-btn", openInvite);
    on("room-cup-btn", openRoomCup); on("room-cup-top", function () { var b = $("room-cup-btn"); if (b) b.click(); }); on("gift-cup-banner", openGiftCup);
    on("room-cup-strip", openRoomCup);
    on("room-id-chip", function () { var r = getRoom(UI.roomId); if (!r) return; var v = roomDisplayId(r); try { navigator.clipboard.writeText(v); } catch (e) { /* */ } toast("تم نسخ ID الغرفة: " + v + " ✅"); });
    on("gift-cup-back", function () { $("gift-cup-page").classList.remove("open"); });
    on("room-info-top", function () { $("room-info-btn").click(); });
    on("room-chat-btn", function () { var d = $("room-dock-input"); var open = d.style.display === "none"; d.style.display = open ? "flex" : "none"; if (open) $("room-input").focus(); });
    on("room-chat-img", function () {
      var f = this.files && this.files[0], r = getRoom(UI.roomId); if (!f || !r) return; var inp = this;
      readImageFileAsDataUrl(f, 520, 0.6).then(function (d) { pushRoomMsg(r, { uid: S.me.id, from: S.me.id, text: "\ud83d\udcf7", img: d, type: "image" }); inp.value = ""; }).catch(function () { toast("\u062a\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629"); });
    }, "change");
    on("room-photo-btn", function () { var r = getRoom(UI.roomId); if (r && isRoomModOrOwner(r, S.me.id)) $("room-photo-input").click(); else toast("\u0644\u0644\u0645\u0634\u0631\u0641\u064a\u0646 \u0641\u0642\u0637"); });
    on("room-bg-btn", rbgOpenSheet);
    on("room-bg-input", function () { var f = this.files && this.files[0]; this.value = ""; if (f) rbgUpload(f); }, "change");
    on("room-photo-input", function () {
      var f = this.files && this.files[0], r = getRoom(UI.roomId); if (!f || !r) return;
      readImageFileAsDataUrl(f, 800, 0.85).then(function (d) { roomRef(r.id).child("roomPhoto").set(d); toast("\u062a\u0645 \u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u063a\u0644\u0627\u0641 \u2705"); });
    }, "change");
    var openMusicSheet = function () {
      var r = getRoom(UI.roomId); if (!r) return;
      var pl = Array.isArray(r.playlist) && r.playlist.length ? r.playlist : DEFAULT_TRACKS;
      openSheet("<h3>\ud83c\udfb5 \u0627\u0644\u0645\u0648\u0633\u064a\u0642\u0649</h3><div class='actlist'>" + pl.map(function (t, i) { return "<button type='button' data-t='" + i + "'>" + esc(t.cover || "\ud83c\udfb5") + " " + esc(t.title) + "</button>"; }).join("") + "<button class='danger' id='mu-stop' type='button'>\u23f9\ufe0f \u0625\u064a\u0642\u0627\u0641</button></div>");
      var b = $("sheet").querySelectorAll("[data-t]");
      for (var i = 0; i < b.length; i++) b[i].onclick = function () {
        if (!canControlRoomMusic(r)) { toast("\u0644\u0644\u0645\u0634\u0631\u0641\u064a\u0646 \u0641\u0642\u0637"); return; }
        var t = pl[Number(this.getAttribute("data-t"))]; closeSheet();
        setRoomMusicRemote(r.id, { url: t.url, title: t.title, artist: t.artist || "", playing: true, positionSec: 0, updatedAt: now() });
      };
      $("mu-stop").onclick = function () { closeSheet(); if (canControlRoomMusic(r)) setRoomMusicRemote(r.id, { url: "", title: "", artist: "", playing: false, positionSec: 0, updatedAt: now() }); };
    };
    on("room-music", openMusicSheet); global.__rvOpenMusic = openMusicSheet;
    bindYtControls();
    on("raise-hand-btn", function () {
      var r = getRoom(UI.roomId); if (!r) return;
      if (!isRoomModOrOwner(r, S.me.id)) { roomRef(r.id).child("handRequests/" + S.me.id).set(true); toast("\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0645\u0627\u064a\u0643 \u270b"); return; }
      var hs = r.handRequests || [];
      openSheet("<h3>\u270b \u0637\u0644\u0628\u0627\u062a \u0627\u0644\u0645\u0627\u064a\u0643</h3>" + (hs.length ? hs.map(function (id) { return personRow(id, "\u0627\u0636\u063a\u0637 \u0644\u0644\u0645\u0648\u0627\u0641\u0642\u0629"); }).join("") : "<div class='empty'>\u0644\u0627 \u062a\u0648\u062c\u062f \u0637\u0644\u0628\u0627\u062a</div>"));
      var rows = $("sheet").querySelectorAll("[data-user]");
      for (var i = 0; i < rows.length; i++) rows[i].onclick = async function () {
        var uid2 = this.getAttribute("data-user"), idx = r.seats.findIndex(function (s) { return !s.uid && !s.locked; });
        closeSheet(); if (idx < 0) { toast("\u0644\u0627 \u064a\u0648\u062c\u062f \u0645\u0642\u0639\u062f \u0641\u0627\u0636\u064a"); return; }
        await roomRef(r.id).child("seats/" + idx + "/uid").set(uid2); roomRef(r.id).child("handRequests/" + uid2).remove();
      };
    });
    on("room-presence-btn", presenceSheet);
    on("room-speaker-dock", function () { var b = $("room-speaker-btn"); if (b) b.click(); });
    on("room-speaker-btn", function () { UI.roomSpeakerMuted = !UI.roomSpeakerMuted; applyRoomSpeakerMuteState(); toast(UI.roomSpeakerMuted ? "\u062a\u0645 \u0643\u062a\u0645 \u0627\u0644\u0633\u0645\u0627\u0639\u0629" : "\u062a\u0645 \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0633\u0645\u0627\u0639\u0629"); });
    on("audio-unlock-btn", function () { resumeAllRemoteAudioTracks(); showAudioUnlockBar(false); });
    var tb = document.querySelector(".room-toolbar");
    if (tb && !$("room-gift-btn")) {
      var b = document.createElement("button");
      b.className = "room-tool-pill"; b.id = "room-gift-btn"; b.type = "button"; b.textContent = "\ud83c\udf81 \u0647\u062f\u064a\u0629";
      b.onclick = giftSheet; tb.insertBefore(b, tb.firstChild);
    }
  }


  /* =====================================================================
   * v38 — واجهات كانت ناقصة (إشعارات، VIP، المحظورون، الإعدادات، تعديل الملف،
   * بحث الأعضاء، صور ودعوات الدردشة الخاصة، تحكم الموسيقى) + تحسينات PWA
   * ===================================================================== */
  function openNotifs() {
    var list = (S.notifs || []).slice(0, 50);
    openSheet("<h3>🔔 الإشعارات</h3>" + (list.length
      ? "<div class='list'>" + list.map(function (n) {
        return "<div class='glass' style='padding:10px 12px'><div>" + esc(n.text) + "</div><div class='meta'>" + esc(dateTimeStr(n.t)) + "</div></div>";
      }).join("") + "</div><button class='btn ghost block' id='nt-clear' type='button'>مسح الكل</button>"
      : "<div class='empty'>لا توجد إشعارات</div>"));
    list.forEach(function (n) { n.read = true; });
    saveLocal(); renderTop();
    if ($("nt-clear")) $("nt-clear").onclick = function () { S.notifs = []; saveLocal(); renderTop(); closeSheet(); };
  }

  function openVipSheet() {
    var lv = getEffectiveVip(S.me), exp = Number(S.me.vipExpiresAt || 0);
    openSheet("<h3>👑 مستويات VIP</h3><div class='notice'>مستواك الحالي: <b>VIP " + lv + "</b>" +
      (lv && exp ? " — ينتهي في " + esc(dateTimeStr(exp)) : "") + "</div><div class='list' style='margin-top:10px'>" +
      VIP_TIERS.map(function (t) {
        return "<div class='glass' style='padding:10px 12px'><b>" + esc(t.badge) + " — " + esc(t.name) + "</b><div class='meta'>" + t.perks.map(esc).join(" • ") + "</div></div>";
      }).join("") + "</div><div class='meta' style='margin-top:8px'>تُمنح عضوية VIP من الإدارة.</div>");
  }

  /* ===== صفحات كاملة لكل أيقونة في حسابي ===== */
  var PGX = { stack: [] };
  var PGX_TITLES = { wealth: "مستوى الثروة", store: "المتجر", bag: "حقيبتي", gifts: "الهدايا المستلمة", friends: "الأصدقاء", followers: "المتابعون", following: "أتابعهم", blocked: "المحظورون", settings: "الإعدادات" };
  var PGX_VIEW = { wealth: "wealth", store: "store", bag: "bag", gifts: "gifts", friends: "social", followers: "social", following: "social", blocked: "blocked", settings: "settings" };
  var PGX_TAB = { wealth: "overview", store: "overview", bag: "bag", gifts: "overview", friends: "friends", followers: "followers", following: "following", blocked: "overview", settings: "overview" };
  var PGX_CATS = { frame: "الإطار", ring: "الخاتم", entry: "الدخولة", ride: "الركوبة", bubble: "إطار الفقاعات", bg: "خلفية الصفحة الشخصية" };
  function pgxSetTab(tab) { UI.pftab = tab; UI.pfSocialLimit = CONFIG.socialPageSize; setTabs("profile-subtabs", "data-pftab", tab); }
  function pgxShow(name) {
    var cat = name.indexOf("cat:") === 0 ? name.slice(4) : null;
    var view = cat ? "storecat" : PGX_VIEW[name];
    pgxSetTab(cat ? (cat === "frame" ? "store" : "overview") : (PGX_TAB[name] || "overview"));
    var views = document.querySelectorAll(".pgx-view");
    for (var i = 0; i < views.length; i++) views[i].classList.toggle("on", views[i].getAttribute("data-view") === view);
    $("pgx-title").textContent = cat ? PGX_CATS[cat] : PGX_TITLES[name];
    if (cat) {
      $("pgx-frame-wrap").classList.toggle("hidden", cat !== "frame");
      if ($("pgx-entry-wrap")) $("pgx-entry-wrap").classList.toggle("hidden", cat !== "entry");
      $("pgx-empty").classList.toggle("hidden", cat === "frame" || cat === "entry");
      $("pgx-empty-name").textContent = PGX_CATS[cat];
    }
    if (name === "blocked") renderBlockedPage();
    if (name === "wealth") renderWealthPage();
    var c = $("pgx-coins"), w = $("pf-wallet-coins"); if (c && w) c.textContent = "🪙 " + w.textContent;
    renderProfile();
    $("pgx-body").scrollTop = 0;
  }
  function openPgx(name) { PGX.stack.push(name); $("pgx").classList.add("open"); pgxShow(name); }
  function closePgx() {
    PGX.stack.pop();
    if (PGX.stack.length) { pgxShow(PGX.stack[PGX.stack.length - 1]); return; }
    $("pgx").classList.remove("open"); pgxSetTab("overview"); renderProfile();
  }
  function renderWealthPage() {
    var box = $("pgx-wealth"); if (!box) return;
    var u = resolveLiveUser(S.me.id), xp = Number(u.xp || 0), lv = computeLevelFromXp(xp);
    var fmt = function (n) { return Number(n).toLocaleString("en-US"); };
    var next = lv >= 100 ? null : WEALTH_LV[lv + 1], cur = WEALTH_LV[lv];
    var pct = next ? Math.min(100, Math.max(0, Math.round((xp - cur) / (next - cur) * 100))) : 100;
    var rows = WEALTH_LV.map(function (v, k) {
      return "<tr" + (k === lv ? " class='me'" : "") + "><td>Lv." + k + "</td><td>" + fmt(v) + "</td><td>" + (k >= 100 ? "—" : fmt(WEALTH_LV[k + 1] - v)) + "</td></tr>";
    }).join("");
    box.innerHTML =
      "<div class='wl-card'><div class='wl-top'><b>Lv." + lv + "</b><span>" + fmt(xp) + " ثروة</span></div>" +
      "<div class='wl-bar'><i style='width:" + pct + "%'></i></div>" +
      "<small>" + (next ? "باقي " + fmt(next - xp) + " للوصول إلى Lv." + (lv + 1) : "وصلت لأعلى مستوى 🎉") + "</small></div>" +
      "<h3 class='pgx-h'>ما هو مستوى الثروة؟</h3><p class='wl-p'>نظام نمو يعكس نشاطك ومساهماتك على المنصة. كلما زادت قيمة ثروتك ارتفع مستواك وفتحت امتيازات حصرية.</p>" +
      "<h3 class='pgx-h'>كيف تزيد ثروتك؟</h3><ul class='wl-p'><li>إرسال هدايا الكوينز (باستثناء هدايا الحقيبة).</li><li>شراء العناصر من المتجر.</li></ul>" +
      "<h3 class='pgx-h'>قواعد قيمة الثروة</h3><ul class='wl-p'><li>كل 1 كوينز يتم إنفاقه = 1 من قيمة الثروة.</li><li>هدايا الحظ: كل 10 كوينز يتم إنفاقها = 1 من قيمة الثروة.</li><li>هدايا الحقيبة لا تجمع قيمة الثروة.</li><li>إجمالي المستويات: 100 مستوى.</li></ul>" +
      "<h3 class='pgx-h'>المطلوب للمستوى</h3><div class='wl-wrap'><table class='wl-t'><thead><tr><th>المستوى</th><th>قيمة الثروة</th><th>مطلوب للترقية</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
  }
  function renderBlockedPage() {
    var ids = S.blocked || [], box = $("pgx-blocked-list"); if (!box) return;
    box.innerHTML = ids.length ? ids.map(function (id) {
      var u = resolveLiveUser(id);
      return "<div class='pgx-user'>" + avatarHTML(u, "sm") + "<b>" + esc(u.name) + "</b><button class='btn sm ok' data-unb2='" + esc(id) + "' type='button'>إلغاء الحظر</button></div>";
    }).join("") : "<div class='pgx-emptybox'><i>🚫</i><b>لا يوجد محظورون</b></div>";
    var bs = box.querySelectorAll("[data-unb2]");
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () { unblockUser(this.getAttribute("data-unb2")).then(renderBlockedPage); };
  }

  function openBlockedSheet() {
    var ids = S.blocked || [];
    openSheet("<h3>🚫 المحظورون (" + ids.length + ")</h3>" + (ids.length ? ids.map(function (id) {
      var u = resolveLiveUser(id);
      return "<div class='glass' style='display:flex;align-items:center;gap:10px;padding:10px;margin-bottom:8px'>" + avatarHTML(u, "sm") +
        "<b style='flex:1'>" + esc(u.name) + "</b><button class='btn sm ok' data-unb='" + esc(id) + "' type='button'>إلغاء الحظر</button></div>";
    }).join("") : "<div class='empty'>لا يوجد محظورون</div>"));
    var bs = $("sheet").querySelectorAll("[data-unb]");
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () {
      unblockUser(this.getAttribute("data-unb")).then(function () { openBlockedSheet(); });
    };
  }

  function privacySheet() {
    openSheet("<h3>🔒 خصوصية التطبيق</h3><div style='line-height:1.9;font-size:14px'>" +
      "<b>البيانات التي نحفظها:</b> الاسم والصورة والعمر والنبذة ومعرّف الحساب (ID) والبريد المرتبط بتسجيل الدخول، ورصيدك وهداياك ورسائلك داخل التطبيق.<br>" +
      "<b>المايكروفون:</b> يُستخدم فقط أثناء جلوسك على مقعد في غرفة صوتية، ولا يتم تسجيل صوتك أو حفظه.<br>" +
      "<b>ظهورك للآخرين:</b> يمكنك إخفاء نفسك من نتائج البحث من قسم الإعدادات.<br>" +
      "<b>الحظر:</b> يمكنك حظر أي مستخدم فلا يستطيع مراسلتك.<br>" +
      "<b>حذف البيانات:</b> للمساعدة في حذف حسابك تواصل مع إدارة التطبيق.</div>");
  }
  function aboutSheet() {
    openSheet("<h3>ℹ️ معلومات عن التطبيق</h3><div style='line-height:1.9;font-size:14px'>" +
      "<b>الاسم:</b> REAL VOICE<br>" +
      "<b>الإصدار:</b> v38<br>" +
      "<b>الوصف:</b> تطبيق غرف صوتية مباشرة للدردشة مع الأصدقاء، فيه مقاعد صوتية وهدايا ومحفظة وإطارات للصور وحقيبة خاصة بك.<br>" +
      "<b>الدعم:</b> للاستفسارات والمشاكل تواصل مع إدارة التطبيق.</div>");
  }
  function openSettingsSheet() {
    var st = S.settings || {};
    function sw(id, label, checked) { return "<label class='switchrow'><span>" + label + "</span><input type='checkbox' id='" + id + "'" + (checked ? " checked" : "") + "></label>"; }
    openSheet("<h3>⚙️ الإعدادات</h3><div class='actlist'><button id='st-edit' type='button'>✏️ تعديل الملف الشخصي</button></div>" +
      sw("st-notif", "الإشعارات", st.notif !== false) + sw("st-sound", "تنبيهات الإشعارات", st.sound !== false) +
      sw("st-hide", "إخفائي من نتائج البحث", !!st.hideFromSearch) +
      "<div class='actlist'><button class='danger' id='st-out' type='button'>تسجيل الخروج</button></div>");
    function bindSw(id, key) { $(id).onchange = function () { S.settings[key] = this.checked; save(); }; }
    bindSw("st-notif", "notif"); bindSw("st-sound", "sound"); bindSw("st-hide", "hideFromSearch");
    $("st-edit").onclick = editProfileSheet;
    $("st-out").onclick = function () { closeSheet(); signOutApp(); };
  }

  function editProfileSheet() {
    var me = S.me, photo = me.photo || "", cover = me.coverPhoto || "";
    openSheet("<h3>✏️ تعديل الملف الشخصي</h3>" +
      "<div style='display:flex;align-items:center;gap:14px;margin:6px 0'><div class='avatar lg' id='ep-av'></div>" +
      "<div style='display:flex;flex-direction:column;gap:6px'><label class='btn sm ghost' for='ep-photo' style='margin:0;cursor:pointer'>تغيير الصورة</label>" +
      "<label class='btn sm ghost' for='ep-cover' style='margin:0;cursor:pointer'>تغيير الغلاف</label></div></div>" +
      "<input id='ep-photo' type='file' accept='image/*' class='hidden'><input id='ep-cover' type='file' accept='image/*' class='hidden'>" +
      "<label>الاسم</label><input id='ep-name' maxlength='24'><label>نبذة</label><textarea id='ep-bio' rows='3' maxlength='140'></textarea>" +
      "<label>العمر</label><input id='ep-age' type='number' min='10' max='99'>" +
      "<label>الدولة 🌍</label><div class='ep-country'><div class='ep-flag' id='ep-flag'></div><select id='ep-country'>" +
      COUNTRIES.map(function (c) { return "<option value='" + c[0] + "'>" + flagEmoji(c[0]) + "  " + c[1] + "</option>"; }).join("") + "</select></div>" +
      "<button class='btn block' id='ep-save' type='button' style='margin-top:12px'>حفظ</button>");
    $("ep-country").value = me.country || "WW"; $("ep-flag").textContent = flagEmoji($("ep-country").value);
    $("ep-country").onchange = function () { $("ep-flag").textContent = flagEmoji(this.value); };
    $("ep-name").value = me.name || ""; $("ep-bio").value = me.bio || ""; $("ep-age").value = me.age || "";
    function paint() { setAvatarEl($("ep-av"), Object.assign({}, me, { photo: photo })); }
    paint();
    $("ep-photo").onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      readImageFileAsDataUrl(f, 256, 0.7).then(function (d) { photo = d; paint(); }).catch(function (e) { toast(e.message || "تعذر قراءة الصورة"); });
    };
    $("ep-cover").onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      readImageFileAsDataUrl(f, 640, 0.55).then(function (d) { cover = d; toast("تم اختيار الغلاف — اضغط حفظ"); }).catch(function (e) { toast(e.message || "تعذر قراءة الصورة"); });
    };
    $("ep-save").onclick = function () {
      var nm = clean($("ep-name").value || "").trim();
      if (!nm) { toast("اكتب اسمك أولاً"); return; }
      me.name = nm; me.bio = clean($("ep-bio").value || "").trim(); me.age = String($("ep-age").value || "").trim();
      me.photo = photo; me.coverPhoto = cover; me.country = $("ep-country").value || "WW";
      save(); closeSheet(); renderTop(); renderProfile(); toast("تم حفظ الملف الشخصي ✅");
    };
  }

  function renderProfileExtras() {
    if (!S || !S.me) return;
    var u = resolveLiveUser(S.me.id);
    var cov = $("pf-cover");
    if (cov) cov.style.backgroundImage = /^(https?:|data:image\/)/.test(String(u.coverPhoto || "")) ? 'url("' + u.coverPhoto + '")' : "";
    if ($("pf-wallet-coins")) $("pf-wallet-coins").textContent = fmtCoins(getTotalSpendableCoins());
    if ($("pf-lucky-reward-bal")) $("pf-lucky-reward-bal").textContent = fmtCoins(S.me.recipientRewardBalance || 0);

    var rg = u.receivedGifts && typeof u.receivedGifts === "object" ? u.receivedGifts : {}, maps = getGiftMaps(), total = 0;
    var items = Object.keys(rg).map(function (k) {
      var v = rg[k], isObj = v && typeof v === "object";
      var cnt = isObj ? Number(v.count || v.qty || v.n || 0) : Number(v || 0);
      var g = maps.byId[k] || maps.byEmoji[k] || (isObj ? v : null) || {};
      return { e: g.e || g.emoji || "🎁", n: g.n || g.name || "", image: g.image || "", c: cnt };
    }).filter(function (x) { return x.c > 0; });
    items.forEach(function (x) { total += x.c; });
    if ($("pf-gifts-total-badge")) $("pf-gifts-total-badge").textContent = total + " هدية";
    if ($("pf-gifts-grid")) $("pf-gifts-grid").innerHTML = items.length ? items.map(function (x) {
      return "<div class='gift-showcase-item'><span class='gift-showcase-qty'>×" + x.c + "</span><div class='gift-showcase-emoji'>" +
        (x.image ? "<img src='" + esc(x.image) + "' alt=''>" : esc(x.e)) + "</div><div class='gift-showcase-name'>" + esc(x.n) + "</div></div>";
    }).join("") : "<div class='gift-showcase-empty'>لم تستلم هدايا بعد</div>";

    var lg = u.receivedGiftLog && typeof u.receivedGiftLog === "object" ? u.receivedGiftLog : {};
    var rows = Object.keys(lg).map(function (k) { return lg[k]; }).filter(function (x) { return x && typeof x === "object"; })
      .sort(function (a, b) { return (b.t || 0) - (a.t || 0); }).slice(0, 15);
    if ($("pf-gift-senders")) $("pf-gift-senders").innerHTML = rows.length ? rows.map(function (x) {
      var nm = x.fromName || (x.from ? resolveLiveUser(x.from).name : "مستخدم");
      var gname = x.giftName || x.n || x.name || x.e || "هدية", c = Number(x.count || x.qty || 1);
      return "<div class='glass' style='padding:10px 12px;margin-bottom:8px'><b>" + esc(nm) + "</b> أرسل " + esc(gname) + (c > 1 ? " ×" + c : "") +
        (x.t ? "<div class='meta'>" + esc(dateTimeStr(x.t)) + "</div>" : "") + "</div>";
    }).join("") : "<div class='gift-showcase-empty'>لا يوجد سجل بعد</div>";
  }

  /* ===== صفحة البحث عن مستخدم (بالاسم أو ID) ===== */
  function ensureUserSearchPage() {
    if ($("us-page")) return;
    var st = document.createElement("style"); st.id = "us-style";
    st.textContent =
      "#us-page{position:fixed;inset:0;z-index:240;background:var(--bg,#070910);color:var(--text,#fff);display:none;flex-direction:column}" +
      "#us-page.open{display:flex}" +
      ".us-head{display:flex;align-items:center;gap:8px;padding:calc(10px + var(--safe-top,0px)) 12px 10px;background:var(--card,#11172a);border-bottom:1px solid var(--line,rgba(255,255,255,.08))}" +
      ".us-back{width:38px;height:38px;border-radius:50%;border:0;background:var(--card-2,#192034);color:inherit;font-size:18px;font-weight:800;flex:0 0 auto}" +
      ".us-head input{flex:1;min-width:0;height:40px;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.1));background:var(--card-2,#192034);color:inherit;padding:0 12px;font:inherit;font-size:14px}" +
      ".us-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 12px calc(20px + var(--safe-bot,0px))}" +
      ".us-hint{text-align:center;color:var(--muted,#9aa3b5);font-size:13px;padding:40px 12px;line-height:1.8}";
    document.head.appendChild(st);
    var pg = document.createElement("div"); pg.id = "us-page";
    pg.innerHTML = '<div class="us-head"><button class="us-back" id="us-back" type="button">\u2192</button>' +
      '<input id="us-input" type="search" placeholder="\u0627\u0628\u062d\u062b \u0628\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645 \u0623\u0648 \u0631\u0642\u0645 ID" autocomplete="off" /></div>' +
      '<div class="us-body" id="us-body"></div>';
    document.body.appendChild(pg);
    $("us-back").onclick = closeUserSearch;
    $("us-input").addEventListener("input", renderUserSearch);
  }
  function openUserSearch() {
    ensureUserSearchPage();
    $("us-page").classList.add("open");
    $("us-input").value = "";
    renderUserSearch();
    setTimeout(function () { try { $("us-input").focus(); } catch (e) { /* */ } }, 80);
  }
  function closeUserSearch() {
    var pg = $("us-page"); if (pg) pg.classList.remove("open");
    var inp = $("us-input"); if (inp) inp.blur();
  }
  function renderUserSearch() {
    var box = $("us-body"); if (!box || !S) return;
    var q = ($("us-input").value || "").trim().toLowerCase();
    if (!q) { box.innerHTML = '<div class="us-hint">\ud83d\udd0d \u0627\u0643\u062a\u0628 \u0627\u0633\u0645 \u0623\u064a \u0645\u0633\u062a\u062e\u062f\u0645 \u0623\u0648 \u0631\u0642\u0645 \u0627\u0644\u0640 ID \u0644\u0644\u0628\u062d\u062b \u0639\u0646\u0647</div>'; return; }
    var ids = Object.keys(cloud.usersMap || {}).filter(function (k) {
      if (k === S.me.id || isBlockedEitherWay(k)) return false;
      var u = cloud.usersMap[k] || {};
      if (u.hideFromSearch) return false;
      var sid = String(u.specialId || "");
      return String(u.name || "").toLowerCase().indexOf(q) >= 0 || sid === q || (q.length >= 3 && /^\d+$/.test(q) && sid.indexOf(q) === 0);
    }).slice(0, 30);
    box.innerHTML = ids.length ? ids.map(function (id) { return personRow(id, "ID: " + esc(resolveLiveUser(id).specialId || "\u2014")); }).join("") :
      '<div class="us-hint">\u0644\u0627 \u062a\u0648\u062c\u062f \u0646\u062a\u0627\u0626\u062c</div>';
    var rows = box.querySelectorAll("[data-user]");
    for (var i = 0; i < rows.length; i++) rows[i].onclick = function () { showUserSheet(this.getAttribute("data-user")); };
  }

  function dmPush(msg) {
    var id = UI.dmId;
    if (!id) return false;
    if (UI.isGuest || !cloud.on || !cloud.db) { toast("الرسائل الخاصة تتطلب حساباً مسجلاً"); return false; }
    if (isBlockedEitherWay(id) || !isFriendWith(id)) { toast("لا يمكن إرسال رسالة"); return false; }
    if (!allowActionRateLimit()) return false;
    var m = Object.assign({ from: S.me.id, to: id, status: "sent", read: false, t: now() }, msg);
    cloud.db.ref("dms/" + dmThreadId(S.me.id, id)).push(m).catch(function () { toast("تعذر الإرسال"); });
    cloud.db.ref("userDms/" + S.me.id + "/" + id).set(true).catch(function () { /* */ });
    cloud.db.ref("userDms/" + id + "/" + S.me.id).set(true).catch(function () { /* */ });
    return true;
  }
  function sendDMImage(file) {
    if (!file) return;
    readImageFileAsDataUrl(file, 520, 0.6).then(function (d) { dmPush({ text: "📷", img: d }); })
      .catch(function (e) { toast(e && e.message ? e.message : "تعذر قراءة الصورة"); });
  }

  function musicRoom() { return getRoom(UI.roomId || UI.floatingRoomId); }
  function musicToggle() {
    var r = musicRoom(); if (!r || !r.music || !r.music.url) return;
    if (!canControlRoomMusic(r)) { toast("للمشرفين فقط"); return; }
    var m = r.music;
    setRoomMusicRemote(r.id, { url: m.url, title: m.title || "", artist: m.artist || "", playing: !m.playing, positionSec: computeMusicPositionSec(m), updatedAt: now() });
  }
  function musicSkip() {
    var r = musicRoom(); if (!r || !r.music || !r.music.url) return;
    if (!canControlRoomMusic(r)) { toast("للمشرفين فقط"); return; }
    var pl = Array.isArray(r.playlist) && r.playlist.length ? r.playlist : DEFAULT_TRACKS;
    var idx = pl.findIndex(function (t) { return t.url === r.music.url; });
    var nx = pl[(idx + 1) % pl.length];
    setRoomMusicRemote(r.id, { url: nx.url, title: nx.title, artist: nx.artist || "", playing: true, positionSec: 0, updatedAt: now() });
  }

  function initSwUpdate() {
    if (!("serviceWorker" in navigator)) return;
    var hadController = !!navigator.serviceWorker.controller;
    function show(w) { waitingServiceWorker = w; var b = $("update-app-bar"); if (b) b.classList.remove("hidden"); }
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg) return;
      if (reg.waiting) show(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var nw = reg.installing; if (!nw) return;
        nw.addEventListener("statechange", function () {
          if (nw.state === "installed" && navigator.serviceWorker.controller) show(nw);
        });
      });
    }).catch(function () { /* */ });
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!hadController || global.__rvReloading) return;
      global.__rvReloading = true; location.reload();
    });
  }

  function wireExtras() {
    on("notif-btn", openNotifs);
    on("pf-settings-btn", function () { openPgx("settings"); });
    on("ps-edit", function () { editProfileSheet(); });
    on("ps-privacy", function () { privacySheet(); });
    on("ps-about", function () { aboutSheet(); });
    on("ps-out", function () { signOutApp(); });
    [["ps-notif", "notif"], ["ps-sound", "sound"]].forEach(function (p) {
      on(p[0], function () { S.settings = S.settings || {}; S.settings[p[1]] = this.checked; save(); }, "change");
    });
    on("ps-hide", function () { S.settings = S.settings || {}; S.settings.hideFromSearch = this.checked; save(); }, "change");
    on("pf-vip-btn", openVipSheet); on("pf-vip-row", openVipSheet);
    on("ps-edit-row", function () { var b = $("ps-edit"); if (b) b.click(); });
    on("pf-set-row", function () { openPgx("settings"); });
    (function () {
      var tiles = document.querySelectorAll("[data-pfgo]");
      for (var i = 0; i < tiles.length; i++) tiles[i].onclick = function () { openPgx(this.getAttribute("data-pfgo")); };
      on("pgx-back", closePgx); on("pgx-bag-card", function () { openPgx("bag"); });
      var cats = document.querySelectorAll(".pgx-cat");
      for (var j = 0; j < cats.length; j++) cats[j].onclick = function () { openPgx("cat:" + this.getAttribute("data-cat")); };
    })();
    on("pf-blocked-btn", function () { openPgx("blocked"); });
    on("pf-copy-id", function () {
      try { navigator.clipboard.writeText(String(resolveLiveUser(S.me.id).specialId || "")); toast("تم نسخ الـ ID"); } catch (e) { toast("تعذر النسخ"); }
    });
    [["pf-stat-followers-btn", "followers"], ["pf-stat-following-btn", "following"], ["pf-stat-friends-btn", "friends"]].forEach(function (p) {
      on(p[0], function () { openPgx(p[1]); });
    });
    on("mmini-toggle", musicToggle);
    on("mmini-skip", musicSkip);
    on("mmini-open", function () { if (global.__rvOpenMusic) global.__rvOpenMusic(); });
    on("chat-photo", function () { var i = $("chat-img-input"); if (i) i.click(); });
    on("chat-img-input", function () { var f = this.files && this.files[0]; sendDMImage(f); this.value = ""; }, "change");
    on("chat-emoji", function () {
      var E = "😀😂😍🥰😎🤩😢😡👍👏🙏🔥💖🎉🌹💎👑🎧🎤".match(/./gu) || [];
      openSheet("<h3>😀 إيموجي</h3><div class='emojigrid'>" + E.map(function (x) { return "<button type='button' data-e='" + x + "'>" + x + "</button>"; }).join("") + "</div>");
      var b = $("sheet").querySelectorAll("[data-e]");
      for (var i = 0; i < b.length; i++) b[i].onclick = function () { $("chat-input").value += this.getAttribute("data-e"); closeSheet(); $("chat-input").focus(); };
    });
    on("chat-msgs", function (e) {
      var b = e.target.closest && e.target.closest("[data-join]"); if (!b) return;
      var rid = b.getAttribute("data-join"); closeDM(); openRoom(rid);
    });
  }

  /* =====================================================================
     YouTube watch-party: شاشة فوق + 10 مقاعد تحت، والكل يشوف نفس الفيديو
     الحالة بتتخزن في Firebase: rooms/{id}/yt = {on, videoId, playing, positionSec, updatedAt, by}
     المالك/المشرفين بس هما اللي بيتحكموا، وباقي الناس بيتابعوا تلقائي.
     ===================================================================== */
  var YT_SEATS = 10;
  var yt = { player: null, ready: false, apiLoading: false, cbs: [], videoId: "", roomId: "", offset: 0, offsetBound: false, timer: null, stuck: 0, dragging: false, localMuted: false };

  function ytNow() { return Date.now() + (yt.offset || 0); }
  function ytBindOffset() {
    if (yt.offsetBound || !cloud.db) return;
    yt.offsetBound = true;
    try { cloud.db.ref(".info/serverTimeOffset").on("value", function (s) { yt.offset = Number(s.val()) || 0; }); } catch (e) { /* */ }
  }
  function ytFmt(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function ytParse(input) {
    var s = String(input || "").trim(); if (!s) return null;
    var id = "", m;
    if (/^[\w-]{11}$/.test(s)) id = s;
    else {
      m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtube-nocookie\.com\/embed\/)([\w-]{11})/i);
      if (m) id = m[1];
    }
    if (!id) return null;
    var start = 0, tm = s.match(/[?&#](?:t|start)=([0-9hms]+)/i);
    if (tm) {
      var t = tm[1], h = t.match(/(\d+)h/i), mi = t.match(/(\d+)m/i), se = t.match(/(\d+)s/i);
      if (h || mi || se) start = (h ? +h[1] * 3600 : 0) + (mi ? +mi[1] * 60 : 0) + (se ? +se[1] : 0);
      else if (/^\d+$/.test(t)) start = +t;
    }
    return { id: id, start: start };
  }
  function ytTarget(st) {
    var base = Math.max(0, Number(st.positionSec) || 0);
    if (!st.playing) return base;
    var ref = Number(st.updatedAt) || ytNow();
    return base + Math.max(0, (ytNow() - ref) / 1000);
  }
  function ytCanControl(r) { return !!r && canControlRoomMusic(r); }

  /* ----- تعديل عدد المقاعد (مع إنزال اللي كان قاعد على مقعد هيتشال) ----- */
  function ytSeatsPatch(r, n) {
    var ups = {}, cur = (r.seats || []).length;
    ups["seatCount"] = n;
    for (var i = cur; i < n; i++) ups["seats/" + i] = { uid: null, locked: false, muted: false, vip: false };
    for (var j = n; j < cur; j++) {
      var s = r.seats[j];
      if (s && s.uid) ups["listeners/" + s.uid] = true;
      ups["seats/" + j] = null;
    }
    return ups;
  }
  function ytStart(r, videoId, startSec) {
    if (!r || !cloud.on || !cloud.db || UI.isGuest) return;
    var wasOn = !!(r.yt && r.yt.on);
    var ups = {}; /* عدد المايكات بيحدده المالك من شريط وضع الغرفة */
    ups["yt"] = { on: true, videoId: videoId, playing: true, positionSec: Math.max(0, Number(startSec) || 0), updatedAt: serverTs(), by: S.me.id };
    roomRef(r.id).update(ups).catch(function () { toast("تعذر تشغيل الفيديو — راجع قواعد Firebase"); });
    /* لو في موسيقى شغالة نوقفها عشان ما تتداخلش مع الفيديو */
    if (r.music && r.music.url && r.music.playing) setRoomMusicRemote(r.id, { url: "", title: "", artist: "", playing: false, positionSec: 0, updatedAt: now() });
  }
  function ytStop(r) {
    if (!r || !cloud.on || !cloud.db) return;
    var ups = {};
    ups["yt"] = null; ups["ytPrevSeatCount"] = null;
    roomRef(r.id).update(ups).catch(function () { toast("تعذر إغلاق وضع اليوتيوب"); });
  }
  function ytWrite(patch) {
    var r = getRoom(UI.roomId);
    if (!r || !r.yt || !ytCanControl(r) || !cloud.on || !cloud.db || UI.isGuest) return;
    var next = Object.assign({}, r.yt, patch);
    next.updatedAt = serverTs(); next.by = S.me.id;
    r.yt = Object.assign({}, next, { updatedAt: ytNow() });
    roomRef(r.id).child("yt").set(next).catch(function () { toast("تعذر تحديث الفيديو — راجع قواعد Firebase"); });
    ytApply(r.yt);
  }

  /* ----- مشغل يوتيوب ----- */
  function ytLoadApi(cb) {
    if (global.YT && global.YT.Player) { cb(); return; }
    yt.cbs.push(cb);
    if (yt.apiLoading) return;
    yt.apiLoading = true;
    var prev = global.onYouTubeIframeAPIReady;
    global.onYouTubeIframeAPIReady = function () {
      try { if (typeof prev === "function") prev(); } catch (e) { /* */ }
      var l = yt.cbs; yt.cbs = [];
      l.forEach(function (f) { try { f(); } catch (e) { /* */ } });
    };
    var sc = document.createElement("script");
    sc.src = "https://www.youtube.com/iframe_api";
    sc.onerror = function () { yt.apiLoading = false; toast("تعذر تحميل مشغل يوتيوب — تأكد من الإنترنت"); };
    document.head.appendChild(sc);
  }
  function ytCreate(videoId, startSec, autoplay) {
    var host = $("yt-player-host"); if (!host) return;
    host.innerHTML = '<div id="yt-player"></div>';
    yt.ready = false; yt.videoId = videoId; yt.player = null;
    ytLoadApi(function () {
      if (yt.videoId !== videoId || !$("yt-player")) return;
      var vars = { controls: 0, disablekb: 1, rel: 0, modestbranding: 1, playsinline: 1, fs: 0, iv_load_policy: 3, start: Math.floor(startSec || 0), autoplay: autoplay ? 1 : 0 };
      if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
      yt.player = new global.YT.Player("yt-player", {
        width: "100%", height: "100%", videoId: videoId, playerVars: vars,
        events: {
          onReady: function () {
            yt.ready = true;
            var r = getRoom(yt.roomId);
            if (r && r.yt) ytApply(r.yt);
          },
          onStateChange: function (e) {
            var r = getRoom(yt.roomId);
            if (e && e.data === 0 && r && r.yt && r.yt.playing && ytCanControl(r)) {
              var d = 0; try { d = yt.player.getDuration() || 0; } catch (x) { /* */ }
              ytWrite({ playing: false, positionSec: d });
            }
            ytRefreshUi();
          },
          onError: function () {
            var r = getRoom(yt.roomId);
            toast(ytCanControl(r) ? "الفيديو ده مش بيسمح بالتشغيل داخل التطبيقات — جرّب فيديو تاني" : "تعذر تشغيل الفيديو");
          }
        }
      });
    });
  }
  function ytApplyMute() {
    if (!yt.player || !yt.ready) return;
    try {
      var m = !!(UI.roomSpeakerMuted || yt.localMuted);
      if (m && !yt.player.isMuted()) yt.player.mute();
      else if (!m && yt.player.isMuted()) yt.player.unMute();
    } catch (e) { /* */ }
    var b = $("yt-mute"); if (b) b.textContent = (UI.roomSpeakerMuted || yt.localMuted) ? "🔇" : "🔊";
  }
  function ytApply(st) {
    if (!st || !yt.player || !yt.ready) return;
    var target = ytTarget(st), cur = 0, ps = -1, dur = 0;
    try { cur = yt.player.getCurrentTime() || 0; ps = yt.player.getPlayerState(); dur = yt.player.getDuration() || 0; } catch (e) { return; }
    var ended = ps === 0 && dur && target >= dur - 1.5;
    if (!ended && (Math.abs(cur - target) > 2.5 || (!st.playing && Math.abs(cur - target) > 0.8))) { try { yt.player.seekTo(target, true); } catch (e) { /* */ } }
    if (st.playing) { if (!ended && ps !== 1 && ps !== 3) { try { yt.player.playVideo(); } catch (e) { /* */ } } }
    else if (ps === 1 || ps === 3) { try { yt.player.pauseVideo(); } catch (e) { /* */ } }
    ytApplyMute();
  }
  function ytRefreshUi() {
    var r = getRoom(yt.roomId); if (!r || !r.yt || !yt.player || !yt.ready) return;
    var cur = 0, dur = 0, ps = -1;
    try { cur = yt.player.getCurrentTime() || 0; dur = yt.player.getDuration() || 0; ps = yt.player.getPlayerState(); } catch (e) { return; }
    var seek = $("yt-seek");
    if (seek && !yt.dragging) seek.value = dur ? String(Math.round(cur / dur * 1000)) : "0";
    var tm = $("yt-time"); if (tm) tm.textContent = ytFmt(cur) + (dur ? " / " + ytFmt(dur) : "");
    var pl = $("yt-play"); if (pl) pl.textContent = r.yt.playing ? "⏸️" : "▶️";
    /* لو المتصفح منع التشغيل التلقائي نطلّع زر "اضغط للتشغيل" */
    if (r.yt.playing && ps !== 1 && ps !== 3 && ps !== 0) yt.stuck++; else yt.stuck = 0;
    var tap = $("yt-tap"); if (tap) tap.classList.toggle("hidden", yt.stuck < 3);
  }
  function ytTick() {
    var r = getRoom(yt.roomId);
    if (!r || !r.yt || UI.roomId !== r.id) { ytDestroy(); return; }
    if (yt.ready) { ytApply(r.yt); ytRefreshUi(); }
  }
  function ytDestroy() {
    if (yt.timer) { clearInterval(yt.timer); yt.timer = null; }
    if (yt.player) { try { yt.player.destroy(); } catch (e) { /* */ } }
    yt.player = null; yt.ready = false; yt.videoId = ""; yt.roomId = ""; yt.stuck = 0;
    var host = $("yt-player-host"); if (host) host.innerHTML = "";
    var tap = $("yt-tap"); if (tap) tap.classList.add("hidden");
  }
  function ytSync(r) {
    var st = r && r.yt;
    if (!st || !st.on || !st.videoId || UI.roomId !== r.id) { if (yt.player || yt.videoId) ytDestroy(); return; }
    ytBindOffset();
    if (yt.roomId !== r.id) { ytDestroy(); yt.roomId = r.id; }
    if (!yt.videoId) {
      ytCreate(st.videoId, ytTarget(st), st.playing);
    } else if (yt.videoId !== st.videoId) {
      yt.videoId = st.videoId; yt.stuck = 0;
      if (yt.player && yt.ready) {
        try { (st.playing ? yt.player.loadVideoById : yt.player.cueVideoById).call(yt.player, { videoId: st.videoId, startSeconds: ytTarget(st) }); } catch (e) { /* */ }
      } else { ytCreate(st.videoId, ytTarget(st), st.playing); }
    } else ytApply(st);
    if (!yt.timer) yt.timer = setInterval(ytTick, 1000);
  }
  function renderYtStage(r) {
    try { renderRoomModeBar(r); } catch (e) { /* */ }
    var stage = $("yt-stage"); if (!stage) return;
    var on = !!(r && r.yt && r.yt.on && r.yt.videoId);
    stage.classList.toggle("hidden", !on);
    var grid = $("room-seats"); if (grid) grid.classList.toggle("yt-mode", on);
    if (!on) { if (yt.player || yt.videoId) ytDestroy(); return; }
    var ctl = ytCanControl(r);
    ["yt-play", "yt-back", "yt-fwd", "yt-change", "yt-close"].forEach(function (id) { var b = $(id); if (b) b.classList.toggle("hidden", !ctl); });
    var sk = $("yt-seek"); if (sk) sk.disabled = !ctl;
    ytSync(r);
  }


  /* ===================================================================
   * شريط وضع الغرفة: غرفة عادية ⇄ يوتيوب + عدد المايكات (5 / 10 / 20) للمالك
   * + تصغير البروفايلات في الغرفة، وفي وضع اليوتيوب المايكات تصغر والشات يبان
   * =================================================================== */
  var RM_COUNTS = [5, 10, 20];
  function ensureRoomModeStyle() {
    if ($("rv-rm-style")) return;
    var st = document.createElement("style"); st.id = "rv-rm-style";
    st.textContent =
      /* بروفايلات أصغر */
      "#room-view #room-seats{--A:clamp(52px,15.5vw,66px)}" +
      "#room-view #room-seats[data-n=\"3\"],#room-view #room-seats[data-n=\"6\"],#room-view #room-seats[data-n=\"9\"]{--A:clamp(66px,20vw,84px)}" +
      "#room-view #room-seats[data-n=\"4\"],#room-view #room-seats[data-n=\"8\"],#room-view #room-seats[data-n=\"12\"]{--A:clamp(56px,17vw,72px)}" +
      "#room-view #room-seats[data-n=\"5\"],#room-view #room-seats[data-n=\"10\"],#room-view #room-seats[data-n=\"20\"]{grid-template-columns:repeat(5,minmax(0,1fr))!important}" +
      "#room-view #room-seats[data-n=\"5\"]{--A:clamp(54px,16.5vw,68px)}" +
      "#room-view #room-seats[data-n=\"20\"]{--A:clamp(46px,14vw,58px)}" +
      "#room-view #room-seats{padding:8px 8px 2px!important;gap:4px 2px!important}" +
      "#room-view .room-top-thumb{width:44px!important;height:44px!important;flex:0 0 44px!important}" +
      /* وضع اليوتيوب: مايكات صغيرة + الشات يبان */
      "#room-view #room-seats.yt-mode{--A:clamp(40px,12vw,52px);grid-template-columns:repeat(5,minmax(0,1fr))!important;padding:4px 6px 0!important;gap:2px 2px!important}" +
      "#room-view #room-seats.yt-mode[data-n=\"20\"]{--A:clamp(36px,10.5vw,46px);grid-template-columns:repeat(7,minmax(0,1fr))!important}" +
      "#room-view:has(#room-seats.yt-mode) #room-chat{flex:1 1 110px!important;min-height:110px!important}" +
      /* الشريط */
      "#room-view > #room-mode-bar{order:2;display:flex;align-items:center;justify-content:space-between;gap:6px;margin:4px 10px 0;padding:4px 6px;border-radius:14px;background:rgba(120,80,230,.16);border:1px solid rgba(168,125,255,.4);direction:rtl;flex:0 0 auto}" +
      "#room-mode-bar .rmb-seg,#room-mode-bar .rmb-cnt{display:flex;align-items:center;gap:4px}" +
      "#room-mode-bar button{border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.1);color:#fff;font-family:inherit;font-weight:800;font-size:11.5px;padding:5px 9px;border-radius:99px;white-space:nowrap}" +
      "#room-mode-bar button.on{background:linear-gradient(135deg,#7c3aed,#db2777);border-color:transparent;box-shadow:0 0 10px rgba(168,85,247,.6)}" +
      "#room-mode-bar .rmb-cnt{direction:ltr}#room-mode-bar .rmb-cnt span{font-size:13px}" +
      "#room-mode-bar .rmb-cnt button{padding:5px 8px;min-width:30px}";
    document.head.appendChild(st);
  }
  function renderRoomModeBar(r) {
    ensureRoomModeStyle();
    var grid = $("room-seats"); if (!grid || !grid.parentNode) return;
    var bar = $("room-mode-bar");
    var isOwner = !!(r && S && S.me && r.owner === S.me.id), canMode = !!r && ytCanControl(r);
    if (!r || (!canMode && !isOwner)) { if (bar) bar.style.display = "none"; return; }
    if (!bar) {
      bar = document.createElement("div"); bar.id = "room-mode-bar";
      grid.parentNode.insertBefore(bar, grid);
      bar.addEventListener("click", function (e) {
        var b = e.target.closest ? e.target.closest("button") : null; if (!b) return;
        var room = getRoom(UI.roomId); if (!room) return;
        var mode = b.getAttribute("data-rm"), cnt = b.getAttribute("data-cnt");
        if (mode === "normal") { if (room.yt && room.yt.on) ytStop(room); else toast("الغرفة عادية بالفعل"); }
        else if (mode === "yt") openYtSheet();
        else if (cnt) setRoomSeatCount(room, Number(cnt));
      });
    }
    bar.style.display = "flex";
    var on = !!(r.yt && r.yt.on), n = (r.seats || []).length;
    var h = canMode
      ? '<div class="rmb-seg"><button type="button" data-rm="normal" class="' + (on ? "" : "on") + '">🎙️ غرفة عادية</button><button type="button" data-rm="yt" class="' + (on ? "on" : "") + '">▶️ يوتيوب</button></div>'
      : '<div></div>';
    if (isOwner) h += '<div class="rmb-cnt"><span>🎤</span>' + RM_COUNTS.map(function (c) { return '<button type="button" data-cnt="' + c + '" class="' + (c === n ? "on" : "") + '">' + c + '</button>'; }).join("") + '</div>';
    if (bar.getAttribute("data-sig") !== h) { bar.innerHTML = h; bar.setAttribute("data-sig", h); }
  }
  function setRoomSeatCount(r, n) {
    if (!r || !cloud.on || !cloud.db || UI.isGuest || !S.me || r.owner !== S.me.id) { toast("تغيير عدد المايكات لمالك الغرفة فقط"); return; }
    var cur = (r.seats || []).length; if (cur === n) return;
    var kicked = 0; for (var j = n; j < cur; j++) if (r.seats[j] && r.seats[j].uid) kicked++;
    if (kicked && !global.confirm("تقليل المايكات هينزّل " + kicked + " من على المقاعد. متأكد؟")) return;
    roomRef(r.id).update(ytSeatsPatch(r, n)).then(function () { toast("🎤 عدد المايكات بقى " + n); }).catch(function () { toast("تعذر تغيير عدد المايكات — راجع قواعد Firebase"); });
  }

  function openYtSheet() {
    var r = getRoom(UI.roomId); if (!r) return;
    if (!ytCanControl(r)) { toast(r.yt && r.yt.on ? "التحكم في الفيديو للمالك والمشرفين فقط" : "تشغيل اليوتيوب للمالك والمشرفين فقط"); return; }
    var on = !!(r.yt && r.yt.on);
    openSheet("<h3><img src='data:image/webp;base64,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' alt='' style='width:26px;height:auto;vertical-align:middle;margin-inline-end:6px'>يوتيوب</h3><div class='actlist'>" +
      "<input id='yt-url' type='text' dir='ltr' autocomplete='off' autocapitalize='off' placeholder='الصق رابط الفيديو هنا' style='width:100%;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:inherit;font-size:14px;font-family:inherit' />" +
      "<button id='yt-go' type='button'>▶️ " + (on ? "تغيير الفيديو" : "تشغيل في الغرفة") + "</button>" +
      (on ? "<button class='danger' id='yt-off' type='button'>✖ إغلاق وضع اليوتيوب</button>" : "") + "</div>");
    $("yt-go").onclick = function () {
      var p = ytParse($("yt-url").value);
      if (!p) { toast("الرابط ده مش رابط يوتيوب صحيح"); return; }
      closeSheet(); ytStart(getRoom(r.id) || r, p.id, p.start);
    };
    if ($("yt-off")) $("yt-off").onclick = function () { closeSheet(); ytStop(getRoom(r.id) || r); };
  }
  function bindYtControls() {
    on("room-yt", openYtSheet);
    on("yt-change", openYtSheet);
    on("yt-close", function () { var r = getRoom(UI.roomId); if (r && ytCanControl(r)) ytStop(r); });
    on("yt-play", function () {
      var r = getRoom(UI.roomId); if (!r || !r.yt || !ytCanControl(r)) return;
      var cur = 0; try { cur = yt.player ? yt.player.getCurrentTime() : ytTarget(r.yt); } catch (e) { cur = ytTarget(r.yt); }
      ytWrite({ playing: !r.yt.playing, positionSec: cur });
    });
    function jump(d) {
      var r = getRoom(UI.roomId); if (!r || !r.yt || !ytCanControl(r)) return;
      ytWrite({ positionSec: Math.max(0, ytTarget(r.yt) + d), playing: !!r.yt.playing });
    }
    on("yt-back", function () { jump(-10); });
    on("yt-fwd", function () { jump(10); });
    on("yt-seek", function () { yt.dragging = true; }, "input");
    on("yt-seek", function () {
      yt.dragging = false;
      var r = getRoom(UI.roomId); if (!r || !r.yt || !ytCanControl(r) || !yt.player) return;
      var dur = 0; try { dur = yt.player.getDuration() || 0; } catch (e) { /* */ }
      if (dur) ytWrite({ positionSec: Number($("yt-seek").value) / 1000 * dur, playing: !!r.yt.playing });
    }, "change");
    on("yt-mute", function () { yt.localMuted = !yt.localMuted; ytApplyMute(); });
    on("yt-tap", function () {
      var r = getRoom(UI.roomId); yt.stuck = 0; this.classList.add("hidden");
      if (!r || !r.yt || !yt.player) return;
      try { yt.player.seekTo(ytTarget(r.yt), true); yt.player.playVideo(); } catch (e) { /* */ }
    });
  }


  /* ===== بقاء الغرفة والمقعد عند الخروج لتطبيق تاني + منع انطفاء الشاشة ===== */
  (function () {
    var KEY = "rv_last_room_v1", wl = null, wantSeat = -1, lastResume = 0, hooked = false, bootTried = false;
    function inRoomId() { return UI.roomId || UI.floatingRoomId || ""; }
    function save() {
      try {
        var id = inRoomId(); if (!id || !S || !S.me) return;
        var r = getRoom(id), idx = r ? seatIndexOf(r, S.me.id) : -1;
        if (idx >= 0) wantSeat = idx;
        localStorage.setItem(KEY, JSON.stringify({ id: id, uid: S.me.id, seat: wantSeat, t: Date.now() }));
      } catch (e) { /* */ }
    }
    function clearSaved() { wantSeat = -1; try { localStorage.removeItem(KEY); } catch (e) { /* */ } }
    var _lr = leaveRoom; leaveRoom = function (full) { if (full) clearSaved(); return _lr.apply(this, arguments); };
    var _ls = leaveSeat; leaveSeat = function () { wantSeat = -1; return _ls.apply(this, arguments); };

    async function keepAwake() {
      try {
        if (!inRoomId() || !navigator.wakeLock || document.hidden) return;
        if (wl && !wl.released) return;
        wl = await navigator.wakeLock.request("screen");
        wl.addEventListener("release", function () { wl = null; });
      } catch (e) { /* */ }
    }
    function reclaim(id) {
      var r = getRoom(id); if (!r || !S.me || !cloud.on || !cloud.db) return Promise.resolve();
      var me = S.me.id, cur = seatIndexOf(r, me), idx = wantSeat;
      try {
        if (cur >= 0) { roomRef(id).child("seats/" + cur + "/uid").onDisconnect().set(null); return Promise.resolve(); }
        var lr = roomRef(id).child("listeners/" + me); lr.set(true); lr.onDisconnect().remove();
      } catch (e) { /* */ }
      if (idx < 0) return Promise.resolve();
      var s = r.seats && r.seats[idx]; if (!s || s.uid || s.locked) return Promise.resolve();
      var ref = roomRef(id).child("seats/" + idx + "/uid");
      return ref.transaction(function (c) { return c == null ? me : undefined; }).then(function (res) {
        if (res && res.committed) {
          ref.onDisconnect().set(null);
          roomRef(id).child("listeners/" + me).remove().catch(function () { /* */ });
          syncMicHardwareState();
        }
      }).catch(function () { /* */ });
    }
    async function resume() {
      var t = Date.now(); if (t - lastResume < 1500) return; lastResume = t;
      try { if (cloud.db) cloud.db.goOnline(); } catch (e) { /* */ }
      keepAwake();
      var id = inRoomId(); if (!id || !S || !S.me) return;
      try { await reclaim(id); } catch (e) { /* */ }
      try {
        if (voice.client && voice.client.connectionState !== "CONNECTED" && voice.client.connectionState !== "CONNECTING" && !voice.joining) joinVoiceChannel(id, "publisher");
        resumeAllRemoteAudioTracks(); syncMicHardwareState();
      } catch (e) { /* */ }
    }
    document.addEventListener("visibilitychange", function () { if (document.hidden) save(); else setTimeout(resume, 400); });
    global.addEventListener("pagehide", save);
    global.addEventListener("online", function () { setTimeout(resume, 600); });
    try {
      var A = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.App;
      if (A && A.addListener) A.addListener("appStateChange", function (st) { if (st && st.isActive) setTimeout(resume, 400); else save(); });
    } catch (e) { /* */ }

    /* فتح الغرفة تلقائيًا بعد ما التطبيق يتقفل ويتفتح من جديد */
    function tryAutoRejoin() {
      if (bootTried) return true;
      if (!S || !S.me || !S.me.id || !UI.roomsSynced) return false;
      bootTried = true;
      var d = null; try { d = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { /* */ }
      if (!d || d.uid !== S.me.id || Date.now() - Number(d.t || 0) > 30 * 60 * 1000) { clearSaved(); return true; }
      var r = getRoom(d.id); if (!r || UI.roomId || UI.floatingRoomId) return true;
      if (r.passcode && !isRoomModOrOwner(r, S.me.id)) return true;
      wantSeat = Number(d.seat); if (!(wantSeat >= 0)) wantSeat = -1;
      openRoom(d.id).then(function () { setTimeout(function () { reclaim(d.id); }, 1200); }).catch(function () { /* */ });
      return true;
    }
    setInterval(function () {
      if (!hooked && cloud.on && cloud.db) {
        hooked = true;
        var first = true;
        cloud.db.ref(".info/connected").on("value", function (snap) { if (snap.val() === true) { if (first) first = false; else setTimeout(resume, 500); } });
      }
      if (!bootTried) tryAutoRejoin();
      if (inRoomId()) { save(); keepAwake(); }
    }, 4000);
  })();

  /* الشاشة لا تبدأ إلا بعد تعريف كل المتغيرات والدوال أعلاه */
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  global.__RV_SCRIPT_END = true;

})(typeof window !== "undefined" ? window : globalThis);
