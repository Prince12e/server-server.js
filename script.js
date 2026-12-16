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
  /* ===== 🛡️ لوحة السوبر أدمن: إرسال إطار / دخولية بالـ ID + تفعيل شارة BD ===== */
  async function openSuperAdminPanel() {
    var old = $("sa-sheet"); if (old) old.remove();
    var o = document.createElement("div"); o.id = "sa-sheet";
    o.style.cssText = "position:fixed;inset:0;z-index:9998;background:#1a1a24;display:flex;justify-content:center";
    var inp = "width:100%;padding:12px;border-radius:12px;border:1px solid #444;background:#111;color:#fff;box-sizing:border-box";
    var tabCss = "flex:1;padding:10px 4px;border:0;border-radius:10px;font-weight:800;font-size:14px;";
    o.innerHTML = '<div style="width:100%;max-width:480px;height:100%;overflow:auto;box-sizing:border-box;color:#fff;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px calc(env(safe-area-inset-bottom,0px) + 16px);direction:rtl;font-family:inherit">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">' + (S.me.isSuperAdmin ? "🛡️ سوبر أدمن" : "🏪 متجر BD") + '</b><button id="sa-x" type="button" style="background:none;border:0;color:#fff;font-size:22px">✕</button></div>' +
      '<input id="sa-to" inputmode="numeric" placeholder="ID المستخدم" style="' + inp + ';margin:12px 0 8px">' +
      '<div id="sa-who" style="min-height:20px;font-size:13px;opacity:.85;margin-bottom:10px"></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:12px"><button id="sa-t-frame" type="button" style="' + tabCss + '">🖼️ متجر الإطارات</button><button id="sa-t-ent" type="button" style="' + tabCss + '">🚗 متجر الدخوليات</button><button id="sa-t-bd" type="button" style="' + tabCss + '">متجر BD</button></div>' +
      '<div id="sa-body"><div style="opacity:.7;text-align:center;padding:14px">جاري التحميل...</div></div></div>';
    document.body.appendChild(o);
    var close = function () { o.remove(); };
    $("sa-x").onclick = close;

    var me = await callEconomyApi("superadmin/me", {});
    if (!me.ok) { toast(me.error || "تعذر تحميل لوحة السوبر أدمن"); close(); return; }

    var tab = "frame", picked = "", whoBd = null;
    if (!S.me.isSuperAdmin) $("sa-t-bd").style.display = "none";
    function paintTabs() {
      [["frame", "sa-t-frame"], ["ent", "sa-t-ent"], ["bd", "sa-t-bd"]].forEach(function (t) {
        var b = $(t[1]); b.style.background = tab === t[0] ? "#f5b700" : "#2a2a38"; b.style.color = tab === t[0] ? "#222" : "#fff";
      });
    }
    function gridHtml(list, empty) {
      if (!list.length) return '<div style="opacity:.6;text-align:center;padding:14px">' + empty + '</div>';
      return '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' + list.map(function (it) {
        var on = picked === it.id;
        return '<button type="button" data-pick="' + esc(it.id) + '" style="border:2px solid ' + (on ? "#f5b700" : "#333") + ';background:#111;border-radius:12px;padding:6px;color:#fff;display:flex;flex-direction:column;align-items:center;gap:4px">' +
          '<img src="' + esc(it.imageUrl) + '" alt="" style="width:100%;height:95px;object-fit:contain"><span style="font-size:11px;line-height:1.2;word-break:break-word">' + esc(it.name) + '</span><span style="font-size:10px;opacity:.65">' + (Number(it.days) > 0 ? esc(String(it.days)) + " يوم" : "دائم") + '</span></button>';
      }).join("") + '</div>';
    }
    function paint() {
      paintTabs();
      var box = $("sa-body");
      if (tab === "bd") {
        box.innerHTML = '<div style="text-align:center;margin-bottom:10px;background:#111;border:2px solid #333;border-radius:12px;padding:10px">' + (me.bdFrame ? '<img src="' + esc(me.bdFrame.imageUrl) + '" alt="" style="width:100%;height:130px;object-fit:contain">' : '') + '<div>' + RVB.bd() + '</div><div style="font-size:11px;opacity:.65;margin-top:4px">شارة + إطار BD — ' + esc(String(me.bdDays || 15)) + ' يوم</div></div>' +
          '<div style="display:flex;gap:8px"><button id="sa-bd-on" type="button" style="flex:1;padding:13px;border:0;border-radius:12px;background:#f5b700;color:#222;font-weight:800;font-size:15px">تفعيل BD</button>' +
          '<button id="sa-bd-off" type="button" style="flex:1;padding:13px;border:0;border-radius:12px;background:#3a2a2a;color:#fff;font-weight:800;font-size:15px">إلغاء BD</button></div>' +
          '<div style="margin-top:14px;font-weight:700">فريقي (' + ((me.team || []).length) + ')</div>' +
          '<div style="font-size:13px">' + ((me.team || []).map(function (m) { return '<div style="padding:7px 0;border-bottom:1px solid #333">' + esc(m.name || "مستخدم") + ' — ' + esc(m.specialId || "") + '</div>'; }).join("") || '<div style="opacity:.6;padding:6px 0">مفيش BD في فريقك لسه</div>') + '</div>';
        $("sa-bd-on").onclick = function () { setBd(true); };
        $("sa-bd-off").onclick = function () { setBd(false); };
        return;
      }
      var list = tab === "frame" ? me.frames : me.entrances;
      box.innerHTML = gridHtml(list || [], tab === "frame" ? "متجر الإطارات فاضي — اطلبها من الإدارة" : "متجر الدخوليات فاضي — اطلبها من الإدارة") +
        '<button id="sa-send" type="button" style="position:sticky;bottom:0;width:100%;margin-top:12px;padding:13px;border:0;border-radius:12px;background:#f5b700;color:#222;font-weight:800;font-size:16px">' + (tab === "frame" ? "إرسال الإطار" : "إرسال الدخولية") + '</button>';
      var items = box.querySelectorAll("[data-pick]");
      for (var i = 0; i < items.length; i++) items[i].onclick = function () { picked = this.getAttribute("data-pick"); paint(); };
      $("sa-send").onclick = send;
    }
    $("sa-t-frame").onclick = function () { tab = "frame"; picked = ""; paint(); };
    $("sa-t-ent").onclick = function () { tab = "ent"; picked = ""; paint(); };
    $("sa-t-bd").onclick = function () { tab = "bd"; picked = ""; paint(); };

    var tmr = null;
    $("sa-to").oninput = function () {
      clearTimeout(tmr); $("sa-who").textContent = ""; whoBd = null;
      var v = this.value.trim(); if (v.length < 5) return;
      tmr = setTimeout(async function () {
        var r = await callEconomyApi("superadmin/lookup", { to: v });
        if (r.ok) { whoBd = !!r.user.bd; $("sa-who").textContent = "✅ " + (r.user.name || "مستخدم") + " — " + r.user.specialId + (whoBd ? " • BD مفعّل" : ""); }
        else $("sa-who").textContent = "❌ " + (r.error || "مش لاقيه");
      }, 400);
    };
    async function send() {
      var to = $("sa-to").value.trim();
      if (!to) { toast("اكتب ID المستخدم"); return; }
      if (!picked) { toast(tab === "frame" ? "اختار إطار" : "اختار دخولية"); return; }
      if (!global.confirm((tab === "frame" ? "إرسال الإطار إلى " : "إرسال الدخولية إلى ") + ($("sa-who").textContent || to) + " ؟")) return;
      var btn = $("sa-send"); btn.disabled = true;
      var r = await callEconomyApi(tab === "frame" ? "superadmin/sendFrame" : "superadmin/sendEntrance", tab === "frame" ? { to: to, frameId: picked } : { to: to, entranceId: picked });
      btn.disabled = false;
      if (!r.ok) { toast(r.error || "تعذر الإرسال"); return; }
      toast("تم الإرسال ✅");
    }
    async function setBd(active) {
      var to = $("sa-to").value.trim();
      if (!to) { toast("اكتب ID المستخدم"); return; }
      var r = await callEconomyApi("superadmin/setBD", { to: to, active: active });
      if (!r.ok) { toast(r.error || "تعذر التنفيذ"); return; }
      toast(active ? "تم تفعيل BD ✅" : "تم إلغاء BD");
      $("sa-to").oninput && $("sa-to").oninput.call($("sa-to"));
      var m2 = await callEconomyApi("superadmin/me", {}); if (m2.ok) { me = m2; paint(); }
    }
    paint();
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
  /* ===== 🎙️ إشعار "أنت على المايك" (خدمة أندرويد دايمة) — بيظهر طول ما انت قاعد على مقعد ويختفي لما تنزل أو تخرج ===== */
  var RVMN = { on: false, rid: "" };
  function rvMicNotifSync() {
    try {
      var C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
      var P = C.Plugins && C.Plugins.MicService; if (!P) return;
      var room = (S && S.me) ? getRoom(UI.roomId || UI.floatingRoomId) : null;
      var on = !!(room && seatIndexOf(room, S.me.id) >= 0);
      var rid = on ? room.id : "";
      if (on === RVMN.on && rid === RVMN.rid) return;
      RVMN.on = on; RVMN.rid = rid;
      if (on) P.start({ title: "\ud83c\udf99\ufe0f \u0623\u0646\u062a \u0639\u0644\u0649 \u0627\u0644\u0645\u0627\u064a\u0643", text: "\u063a\u0631\u0641\u0629 \u00ab" + String(room.name || "").slice(0, 40) + "\u00bb \u2014 \u0627\u0636\u063a\u0637 \u0644\u0644\u0631\u062c\u0648\u0639 \u0644\u0644\u063a\u0631\u0641\u0629" }).catch(function () { RVMN.on = false; RVMN.rid = ""; });
      else P.stop().catch(function () { /* */ });
    } catch (e) { /* */ }
  }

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
    } finally { micSyncBusy = false; rvMicNotifSync(); }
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
    try { await rvMusicHalt(); } catch (e) { /* */ }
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
      if (S.me.birth) updates["users/" + S.me.id + "/birth"] = String(S.me.birth);
      if (S.me.country) updates["users/" + S.me.id + "/country"] = String(S.me.country);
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
      fillObCountries();
      if ($("ob-birth")) { $("ob-birth").max = new Date().toISOString().slice(0, 10); $("ob-birth").value = (S && S.me && S.me.birth) || ""; }
      obAgeWarn();
      UI.onboardPhoto = (S && S.me && S.me.photo) || "";
      UI.onboardGender = (S && S.me && S.me.gender) || "\u0630\u0643\u0631";
      renderOnboardPreview();
      document.querySelectorAll(".gender-pill").forEach(function (p) {
        p.classList.toggle("active", p.getAttribute("data-gender") === UI.onboardGender);
      });
    }
  }

  function fillObCountries() {
    var sel = $("ob-country"); if (!sel) return;
    if (!sel.options.length) {
      sel.innerHTML = '<option value="">اختر البلد</option>' + COUNTRIES.filter(function (c) { return c[0] !== "WW"; }).map(function (c) { return '<option value="' + c[0] + '">' + flagEmoji(c[0]) + "  " + esc(c[1]) + "</option>"; }).join("");
    }
    var cur = (S && S.me && S.me.country && S.me.country !== "WW") ? S.me.country : "";
    if (!cur) { try { var m = String(navigator.language || "").match(/[-_]([A-Za-z]{2})$/); if (m) cur = m[1].toUpperCase(); } catch (e) { /* */ } }
    if (!cur || !COUNTRIES.some(function (c) { return c[0] === cur; })) cur = "EG";
    sel.value = cur;
  }
  function calcAgeFrom(ymd) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || "")); if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3], t = new Date();
    var age = t.getFullYear() - y; if (t.getMonth() + 1 < mo || (t.getMonth() + 1 === mo && t.getDate() < d)) age--;
    return (y < 1900 || age < 0) ? null : age;
  }
  function obAgeWarn() {
    var w = $("ob-age-warn"), b = $("ob-birth"); if (!w || !b) return;
    var a = calcAgeFrom(b.value); w.classList.toggle("hidden", !(a !== null && a < 18));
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

      /* مفيش إنشاء تلقائي: المستخدم الجديد لازم يعمل "إنشاء غرفة" بنفسه (اسم + صورة) */
      return null;
      /* eslint-disable no-unreachable */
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
      bans: bansArr, kicks: (r.kicks && typeof r.kicks === "object") ? r.kicks : {}, priv: !!r.priv, passcode: r.passcode || (existing && existing.passcode) || "",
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

    onDb("app", cloud.db.ref("bdBadges"), "value", function (bs) { cloud.bdBadges = bs.val() || {}; try { if (UI.page === "profile") renderProfile(); } catch (e) { /* */ } });
    onDb("app", cloud.db.ref("agentBadges"), "value", function (bs) { cloud.agentBadges = bs.val() || {}; try { if (UI.page === "profile") renderProfile(); } catch (e) { /* */ } });
    onDb("app", cloud.db.ref("app_settings/badgeTypes"), "value", function (bs) { cloud.badgeTypes = bs.val() || {}; try { if (UI.page === "profile") renderProfile(); } catch (e) { /* */ } });
    onDb("app", cloud.db.ref("userBadges"), "value", function (bs) { cloud.userBadges = bs.val() || {}; try { if (UI.page === "profile") renderProfile(); } catch (e) { /* */ } });
    onDb("app", cloud.db.ref("userBadgeHide"), "value", function (bs) { cloud.badgeHideMap = bs.val() || {}; try { if (UI.page === "profile") renderProfile(); } catch (e) { /* */ } });
    onDb("app", cloud.db.ref("userRoomIndex"), "value", function (bs) { cloud.roomIdxMap = bs.val() || {}; try { if (UI.page === "friends" || UI.page === "search") renderFriends(); } catch (e) { /* */ } });
    /* كل هدية بتغير xp/charm، فبنجمّع تحديثات البروفايلات بدل معالجة القائمة كلها مع كل كتابة */
    var profSnap = null, profTimer = null, profLast = 0;
    function applyProfiles(ps) {
      var val = ps.val() || {};
      cloud.usersMap = val;
      S.users = Object.keys(val).filter(function (k) { return k !== S.me.id; }).map(function (k) {
        return Object.assign({ id: k }, val[k]);
      });
      saveLocal();
      if (UI.roomId) renderTop(); /* الصفحة اللي ورا الغرفة هتترسم عند الخروج */
      else scheduleRenderAll();
    }
    onDb("app", cloud.db.ref("publicProfiles"), "value", function (ps) {
      profSnap = ps;
      if (profTimer) return;
      var wait = 1500 - (Date.now() - profLast);
      var run = function () { profTimer = null; profLast = Date.now(); if (cloud.on && S && S.me) applyProfiles(profSnap); };
      if (wait <= 0) run(); else profTimer = setTimeout(run, wait);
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
      S.me.isSuperAdmin = priv.isSuperAdmin === true;
      if (typeof priv.verified === "boolean") S.me.verified = priv.verified;
      if (typeof priv.specialId === "string" && /^\d{7}$/.test(priv.specialId.trim()) && Number(priv.specialId.trim()) >= CONFIG.initialSpecialIdNumber) {
        S.me.specialId = priv.specialId.trim();
      }
      if (priv.receivedGifts && typeof priv.receivedGifts === "object") S.me.receivedGifts = Object.assign({}, priv.receivedGifts);
      if (priv.receivedGiftLog && typeof priv.receivedGiftLog === "object") S.me.receivedGiftLog = Object.assign({}, priv.receivedGiftLog);
      saveLocal();
      scheduleRenderAll();
    });

    onDb("my_badge_own", cloud.db.ref("userBadgeOwn/" + myId), "value", function (bs) { S.me.badgeOwn = bs.val() || {}; try { if (UI.page === "profile") { renderBadgeBag(); renderBadgeStore(); } } catch (e) { /* */ } });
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

    /* تجميع تحديثات الغرف: رسم واحد كل 300ms بدل رسم مع كل كتابة (سبب التهنيج مع الكومبو) */
    var roomsSnap = null, roomsTimer = null, roomsLast = 0, pagesLast = 0;
    function applyRooms(rs) {
      UI.loadingRooms = false; UI.roomsSynced = true;
      var val = rs.val() || {};
      var list = Object.keys(val).map(function (rid) { return normalizeRoom(rid, val[rid]); });
      S.rooms = dedupeRoomsList(list);
      syncGiftRankListeners(S.rooms);
      if (UI.roomId) {
        var cur = getRoom(UI.roomId);
        var kk = cur && cur.kicks ? Number(cur.kicks[S.me.id]) || 0 : 0, kicked = false;
        if (cur) {
          if (UI.kickSeenRoom !== cur.id) { UI.kickSeenRoom = cur.id; UI.kickSeen = kk; }   /* أول لقطة بعد الدخول = الأساس، أي قيمة جديدة بعدها = طرد */
          else if (kk && kk !== UI.kickSeen) kicked = true;
        }
        if (kicked) toast("تم طردك من الغرفة");
        if (!cur || kicked || (Array.isArray(cur.bans) && cur.bans.indexOf(S.me.id) >= 0) || isBlockedEitherWay(cur.owner)) {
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
      /* الصفحة اللي ورا الغرفة مش ظاهرة، فمش محتاجة تترسم مع كل هدية */
      if (UI.roomId && Date.now() - pagesLast < 5000) return;
      pagesLast = Date.now();
      if (UI.page === "home") renderHome();
      else if (UI.page === "rooms") renderRooms();
      else if (UI.page === "friends") renderFriends();
    }
    onDb("app", cloud.db.ref("rooms"), "value", function (rs) {
      roomsSnap = rs;
      if (roomsTimer) return;
      var wait = 300 - (Date.now() - roomsLast);
      var run = function () { roomsTimer = null; roomsLast = Date.now(); if (cloud.on && S && S.me) applyRooms(roomsSnap); };
      if (wait <= 0) run(); else roomsTimer = setTimeout(run, wait);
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


  /* ===== 🚫 نظام الحظر (حساب Google + إيميل + جهاز) ===== */
  var RVBAN = { ref: null, shown: false };
  function rvEmailKey(e) { return String(e || "").toLowerCase().trim().replace(/[.#$\[\]\/]/g, ","); }
  async function rvDeviceId() {
    try {
      var D = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Device;
      if (D && D.getId) {
        var r = await D.getId();
        var id = r && (r.identifier || r.uuid);
        if (id) return "a_" + String(id).replace(/[.#$\[\]\/]/g, "_");
      }
    } catch (e) { /* */ }
    try {
      var k = localStorage.getItem("rv_dev");
      if (!k) { k = "w_" + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("rv_dev", k); }
      return k;
    } catch (e) { return ""; }
  }
  function rvShowBan(rec) {
    var old = document.getElementById("rv-ban-screen"); if (old) old.remove();
    var reason = (rec && (rec.reason || rec.reasonType)) || "مخالفة شروط الاستخدام";
    if (rec && rec.until > 0) reason += "\n(ينتهي الحظر: " + new Date(rec.until).toLocaleString("ar-EG") + ")";
    var o = document.createElement("div");
    o.id = "rv-ban-screen";
    o.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#0d0d1a;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;direction:rtl;font-family:sans-serif;text-align:center";
    var box = document.createElement("div");
    box.style.cssText = "max-width:340px;width:100%";
    var h = document.createElement("div"); h.style.cssText = "font-size:56px;margin-bottom:8px"; h.textContent = "🚫";
    var t = document.createElement("h2"); t.style.cssText = "margin:0 0 12px"; t.textContent = "تم حظر حسابك";
    var p = document.createElement("p"); p.style.cssText = "margin:0 0 6px;color:#bbb"; p.textContent = "سبب الحظر:";
    var r = document.createElement("div"); r.style.cssText = "background:#1b1b2f;border-radius:12px;padding:14px;line-height:1.7;margin-bottom:18px;white-space:pre-line"; r.textContent = reason;
    var b = document.createElement("button"); b.textContent = "حسناً";
    b.style.cssText = "width:100%;padding:12px;border:0;border-radius:10px;background:#7c3aed;color:#fff;font-size:16px";
    b.onclick = function () { o.remove(); };
    box.appendChild(h); box.appendChild(t); box.appendChild(p); box.appendChild(r); box.appendChild(b);
    o.appendChild(box); document.body.appendChild(o);
  }
  /* يرجّع true لو المستخدم محظور (وبيسجّله خروج ويعرض السبب) */
  function rvSafeGet(ref) { return ref.once("value").catch(function () { return null; }); }
  function rvActive(v) { return !(v && v.until > 0 && v.until <= Date.now()); }
  /* الحساب المحظور بيربط جهازه تلقائي: أي حساب تاني على نفس الجهاز يتحظر */
  function rvBindDevice(uid, dev, rec) {
    try {
      if (!dev || !cloud.db) return Promise.resolve();
      return cloud.db.ref("bannedDevices/" + dev).set({ uid: uid, reasonType: rec.reasonType || "", reason: rec.reason || "", at: rec.at || Date.now(), until: rec.until || 0 }).catch(function () { /* */ });
    } catch (e) { return Promise.resolve(); }
  }
  async function rvBanCheck(gUser) {
    try {
      if (!cloud.on || !cloud.db || !gUser || !gUser.uid) return false;
      var uid = gUser.uid, dev = await rvDeviceId(), em = gUser.email ? rvEmailKey(gUser.email) : "";
      var res = await Promise.all([
        rvSafeGet(cloud.db.ref("bans/" + uid)),
        em ? rvSafeGet(cloud.db.ref("bannedEmails/" + em)) : Promise.resolve(null),
        dev ? rvSafeGet(cloud.db.ref("bannedDevices/" + dev)) : Promise.resolve(null)
      ]);
      var rec = null, byUid = false;
      for (var i = 0; i < res.length; i++) {
        if (res[i] && res[i].exists()) {
          var cand = res[i].val() || {};
          if (!rvActive(cand)) continue; /* الحظر انتهى */
          rec = cand; byUid = (i === 0); break;
        }
      }
      if (rec) {
        if (RVBAN.ref) { try { RVBAN.ref.off(); } catch (e) { /* */ } RVBAN.ref = null; }
        if (byUid) await rvBindDevice(uid, dev, rec); /* اربط الجهاز بالحظر */
        rvShowBan(rec);
        try { cleanupAllListeners(); } catch (e) { /* */ }
        try { await cloud.auth.signOut(); } catch (e) { /* */ }
        UI.googleUser = null; UI.authReady = false;
        try { showAuthGate(true, "login"); } catch (e) { /* */ }
        return true;
      }
      /* مش محظور: سجّل الجهاز والإيميل عشان الأدمن يقدر يحظرهم، وراقب الحظر لحظيًا */
      if (dev) {
        cloud.db.ref("users/" + uid + "/deviceId").set(dev).catch(function () { /* */ });
        cloud.db.ref("userDevices/" + uid + "/" + dev).set(Date.now()).catch(function () { /* */ });
        cloud.db.ref("deviceUsers/" + dev + "/" + uid).set(Date.now()).catch(function () { /* */ });
      }
      if (gUser.email) cloud.db.ref("users/" + uid + "/email").set(String(gUser.email).toLowerCase()).catch(function () { /* */ });
      setTimeout(function () { try { rvInitPush(); } catch (e) { /* */ } }, 5000);
      if (RVBAN.ref) { try { RVBAN.ref.off(); } catch (e) { /* */ } }
      RVBAN.ref = cloud.db.ref("bans/" + uid);
      RVBAN.ref.on("value", function (snap) {
        if (!snap.exists()) return;
        var v = snap.val() || {};
        if (!rvActive(v)) return;
        try { RVBAN.ref.off(); } catch (e) { /* */ } RVBAN.ref = null;
        rvBindDevice(uid, dev, v);
        rvShowBan(v);
        Promise.resolve().then(function () { return signOutApp(); }).catch(function () { /* */ });
      }, function () { /* */ });
      return false;
    } catch (e) { return false; }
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
    if (await rvBanCheck(gUser)) return;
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
      if (res && res.user && UI.pendingFbCred) {
        try { await res.user.linkWithCredential(UI.pendingFbCred); } catch (linkErr) { console.warn("facebook link failed", linkErr); }
        UI.pendingFbCred = null;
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

  async function signInWithFacebookApp() {
    setAuthError("");
    if (UI.authSigningIn) return;
    if (!cloud.on || !cloud.auth) initCloud();
    if (!cloud.auth) { setAuthError("تعذر تهيئة Firebase في الصفحة"); return; }
    UI.authSigningIn = true;
    var btn = $("facebook-login-btn");
    if (btn) { btn.disabled = true; btn.style.opacity = ".55"; }
    try {
      var mk = function () { var p = new firebase.auth.FacebookAuthProvider(); p.addScope("email"); p.addScope("public_profile"); return p; };
      var res, fbCred = null, FA = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.FirebaseAuthentication;
      var native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && FA && FA.signInWithFacebook);
      if (native) {
        var nres = await FA.signInWithFacebook({ skipNativeAuth: true });
        var tok = nres && nres.credential && nres.credential.accessToken;
        if (!tok) throw { code: "native/no-token", message: "no accessToken" };
        fbCred = firebase.auth.FacebookAuthProvider.credential(tok);
        res = await cloud.auth.signInWithCredential(fbCred);
      } else {
        res = await cloud.auth.signInWithPopup(mk());
      }
      UI.pendingFbCred = null;
      if (res && res.user) await handleAuthenticatedUser(res.user);
    } catch (e) {
      var code = e && e.code ? e.code : "";
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        try { await cloud.auth.signInWithRedirect(new firebase.auth.FacebookAuthProvider()); return; } catch (r) { e = r; code = (r && r.code) || code; }
      }
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") { /* المستخدم قفل النافذة */ }
      else if (code === "auth/account-exists-with-different-credential") {
        UI.pendingFbCred = (e && e.credential) || fbCred || null;
        setAuthError("الإيميل ده مسجل بحساب Google. اضغط تسجيل دخول Google مرة واحدة وهنربط فيسبوك بحسابك تلقائياً، وبعدها تدخل بفيسبوك عادي.");
      }
      else setAuthError("تعذر تسجيل الدخول بحساب Facebook (" + (code || "error") + "): " + (e && e.message ? e.message : "خطأ"));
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
    var nm = clean(($("ob-name") && $("ob-name").value) || "").trim();
    var cc = ($("ob-country") && $("ob-country").value) || "";
    var bd = ($("ob-birth") && $("ob-birth").value) || "";
    function bad(msg) { setOnboardError(msg); toast(msg); return; }
    if (!nm) return bad("اكتب اسمك أولاً");
    if (!cc) return bad("اختر بلدك");
    if (!bd) return bad("اختر تاريخ ميلادك");
    var age = calcAgeFrom(bd);
    if (age === null || age > 99) return bad("تاريخ الميلاد غير صحيح");
    if (age < 18) { obAgeWarn(); return bad("التسجيل غير مسموح به لمن هم دون سن 18 عامًا"); }
    if (!UI.onboardGender) return bad("اختر الجنس");
    setOnboardError("");
    S.me.name = nm; S.me.age = String(age); S.me.birth = bd; S.me.country = cc; S.me.gender = UI.onboardGender;
    if (UI.onboardPhoto) S.me.photo = UI.onboardPhoto;
    setOnboardDoneForUser(S.me.id, UI.isGuest, true);
    UI.authReady = true; showAuthGate(false);
    if (UI.isGuest) saveLocal();
    else {
      attachRealtimeListeners(S.me.id);
      save();
      ckAutoOpen();
    }
    scheduleRenderAll(); toast("تم حفظ بياناتك ✅ — أنشئ غرفتك من الصفحة الرئيسية");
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
    try { sheetClosedAt = Date.now(); } catch (e) { /* */ }
    if ($("sheet")) $("sheet").classList.remove("open");
    if ($("scrim")) $("scrim").classList.remove("open");
  }

  /* ===== زر الرجوع: يقفل أعلى شاشة مفتوحة، ولا يخرج من التطبيق إلا من الرئيسية (ضغطتين) ===== */
  var pageStack = [], backNav = false;
  /* كل الطبقات المفتوحة دلوقتي (نوافذ/صفحات/ألعاب) — الأعلى في الـ z-index يتقفل الأول */
  function backLayers() {
    var L = [], e;
    function push(el, close) { if (el) L.push({ el: el, close: close }); }
    function shown(el) { if (!el || !el.isConnected) return false; var cs = global.getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden"; }
    function clickIn(el, sel) { var b = el.querySelector(sel); if (b) b.click(); else el.remove(); return true; }
    function isOpen(id) { var x = $(id); return x && x.classList.contains("open") ? x : null; }
    if ((e = $("rv-exit-dlg"))) push(e, function () { rvExitClose(); return true; });
    if ((e = $("cr")) && shown(e)) push(e, function () { return !!(global.RVCrash && global.RVCrash.close()); });
    if ((e = $("agent-sheet"))) push(e, function () { return clickIn(e, "#ag-x"); });
    if ((e = $("sa-sheet"))) push(e, function () { return clickIn(e, "#sa-x"); });
    if ((e = $("rc-page"))) push(e, function () { closeRoomCreatePage(); return true; });
    if ((e = $("rbg-prev"))) push(e, function () { return clickIn(e, ".rbgp-x"); });
    if ((e = $("rbg-page"))) push(e, function () { return clickIn(e, ".rbgg-back"); });
    if ((e = $("rbg-sheet"))) push(e, function () { rbgCloseSheet(); return true; });
    if ((e = $("sys-page"))) push(e, function () { return clickIn(e, ".sysp-back"); });
    ["rvg-list", "rvg-game", "rvg-menu", "rvg-res", "rvg-wait", "gdl-game", "gdl-wait", "tp-game", "tp-res", "tp-menu"].forEach(function (id) {
      var g = $(id);
      if (g && (g.classList.contains("on") || (/wait/.test(id) && shown(g)))) push(g, function () { return !!(global.RVGames && global.RVGames.close()); });
    });
    if ((e = isOpen("up-page"))) push(e, function () { closeUserProfile(); return true; });
    if ((e = isOpen("us-page"))) push(e, function () { closeUserSearch(); return true; });
    if ((e = isOpen("rc-sheet"))) push(e, function () { e.classList.remove("open"); return true; });
    if ((e = isOpen("rk-page"))) push(e, function () { closeRank(); return true; });
    if ((e = isOpen("gift-cup-page"))) push(e, function () { e.classList.remove("open"); return true; });
    if ((e = isOpen("pgx"))) push(e, function () { closePgx(); return true; });
    if ((e = isOpen("checkin-overlay"))) push(e, function () { return ckClose(true); });
    if ((e = $("rvm"))) push(e, function () { rvMusicBack(); return true; });
    if ((e = isOpen("sheet"))) push(e, function () { closeSheet(); return true; });
    L.forEach(function (x, i) { x.z = parseInt(global.getComputedStyle(x.el).zIndex, 10) || 0; x.i = i; });
    /* الأعلى z-index الأول؛ ولو متساويين الأحدث في الصفحة الأول */
    L.sort(function (p, q) {
      if (q.z !== p.z) return q.z - p.z;
      var pos = p.el.compareDocumentPosition(q.el);
      return (pos & 4) ? 1 : (pos & 2) ? -1 : p.i - q.i;
    });
    return L;
  }
  /* زر الرجوع: خطوة واحدة لورا كل مرة — أعلى نافذة ← شاشة الشات ← الغرفة ← الصفحة السابقة ← (الرئيسية: ضغطتين للخروج) */
  function handleBack() {
    var L = backLayers();
    for (var i = 0; i < L.length; i++) { var r; try { r = L[i].close(); } catch (er) { r = false; } if (r !== false) return true; }
    try { if (global.RVGames && global.RVGames.close && global.RVGames.close()) return true; } catch (e) { /* */ }
    if (UI.dmId) { closeDM(); return true; }
    if (UI.roomId) { rvExitAsk(); return true; }
    var guard = 0;
    while (pageStack.length && guard++ < 40) {
      var prev = pageStack.pop();
      if (prev && prev !== UI.page) { backNav = true; try { showPage(prev); } finally { backNav = false; } return true; }
    }
    if (UI.page && UI.page !== "home") { backNav = true; try { showPage("home"); } finally { backNav = false; } return true; }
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
    if (!backNav && UI.page && UI.page !== p) {
      var ix = pageStack.lastIndexOf(p);
      if (ix >= 0) pageStack.length = ix; else { pageStack.push(UI.page); if (pageStack.length > 30) pageStack.shift(); }
    }
    UI.page = p;
    var pages = document.querySelectorAll(".page");
    for (var i = 0; i < pages.length; i++) pages[i].classList.toggle("active", pages[i].id === "page-" + p);
    var nb = document.querySelectorAll(".navbtn");
    for (var j = 0; j < nb.length; j++) nb[j].classList.toggle("active", nb[j].getAttribute("data-page") === p);
    var appEl = $("app"); if (appEl) { appEl.classList.toggle("home-bg", p === "home"); appEl.classList.toggle("profile-bg", p === "profile"); }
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
    /* رصيد صندوق الهدايا يتحدث فوراً مع كل ربح أو خصم */
    var cbBal = document.querySelector("#rv-combo .bal");
    if (cbBal) cbBal.textContent = "رصيدك: " + fmtCoins(getTotalSpendableCoins()) + " 🪙";
    var gxBal = $("gx-bal");
    if (gxBal) gxBal.innerHTML = "<span>" + fmtCoins(getTotalSpendableCoins()) + "</span> <i class='cn'></i>";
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
    if ((boxId === "home-rooms" || (boxId === "rooms-list" && UI.rfilter !== "mine")) && global.RVRoomFrames) global.RVRoomFrames.apply(box, list.map(function (r) { return { id: String(r.id), owner: String(r.owner || ""), uid: roomDisplayId(r), n: count(r) }; }), cloud && cloud.db);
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
      if (UI.roomId || document.hidden) return;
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
    /* الترتيب الافتراضي: الغرفة الأكتر مستخدمين فوق، ولو متساويين الأحدث الأول (فلتر "جديد" بيفضل بالأحدث) */
    if (UI.filter !== "new") list = list.slice().sort(function (a, b) { return (count(b) - count(a)) || ((b.created || b.t || 0) - (a.created || a.t || 0)); });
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

  /* 📍 الغرفة اللي اليوزر قاعد فيها (لو موجود فعلاً جوه الغرفة) */
  function userRoomOf(id) {
    try {
      var rid = (cloud.roomIdxMap || {})[id]; if (!rid) return "";
      var r = getRoom(rid); return (r && inRoom(r, id)) ? rid : "";
    } catch (e) { return ""; }
  }
  /* أزرار سريعة جنب كل شخص: قبول/رفض/إضافة/محادثة + انضم لغرفته */
  function qaBtn(act, id, label, cls) { return '<button type="button" class="btn sm ' + (cls || "ok") + '" data-qa="' + act + '" data-qid="' + esc(id) + '">' + label + '</button>'; }
  function quickActs(id, kind) {
    if (!S || !S.me || id === S.me.id) return "";
    var h = "";
    if (kind === "req") h += qaBtn("acc", id, "✅ قبول") + qaBtn("rej", id, "✖ رفض", "ghost");
    else if (kind === "sent") h += qaBtn("cancel", id, "⏳ إلغاء الطلب", "ghost");
    else if (isFriendWith(id)) h += qaBtn("dm", id, "💬 محادثة");
    else if (hasSentFriendReq(id)) h += qaBtn("cancel", id, "⏳ إلغاء الطلب", "ghost");
    else if (hasReceivedFriendReq(id)) h += qaBtn("acc", id, "✅ قبول");
    else h += qaBtn("add", id, "➕ إضافة صديق");
    var rid = userRoomOf(id);
    if (rid) h += qaBtn("room", rid, "📍 انضم لغرفته");
    return h ? '<div class="qa-row" style="display:flex;gap:6px;flex-wrap:wrap;padding:0 8px 10px">' + h + '</div>' : "";
  }
  function bindQuickActs(box) {
    if (!box || box.__qaBound) return; box.__qaBound = true;
    box.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-qa]") : null; if (!b) return;
      e.stopPropagation();
      var act = b.getAttribute("data-qa"), id = b.getAttribute("data-qid");
      if (act === "acc") acceptFriendRequest(id);
      else if (act === "rej") rejectFriendRequest(id);
      else if (act === "cancel") cancelFriendRequest(id);
      else if (act === "add") sendFriendRequest(id);
      else if (act === "dm") openDM(id);
      else if (act === "room") openRoom(id);
    });
  }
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
    box.innerHTML = ids.length ? ids.map(function (id) { return personRow(id, "") + quickActs(id, (UI.ftab === "requests" ? "req" : UI.ftab === "sent" ? "sent" : UI.ftab === "find" ? "find" : "friend")); }).join("") : '<div class="gift-showcase-empty">\u0644\u0627 \u064a\u0648\u062c\u062f \u0634\u064a\u0621 \u0647\u0646\u0627 \u0628\u0639\u062f</div>';
    var rows = box.querySelectorAll("[data-user]");
    for (var i = 0; i < rows.length; i++) rows[i].onclick = function () {
      var id = this.getAttribute("data-user");
      if (isFriendWith(id)) openDM(id); else showUserSheet(id);
    };

    bindQuickActs(box);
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
    ".rvb-bd{height:30px;width:auto;flex:none;vertical-align:middle}.pv-hb:has(>.rvb-bd){background:none!important;border:0!important;box-shadow:none!important;padding:0!important}" +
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
  var BD_IMG = "https://res.cloudinary.com/plxoihz0/image/upload/v1797394506/file_00000000b25c8210abe87022a46cfbaa.png";
  function bd() { ensure(); return "<img class='rvb-bd' src='" + BD_IMG + "' alt='BD'>"; }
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
  return { agent: agent, bd: bd, admin: admin, level: level, charm: charm, AGENTS: AGENTS, ensure: ensure };
})();
function bdBadgeOf(id) { try { var v = ((cloud && cloud.bdBadges) || {})[id]; return v === true || Number(v) > Date.now(); } catch (e) { return false; } }
function agentBadgeOf(id) { try { return ((cloud && cloud.agentBadges) || {})[id] || ""; } catch (e) { return ""; } }
  /* 🏅 الشارة المخصصة (من لوحة التحكم): صورة صغيرة بالحجم اللي اتحدد للنوع */
  /* إخفاء الشارات من البروفايل (الشارة نفسها تفضل عند الإدارة) */
  function badgeHidden(id, key) { var h = ((cloud && cloud.badgeHideMap) || {})[id] || {}; return !!h[key]; }
  async function setBadgeHide(key, hide) {
    if (!S || !S.me || !cloud.on || !cloud.db || UI.isGuest) { toast('سجّل الدخول لتعديل الشارات'); return; }
    try {
      await cloud.db.ref("userBadgeHide/" + S.me.id + "/" + key).set(hide ? true : null);
      cloud.badgeHideMap = Object.assign({}, cloud.badgeHideMap || {});
      var mine = Object.assign({}, cloud.badgeHideMap[S.me.id] || {});
      if (hide) mine[key] = true; else delete mine[key];
      cloud.badgeHideMap[S.me.id] = mine;
      renderBadgeBag(); renderProfile();
      toast(hide ? 'اتخفت الشارة من البروفايل' : 'الشارة ظهرت في البروفايل تاني');
    } catch (e) { toast('تعذر تحديث الشارة'); }
  }
  function ubBadgeHTML(id) {
    try {
      var ty = ((cloud && cloud.userBadges) || {})[id]; if (!ty) return "";
      var b = (cloud.badgeTypes || {})[ty]; if (!b || !b.url) return "";
      var sz = Math.max(12, Math.min(64, Number(b.size) || 22));
      return "<img class='rv-ub' src='" + esc(b.url) + "' alt='" + esc(b.name || "") + "' style='height:" + sz + "px;width:auto' onerror=\"this.style.display='none'\">";
    } catch (e) { return ""; }
  }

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
      ".pv-car img,.pv-car video{width:112px;height:72px;object-fit:cover;border-radius:12px;box-shadow:0 8px 16px rgba(0,0,0,.45)}.pv-car b{color:#fff;font-size:14px}",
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
    var ubh = badgeHidden(id, "custom") ? "" : ubBadgeHTML(id); if (ubh) hon += "<span class='pv-hb rv-ub-w'>" + ubh + "</span>";
    if (agb && !badgeHidden(id, "agent")) hon += "<span class='pv-hb'>" + RVB.agent(agb) + "</span>";
    if (bdBadgeOf(id) && !badgeHidden(id, "bd")) hon += "<span class='pv-hb'>" + RVB.bd() + "</span>";
    if (u.isAdmin && !badgeHidden(id, "admin")) hon += "<span class='pv-hb'>" + RVB.admin() + "</span>";
    if (u.verified) hon += "<span class='pv-hb'>\u2705 \u0645\u0648\u062b\u0642</span>";
    if (vip) hon += "<span class='pv-hb'>\ud83d\udc51 VIP" + vip + "</span>";
    hon += "<span class='pv-hb'>" + RVB.charm(ch) + "</span>"; /* المستوى موجود تحت في الإحصائيات — مش بنكرره */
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
        (ae && (ae.imageUrl || ae.name) ? "<div class='pv-car'>" + (ae.imageUrl ? (efIsVid(ae.imageUrl) ? (efThumbUrl(ae.imageUrl) ? "<img src='" + esc(efThumbUrl(ae.imageUrl)) + "' alt='' decoding='async'>" : "<span style='font-size:34px'>\ud83c\udfac</span>") : "<img src='" + esc(ae.imageUrl) + "' alt=''>") : "") + "<b>" + esc(ae.name || "\u062f\u062e\u0648\u0644\u064a\u0629") + "</b></div>" : "<div class='pv-empty'>\u0644\u0627 \u062a\u0648\u062c\u062f \u0633\u064a\u0627\u0631\u0629 \u0645\u0641\u0639\u0651\u0644\u0629</div>") +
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
    var isOwnerU = !!(r && r.owner === id), isModU = !!(r && !isOwnerU && Array.isArray(r.mods) && r.mods.indexOf(id) >= 0);
    var iAmOwner = !!(r && r.owner === me);
    /* المشرف يتحكم في الأعضاء بس، أما مالك الغرفة والمشرفين التانيين فبس المالك يتحكم فيهم */
    var canMod = !!(r && mod && !mine && id !== r.owner && (iAmOwner || !isModU));
    function circ(bid, ico, label, cls) { return "<button id='" + bid + "' type='button' class='rpf-circ " + (cls || "") + "'><i>" + ico + "</i><span>" + label + "</span></button>"; }
    function chip(bid, ico, label, cls) { return "<button id='" + bid + "' type='button' class='rpf-chip " + (cls || "") + "'>" + ico + " " + label + "</button>"; }
    var canInteract = !mine && !blockedByMe && !blockedByThem;
    /* الصف الأساسي (من اليمين لليسار): @ ، محادثة/صديق ، هدية ، متابعة */
    var goRoomId = mine ? "" : userRoomOf(id);
    var actions = "";
    if (r && !mine && inRoom(r, id)) actions += circ("us-mention", "@", "@Ta", "c-at");
    if (canInteract) {
      if (rel.state === "friends") actions += circ("us-dm", "💬", "محادثة", "c-chat");
      else if (rel.state === "request_sent") actions += circ("us-cancelreq", "⏳", "إلغاء الطلب", "c-chat");
      else if (rel.state === "request_received") actions += circ("us-accept", "✅", "قبول", "c-ok") + circ("us-reject", "✖️", "رفض", "c-no");
      else actions += circ("us-addfriend", "➕", "إضافة", "c-chat");
    }
    if (r && (mine || (!blockedByMe && !blockedByThem)) && (mine || inRoom(r, id))) actions += circ("us-gift", "🎁", "هدية", "c-gift");
    if (goRoomId) actions += circ("us-goroom", "📍", "انضم للغرفة", "c-chat");
    if (canInteract) actions += "<button id='us-follow' type='button' class='rpf-follow" + (rel.following ? " on" : "") + "'>" + (rel.following ? "✓ تتابعه" : "+ متابعة") + "</button>";
    else if (mine && seat) actions += "<button id='us-leave' type='button' class='rpf-follow'>⬇️ نزول من المايك</button>";
    /* الإجراءات الثانوية */
    var sec = "";
    if (!UI.upId) sec += chip("us-profile", "👤", "الملف الشخصي");
    if (canInteract && rel.state === "friends") sec += chip("us-unfriend", "💔", "إزالة صديق");
    if (canMod && seat) sec += chip("us-mute", seat.muted ? "🔊" : "🔇", seat.muted ? "فك الكتم" : "كتم") + chip("us-kick", "⬇️", "إنزال");
    if (iAmOwner && !mine && inRoom(r, id)) sec += isModU ? chip("us-unmod", "🛡️", "إزالة الإشراف") : chip("us-mod", "🛡️", "منح إشراف");
    if (canMod && inRoom(r, id)) sec += chip("us-evict", "🚪", "طرد من الغرفة", "danger");
    if (canMod) sec += chip("us-ban", "⛔", "حظر من الغرفة", "danger");
    if (!mine) {
      if (blockedByMe) sec += chip("us-unblk", "🔓", "إلغاء الحظر");
      else if (!blockedByThem) sec += chip("us-blk", "🚫", "حظر", "danger");
    }
    var roleChips = (isOwnerU ? "<span class='rpf-role o'>👑 مالك الغرفة</span>" : "") + (isModU ? "<span class='rpf-role m'>🛡️ مشرف</span>" : "") + (agentBadgeOf(id) && !badgeHidden(id, "agent") ? RVB.agent(agentBadgeOf(id)) : "") + (bdBadgeOf(id) && !badgeHidden(id, "bd") ? RVB.bd() : "") + (u.isAdmin && !badgeHidden(id, "admin") ? RVB.admin() : "") + (badgeHidden(id, "custom") ? "" : ubBadgeHTML(id)) + RVB.charm(ch);
    openSheet("<div class='rpf'>" +
      "<div class='rpf-hero'>" +
        (!mine ? "<button id='us-report' type='button' class='rpf-report'>🚩 إبلاغ</button>" : "") +
        "<div class='rpf-av'>" + avatarHTML(u, "lg") + "</div>" +
        "<div class='rpf-name'>" + esc(u.name) + (mine ? " <small>(أنا)</small>" : "") + "</div>" +
        idFrameHTML("us-copy", u.specialId) +
        (roleChips ? "<div class='rpf-roles'>" + roleChips + "</div>" : "") +
      "</div>" +
      "<div class='rpf-stats'>" +
        
        "<div class='rpf-stat s2'><div style='font-size:22px;line-height:1'>💎</div><b>" + ch + "</b><span>الجاذبية</span></div>" +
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
    h("us-goroom", function () { closeSheet(); openRoom(goRoomId); });
    h("us-follow", function () { closeSheet(); toggleFollowUser(id); });
    h("us-leave", function () { closeSheet(); leaveSeat(); });
    h("us-mute", function () { closeSheet(); roomRef(r.id).child("seats/" + si + "/muted").set(!seat.muted); });
    h("us-kick", function () { closeSheet(); roomRef(r.id).child("seats/" + si).update({ uid: null, muted: false }).then(function () { roomRef(r.id).child("seats/" + si + "/selfMuted").set(null).catch(function () { /* */ }); }); });
    h("us-mod", function () { closeSheet(); setRoomMod(r, id, true); });
    h("us-unmod", function () { closeSheet(); setRoomMod(r, id, false); });
    h("us-evict", function () {
      if (!global.confirm("طرد " + u.name + " من الغرفة؟")) return;
      closeSheet(); evictFromRoom(r, id, si);
    });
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

  /* ===== 🛡️ إشراف الغرفة: منح/إزالة الإشراف (للمالك) + الطرد (للمالك والمشرفين) ===== */
  var ROOM_MODS_MAX = 10, KICK_BLOCK_MS = 5 * 60 * 1000;
  function setRoomMod(r, uid, on) {
    if (!r || !S.me || r.owner !== S.me.id) { toast("منح الإشراف لمالك الغرفة فقط"); return; }
    if (!ensureCloudReadyForWrite()) return;
    var list = (Array.isArray(r.mods) ? r.mods : []).filter(function (x) { return x !== uid && x !== r.owner; });
    if (on) { if (list.length >= ROOM_MODS_MAX) { toast("الحد الأقصى " + ROOM_MODS_MAX + " مشرفين"); return; } list.push(uid); }
    var map = {}; list.forEach(function (x) { map[x] = true; });
    Promise.resolve(roomRef(r.id).child("mods").set(list.length ? map : null)).then(function () {
      r.mods = list; toast(on ? "🛡️ تم منح الإشراف" : "تمت إزالة الإشراف"); renderRoom();
    }).catch(function () { toast("تعذر تغيير الإشراف — راجع قواعد Firebase"); });
  }
  function evictFromRoom(r, uid, si) {
    if (!r || !isRoomModOrOwner(r, S.me.id) || uid === r.owner) { toast("الطرد للمالك والمشرفين فقط"); return; }
    if (!ensureCloudReadyForWrite()) return;
    var ups = {};
    ups["rooms/" + r.id + "/kicks/" + uid] = Date.now();
    ups["rooms/" + r.id + "/listeners/" + uid] = null;
    if (si >= 0) { ups["rooms/" + r.id + "/seats/" + si + "/uid"] = null; ups["rooms/" + r.id + "/seats/" + si + "/muted"] = false; ups["rooms/" + r.id + "/seats/" + si + "/selfMuted"] = null; }
    cloud.db.ref().update(ups).then(function () { toast("تم طرد المستخدم من الغرفة"); }).catch(function () { toast("تعذر تنفيذ الطرد — راجع قواعد Firebase"); });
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
    return '<div class="pf-frame-item pf-ent-item"><div class="pf-frame-preview">' + efMediaHTML(e.imageUrl, "", e.name || "دخولية") + '</div>' +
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
  /* 🏅 الشارات: المتجر (عرض الأنواع — بتتمنح من الإدارة) + الحقيبة (تركيب / خلع) */
  function badgeTypeList() {
    var types = cloud.badgeTypes || {}, out = [];
    for (var k = 1; k <= 5; k++) { var b = types[k] || {}; out.push({ id: k, name: b.name || ("شارة " + k), url: b.url || "", size: Math.max(12, Math.min(64, Number(b.size) || 22)) }); }
    return out;
  }
  function badgeImg(b, px) { return b.url ? "<img src='" + esc(b.url) + "' alt='" + esc(b.name) + "' style='height:" + (px || 40) + "px;width:auto' loading='lazy'>" : "<span>🏅</span>"; }
  function renderBadgeStore() {
    var box = $("pf-badge-store-list"); if (!box) return;
    box.innerHTML = badgeTypeList().map(function (b) {
      return '<div class="pf-frame-item"><div class="pf-frame-preview">' + badgeImg(b, 44) + '</div><div class="pf-frame-info"><b>' + esc(b.name) + '</b><small>🎁 تُمنح من الإدارة</small></div></div>';
    }).join("");
  }
  function renderBadgeBag() {
    var box = $("pf-badges-list"); if (!box || !S || !S.me) return;
    var own = S.me.badgeOwn || {}, active = Number((cloud.userBadges || {})[S.me.id]) || 0, me = S.me.id, rows = [];
    badgeTypeList().forEach(function (b) {
      if (!own[b.id]) return;
      var on = active === b.id;
      rows.push('<div class="pf-frame-item"><div class="pf-frame-preview">' + badgeImg(b, 40) + '</div><div class="pf-frame-info"><b>' + esc(b.name) + '</b><small>' + (on ? '✅ مركّبة على بروفايلك' : 'مش مركّبة') + '</small></div>' +
        '<button class="btn sm ' + (on ? 'ghost' : 'ok') + '" type="button" data-badge-action="' + (on ? 'remove' : 'equip') + '" data-badge-id="' + b.id + '">' + (on ? 'اخلع ✖' : 'ركّب ✔') + '</button></div>');
    });
    var builtin = [];
    if (agentBadgeOf(me)) builtin.push({ key: "agent", html: RVB.agent(agentBadgeOf(me)), name: "شارة الوكيل" });
    if (bdBadgeOf(me)) builtin.push({ key: "bd", html: RVB.bd(), name: "شارة BD" });
    if (S.me.isAdmin) builtin.push({ key: "admin", html: RVB.admin(), name: "شارة الأدمن" });
    builtin.forEach(function (x) {
      var hid = badgeHidden(me, x.key);
      rows.push('<div class="pf-frame-item"><div class="pf-frame-preview">' + x.html + '</div><div class="pf-frame-info"><b>' + esc(x.name) + '</b><small>' + (hid ? '🚫 مخفية من البروفايل' : '✅ ظاهرة على البروفايل') + '</small></div>' +
        '<button class="btn sm ' + (hid ? 'ok' : 'ghost') + '" type="button" data-badge-hide="' + x.key + '" data-hide="' + (hid ? '0' : '1') + '">' + (hid ? 'اظهرها ✔' : 'اخفيها ✖') + '</button></div>');
    });
    box.innerHTML = rows.length ? rows.join("") : '<div class="meta">ما عندكش شارات حالياً — الإدارة بتمنحها</div>';
  }
  async function setUserBadge(typeId) {
    if (!S || !S.me || !cloud.on || !cloud.db || UI.isGuest) { toast('سجّل الدخول لاستخدام الحقيبة'); return; }
    var own = S.me.badgeOwn || {};
    if (typeId && !own[typeId]) { toast('الشارة دي مش في حقيبتك'); return; }
    try {
      await cloud.db.ref("userBadges/" + S.me.id).set(typeId || null);
      cloud.userBadges = Object.assign({}, cloud.userBadges || {}); if (typeId) cloud.userBadges[S.me.id] = typeId; else delete cloud.userBadges[S.me.id];
      renderBadgeBag(); renderProfile();
      toast(typeId ? 'تم تركيب الشارة 🏅' : 'تم خلع الشارة');
    } catch (e) { toast('تعذر تحديث الشارة، تحقق من قواعد Firebase'); }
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
    if (agHost) { var agk = agentBadgeOf(S.me.id); var ubx = badgeHidden(S.me.id, "custom") ? "" : ubBadgeHTML(S.me.id); agHost.innerHTML = (agk && !badgeHidden(S.me.id, "agent") ? RVB.agent(agk) : "") + (bdBadgeOf(S.me.id) && !badgeHidden(S.me.id, "bd") ? RVB.bd() : "") + (u.isAdmin && !badgeHidden(S.me.id, "admin") ? RVB.admin() : "") + (ubx ? "<span class='rv-ub-w'>" + ubx + "</span>" : ""); }
    $("pf-vip-badge").textContent = "VIP " + (getEffectiveVip(u) || 0);
    renderProfileFramesBag();
    renderFrameStore();
    renderEntranceBag();
    try { renderBadgeBag(); renderBadgeStore(); } catch (e) { /* */ }
    renderEntranceStore();
    renderProfileExtras();
    ckUpdateBadge();
    try { renderCheckinLog(); } catch (e) { /* */ }
    renderProfileHero(u);
    $("pf-blocked-count").textContent = (S.blocked || []).length;
    $("pf-admin-btn").classList.toggle("hidden", !u.isAdmin);
    $("pf-agent-btn").classList.toggle("hidden", !(u.isAgent || (u.id === S.me.id && S.me.isAgent)));
    if ($("pf-superadmin-btn")) $("pf-superadmin-btn").classList.toggle("hidden", !(u.id === S.me.id && (S.me.isSuperAdmin || bdBadgeOf(S.me.id))));
    if ($("pf-superadmin-btn")) { var sal = $("pf-superadmin-btn").querySelector("span"); if (sal) sal.textContent = S.me.isSuperAdmin ? "سوبر أدمن" : "متجر BD"; }
    $("pf-verified-badge").classList.toggle("hidden", !u.verified);
    var stt = S.settings || {};
    if ($("ps-notif")) { $("ps-notif").checked = stt.notif !== false; $("ps-sound").checked = stt.sound !== false; $("ps-hide").checked = !!stt.hideFromSearch; }
    if ($("ps-me-name")) {
      try { setAvatarEl($("ps-me-av"), u); } catch (e) { /* */ }
      $("ps-me-name").textContent = u.name || "—";
      $("ps-me-id").textContent = u.specialId ? "ID: " + u.specialId : "";
      var cu = cloud.auth && cloud.auth.currentUser, pv = (cu && cu.providerData) || [], chips = "";
      if (pv.some(function (p) { return p && p.providerId === "google.com"; })) chips += "<span>Google ✅</span>";
      if (pv.some(function (p) { return p && p.providerId === "facebook.com"; })) chips += "<span>Facebook ✅</span>";
      $("ps-me-prov").innerHTML = chips;
    }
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
  function msgSig(m) { return String(m && (m.key || ((m.t || 0) + "|" + (m.uid || m.from || "") + "|" + (m.text || "")))); }
  function snapChatBase(r) { var b = {}; ((r && r.msgs) || []).forEach(function (m) { b[msgSig(m)] = 1; }); UI.chatBase = b; }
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
    var base = UI.chatBase || {};
    var body = (r.msgs || []).slice(-40).filter(function (m) {
      if (base[msgSig(m)]) return false; /* رسائل قبل دخولي مش بتظهر */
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
    var html = head + body;
    if (box.__rvHtml === html && box.firstChild) return;
    box.__rvHtml = html;
    box.innerHTML = html;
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
    return callEconomyApi("dailyCheckinStatus", {}).then(function (r) { if (r && r.ok) { CK.data = r; ckUpdateBadge(); try { rvSyncCheckinReminder(); } catch (e) { /* */ } } return r; });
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
    var b = $("pf-checkin-btn"); if (b) b.classList.toggle("has-dot", !!(CK.data && CK.data.enabled !== false && !CK.data.claimedToday));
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
    if (r && r.ok && r.enabled === false) { if (manual) toast("📅 تسجيل الحضور متوقف حالياً"); return; } /* الأدمن قافله */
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
    if (CK.busy || !CK.data || CK.data.claimedToday || CK.data.enabled === false) return;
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
      try { rvSyncCheckinReminder(); } catch (e) { /* */ }
      var ckMsg = "📅 " + ckRewardText(r.reward) + " — رجّع بكرة للمكافأة اللي بعدها 🌙";
      var shown = !(S && S.settings && (S.settings.notif === false || S.settings.sound === false));
      try { pushNotification({ type: "checkin", text: ckMsg }); } catch (e) { shown = false; }
      if (!shown) toast(ckMsg);
      renderCheckinLog();
      if (UI.page === "profile") renderProfile();
      return;
    }
    if (r && r.code === "DISABLED") { if (CK.data) CK.data.enabled = false; ckClose(false); ckUpdateBadge(); toast("📅 تسجيل الحضور متوقف حالياً"); return; }
    if (r && r.code === "ALREADY") { await ckLoad(); ckRender(); toast("\u0627\u0633\u062a\u0644\u0645\u062a \u0645\u0643\u0627\u0641\u0623\u0629 \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0629 \u0628\u0627\u0644\u0641\u0639\u0644 \u2014 \u0627\u0631\u062c\u0639 \u0628\u0643\u0631\u0629 \ud83c\udf19"); return; }
    ckRender(); toast((r && r.error) || "\u062a\u0639\u0630\u0631 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062d\u0636\u0648\u0631");
  }
  /* يتنده بعد تسجيل الدخول: يفتح النافذة تلقائياً لو لسه ماستلمش النهارده */
  function ckAutoOpen() {
    if (!S || !S.me || !S.me.id || UI.isGuest || CK.autoFor === S.me.id) return;
    CK.autoFor = S.me.id;
    setTimeout(function () { ckOpen(false).catch(function () { /* */ }); }, 1800);
  }

  /* ===== 🔔 تذكير تسجيل الحضور (إشعار خارج التطبيق) ===== */
  var RVN = { asked: false };
  function rvLN() {
    var C = window.Capacitor;
    if (!C || !C.isNativePlatform || !C.isNativePlatform()) return null;
    return (C.Plugins && C.Plugins.LocalNotifications) || null;
  }
  function rvConfirmNotif() {
    return new Promise(function (resolve) {
      var o = document.createElement("div");
      o.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:24px;direction:rtl;font-family:sans-serif";
      var box = document.createElement("div");
      box.style.cssText = "background:#fff;color:#111;border-radius:14px;padding:22px;max-width:340px;width:100%";
      var t = document.createElement("h3"); t.style.cssText = "margin:0 0 10px;font-size:20px"; t.textContent = "تمكين إذن الإشعارات";
      var p = document.createElement("p"); p.style.cssText = "margin:0 0 18px;line-height:1.7;color:#333"; p.textContent = "اسمح بالإشعارات عشان نفكّرك بمكافأة تسجيل الحضور اليومية وتستلم هديتك كل يوم 🎁";
      var row = document.createElement("div"); row.style.cssText = "display:flex;gap:10px;justify-content:flex-start";
      function mk(txt, val, main) {
        var b = document.createElement("button"); b.textContent = txt;
        b.style.cssText = "border:0;background:none;font-size:16px;padding:8px 10px;color:" + (main ? "#7c3aed" : "#888") + ";font-weight:" + (main ? "700" : "400");
        b.onclick = function () { o.remove(); resolve(val); }; return b;
      }
      row.appendChild(mk("متابعة", true, true)); row.appendChild(mk("لاحقًا", false, false));
      box.appendChild(t); box.appendChild(p); box.appendChild(row); o.appendChild(box); document.body.appendChild(o);
    });
  }
  async function rvNotifGranted() {
    var LN = rvLN(); if (!LN) return false;
    var p = await LN.checkPermissions();
    if (p.display === "granted") return true;
    if (p.display === "denied") return false;
    if (RVN.pending) return RVN.pending;
    if (RVN.asked) return false;
    var today = new Date().toDateString();
    try { if (localStorage.getItem("rv_notif_skip") === today) return false; } catch (e) { /* */ }
    RVN.asked = true;
    RVN.pending = (async function () {
      var yes = await rvConfirmNotif();
      if (!yes) { try { localStorage.setItem("rv_notif_skip", today); } catch (e) { /* */ } return false; }
      var r = await LN.requestPermissions();
      return !!(r && r.display === "granted");
    })();
    var out = await RVN.pending; RVN.pending = null; return out;
  }
  function rvAt(daysAhead, hour) { var d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(hour, 0, 0, 0); return d; }
  async function rvSyncCheckinReminder() {
    try {
      var LN = rvLN();
      if (!LN || !CK.data || CK.data.enabled === false) return;
      if (!(await rvNotifGranted())) return;
      try { await LN.createChannel({ id: "checkin", name: "تذكير الحضور اليومي", description: "تذكير بمكافأة تسجيل الحضور", importance: 4, visibility: 1 }); } catch (e) { /* */ }
      try { await LN.cancel({ notifications: [{ id: 7001 }, { id: 7002 }, { id: 7003 }, { id: 7004 }, { id: 7005 }] }); } catch (e) { /* */ }
      var claimed = !!CK.data.claimedToday, now = Date.now(), times = [];
      if (!claimed) { var ev = rvAt(0, 20); if (rvAt(0, 10).getTime() <= now && ev.getTime() > now + 60000) times.push(ev); }
      for (var k = claimed ? 1 : 0; k < (claimed ? 5 : 4); k++) { var at = rvAt(k, 10); if (at.getTime() > now + 60000) times.push(at); }
      var list = times.slice(0, 5).map(function (at, i) {
        return { id: 7001 + i, title: "🎁 مكافأتك اليومية جاهزة", body: "ادخل سجّل حضورك واستلم هديتك قبل ما تفوتك!", channelId: "checkin", schedule: { at: at, allowWhileIdle: true } };
      });
      if (list.length) {
        try { await LN.schedule({ notifications: list }); }
        catch (e1) {
          /* أندرويد 12+ بيرفض التنبيه الدقيق من غير إذن — نجرّب جدولة عادية (بتتأخر دقايق بس بتوصل) */
          try { await LN.schedule({ notifications: list.map(function (n) { return Object.assign({}, n, { schedule: { at: n.schedule.at, allowWhileIdle: false } }); }) }); }
          catch (e2) { try { localStorage.setItem("rv_ck_err", String((e2 && e2.message) || e2)); } catch (e3) { /* */ } }
        }
      }
    } catch (e) { /* */ }
  }


  /* ===== 📲 إشعارات الجوال من لوحة التحكم (FCM) ===== */
  var RVP = { done: false };
  async function rvInitPush() {
    try {
      var C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
      var PN = C.Plugins && C.Plugins.PushNotifications; if (!PN || RVP.done) return;
      if (!(await rvNotifGranted())) return;
      RVP.done = true;
      try { await PN.createChannel({ id: "rv_admin", name: "رسائل الإدارة", description: "رسائل وتنبيهات من الإدارة", importance: 4, visibility: 1, sound: "default" }); } catch (e) { /* */ }
      PN.addListener("registration", function (t) {
        if (t && t.value) callEconomyApi("registerPush", { token: t.value }).catch(function () { /* */ });
      });
      PN.addListener("registrationError", function () { RVP.done = false; });
      await PN.register();
    } catch (e) { RVP.done = false; }
  }


  /* ===== 🎵 مشغّل موسيقى الغرفة (ملفات من جهازك) — تصميم بنفسجي 3D ===== */
  var RVM = { tracks: [], idx: -1, t: null, playing: false, vol: 50, mode: "all", view: "player", del: false, sel: {}, q: "", timer: null, seeking: false, busy: false, loaded: false };
  var RVM_DB = null;
  function rvmDb() {
    if (RVM_DB) return RVM_DB;
    RVM_DB = new Promise(function (ok, no) {
      try {
        var rq = indexedDB.open("rv_music", 1);
        rq.onupgradeneeded = function () { var d = rq.result; d.createObjectStore("meta", { keyPath: "id" }); d.createObjectStore("files"); };
        rq.onsuccess = function () { ok(rq.result); };
        rq.onerror = function () { no(rq.error); };
      } catch (e) { no(e); }
    });
    return RVM_DB;
  }
  function rvmLoadAll() {
    return rvmDb().then(function (d) {
      return new Promise(function (ok, no) {
        var rq = d.transaction("meta", "readonly").objectStore("meta").getAll();
        rq.onsuccess = function () { ok((rq.result || []).sort(function (a, b) { return (a.at || 0) - (b.at || 0); })); };
        rq.onerror = function () { no(rq.error); };
      });
    });
  }
  function rvmPut(meta, blob) {
    return rvmDb().then(function (d) {
      return new Promise(function (ok, no) {
        var tx = d.transaction(["meta", "files"], "readwrite");
        tx.objectStore("meta").put(meta); if (blob) tx.objectStore("files").put(blob, meta.id);
        tx.oncomplete = function () { ok(); }; tx.onerror = tx.onabort = function () { no(tx.error); };
      });
    });
  }
  function rvmPutMany(metas) {
    return rvmDb().then(function (d) {
      return new Promise(function (ok, no) {
        var tx = d.transaction("meta", "readwrite"), st = tx.objectStore("meta");
        metas.forEach(function (m) { st.put(m); });
        tx.oncomplete = function () { ok(); }; tx.onerror = tx.onabort = function () { no(tx.error); };
      });
    });
  }
  function rvmCacheFile(id, blob) {
    return rvmDb().then(function (d) {
      return new Promise(function (ok, no) {
        var tx = d.transaction("files", "readwrite"); tx.objectStore("files").put(blob, id);
        tx.oncomplete = function () { ok(); }; tx.onerror = tx.onabort = function () { no(tx.error); };
      });
    });
  }
  /* قراءة أغنية: من نسخة محفوظة في التطبيق، أو من موسيقى الجهاز (أندرويد) على دفعات */
  async function rvmGetBlob(m) {
    var b = await rvmGetFile(m.id); if (b) return b;
    if (m.src !== "dev") return null;
    var ML = rvmML(); if (!ML) return null;
    toast("جاري تجهيز الأغنية...");
    var parts = [], off = 0, CH = 1048576;
    for (;;) {
      var r = await ML.readChunk({ id: m.devId, offset: off, length: CH });
      var n = (r && r.n) || 0; if (!n) break;
      var bin = atob(r.data), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      parts.push(arr); off += n; if (n < CH) break;
    }
    if (!parts.length) return null;
    var blob = new Blob(parts, { type: "audio/mpeg" });
    try { await rvmCacheFile(m.id, blob); } catch (e) { /* */ }
    return blob;
  }
  function rvmML() {
    var C = window.Capacitor;
    if (!C || !C.isNativePlatform || !C.isNativePlatform()) return null;
    var P = C.Plugins && C.Plugins.MusicLibrary;
    return (P && P.list) ? P : null;
  }
  function rvmAsk(title, text) {
    return new Promise(function (resolve) {
      var o = document.createElement("div");
      o.style.cssText = "position:fixed;inset:0;z-index:2147483200;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:24px;direction:rtl;font-family:sans-serif";
      var box = document.createElement("div");
      box.style.cssText = "background:#fff;color:#111;border-radius:14px;padding:22px;max-width:340px;width:100%";
      var t = document.createElement("h3"); t.style.cssText = "margin:0 0 10px;font-size:20px"; t.textContent = title;
      var p = document.createElement("p"); p.style.cssText = "margin:0 0 18px;line-height:1.7;color:#333"; p.textContent = text;
      var row = document.createElement("div"); row.style.cssText = "display:flex;gap:10px";
      function mk(txt, val, main) { var b = document.createElement("button"); b.textContent = txt; b.style.cssText = "border:0;background:none;font-size:16px;padding:8px 10px;color:" + (main ? "#7c3aed" : "#888") + ";font-weight:" + (main ? "700" : "400"); b.onclick = function () { o.remove(); resolve(val); }; return b; }
      row.appendChild(mk("متابعة", true, true)); row.appendChild(mk("إلغاء", false, false));
      box.appendChild(t); box.appendChild(p); box.appendChild(row); o.appendChild(box); document.body.appendChild(o);
    });
  }
  /* زر "إضافة الموسيقى": على أندرويد يعرض كل أغاني الجهاز؛ غير كده يفتح اختيار الملفات */
  async function rvmOpenDevice() {
    var ML = rvmML();
    if (!ML) { rvmPick(); return; }
    try {
      var p = await ML.checkPermission();
      if (!p || !p.granted) {
        var yes = await rvmAsk("السماح بالوصول للموسيقى", "اسمح للتطبيق يشوف الأغاني اللي على جهازك عشان تضيفها كلها مرة واحدة 🎶");
        if (!yes) return;
        p = await ML.requestPermission();
        if (!p || !p.granted) { toast("لازم تسمح بالوصول للموسيقى من إعدادات الموبايل"); return; }
      }
      RVM.view = "dev"; RVM.dev = { items: [], sel: {}, q: "", loading: true }; rvmRender();
      var r = await ML.list();
      RVM.dev.items = ((r && r.items) || []).filter(function (it) { return it.size <= 40 * 1024 * 1024; });
      RVM.dev.loading = false;
    } catch (e) { toast("تعذر قراءة موسيقى الجهاز"); RVM.view = "list"; RVM.dev = null; }
    rvmRender();
  }
  function rvmDevNew() {
    var have = {}; RVM.tracks.forEach(function (t) { if (t.devId) have[t.devId] = 1; });
    var q = String((RVM.dev && RVM.dev.q) || "").trim().toLowerCase();
    return ((RVM.dev && RVM.dev.items) || []).filter(function (it) { return !have[it.id] && (!q || (it.title + " " + it.artist).toLowerCase().indexOf(q) >= 0); });
  }
  function rvmDevCount() { return Object.keys((RVM.dev && RVM.dev.sel) || {}).filter(function (k) { return RVM.dev.sel[k]; }).length; }
  function rvmDevListHtml() {
    if (!RVM.dev || RVM.dev.loading) return "<div class='rvm-empty'>جاري قراءة موسيقى جهازك... ⏳</div>";
    var L = rvmDevNew();
    if (!L.length) return "<div class='rvm-empty'>" + (RVM.dev.items.length ? "كل أغانيك اتضافت ✅" : "مفيش موسيقى على الجهاز") + "</div>";
    return L.slice(0, 400).map(function (it) {
      return "<div class='rvm-it' data-act='devpick' data-id='" + it.id + "'><span class='rvm-ck" + (RVM.dev.sel[it.id] ? " on" : "") + "'>" + (RVM.dev.sel[it.id] ? "✓" : "") + "</span><span class='n'>" + esc(it.title || "أغنية") + (it.artist ? " — " + esc(it.artist) : "") + "</span><span class='d'>" + rvmFmt(it.dur) + "</span></div>";
    }).join("") + (L.length > 400 ? "<div class='rvm-empty'>اعرض أكتر بالبحث (" + L.length + " أغنية)</div>" : "");
  }
  function rvmDevRefresh() { var l = $("rvm-dlist"); if (l) l.innerHTML = rvmDevListHtml(); var b = $("rvm-devgo"); if (b) b.textContent = "＋ إضافة المحدد (" + rvmDevCount() + ")"; }
  async function rvmDevAdd() {
    var ids = Object.keys(RVM.dev.sel).filter(function (k) { return RVM.dev.sel[k]; });
    if (!ids.length) { toast("اختار أغاني الأول"); return; }
    var byId = {}; RVM.dev.items.forEach(function (it) { byId[it.id] = it; });
    var metas = [], t0 = Date.now();
    ids.forEach(function (id, k) {
      var it = byId[id]; if (!it) return;
      metas.push({ id: "d" + it.id, devId: it.id, src: "dev", title: it.title || "أغنية", artist: it.artist || "", size: it.size, dur: it.dur, at: t0 + k });
    });
    try { await rvmPutMany(metas); metas.forEach(function (m) { RVM.tracks.push(m); }); } catch (e) { toast("تعذرت الإضافة"); return; }
    RVM.dev = null; RVM.view = "list"; rvmRender(); toast("تمت إضافة " + metas.length + " أغنية ✅");
  }
  function rvmDelIds(ids) {
    return rvmDb().then(function (d) {
      return new Promise(function (ok, no) {
        var tx = d.transaction(["meta", "files"], "readwrite");
        ids.forEach(function (id) { tx.objectStore("meta").delete(id); tx.objectStore("files").delete(id); });
        tx.oncomplete = function () { ok(); }; tx.onerror = tx.onabort = function () { no(tx.error); };
      });
    });
  }
  function rvmGetFile(id) {
    return rvmDb().then(function (d) {
      return new Promise(function (ok, no) {
        var rq = d.transaction("files", "readonly").objectStore("files").get(id);
        rq.onsuccess = function () { ok(rq.result || null); }; rq.onerror = function () { no(rq.error); };
      });
    });
  }
  function rvmFmt(s) { s = Math.max(0, Math.floor(Number(s) || 0)); var m = Math.floor(s / 60), x = s % 60; return m + ":" + (x < 10 ? "0" : "") + x; }
  function rvmProbe(file) {
    return new Promise(function (ok) {
      var u = "", a = new Audio(), done = false;
      function fin(d) { if (done) return; done = true; try { URL.revokeObjectURL(u); } catch (e) { /* */ } ok(d || 0); }
      try { u = URL.createObjectURL(file); } catch (e) { return fin(0); }
      a.preload = "metadata";
      a.onloadedmetadata = function () { fin(isFinite(a.duration) ? a.duration : 0); };
      a.onerror = function () { fin(0); };
      setTimeout(function () { fin(0); }, 6000);
      a.src = u;
    });
  }
  function rvmPick() {
    var inp = document.createElement("input");
    inp.type = "file"; inp.accept = "audio/*"; inp.multiple = true; inp.style.display = "none";
    inp.onchange = function () { var fs = Array.prototype.slice.call(inp.files || []); inp.remove(); rvmImport(fs); };
    document.body.appendChild(inp); inp.click();
  }
  async function rvmImport(fs) {
    var added = 0, skipped = 0;
    toast("جاري إضافة الموسيقى...");
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i];
      try {
        if (!/^audio\//.test(f.type || "") && !/\.(mp3|m4a|aac|wav|ogg|flac|opus|amr)$/i.test(f.name || "")) { skipped++; continue; }
        if (f.size > 40 * 1024 * 1024) { skipped++; continue; }
        var title = String(f.name || "أغنية").replace(/\.[^.]+$/, "");
        if (RVM.tracks.some(function (t) { return t.title === title && t.size === f.size; })) { skipped++; continue; }
        var dur = await rvmProbe(f);
        var meta = { id: "m" + Date.now() + Math.random().toString(36).slice(2, 7), title: title, size: f.size, dur: dur, at: Date.now() + i };
        await rvmPut(meta, f);
        RVM.tracks.push(meta); added++;
      } catch (e) { skipped++; }
    }
    toast(added ? ("تمت إضافة " + added + " أغنية ✅" + (skipped ? " (تخطّينا " + skipped + ")" : "")) : "ما اتضافش حاجة — اختار ملفات صوت أقل من 40 ميجا");
    rvmRender();
  }

  async function rvMusicHalt() {
    var t = RVM.t; RVM.t = null; RVM.playing = false;
    if (!t) return;
    try { t.stopProcessAudioBuffer(); } catch (e) { /* */ }
    try { if (voice.client && (voice.client.localTracks || []).indexOf(t) >= 0) await voice.client.unpublish([t]); } catch (e) { /* */ }
    try { t.stop(); t.close(); } catch (e) { /* */ }
  }
  function rvmCurRoom() { return getRoom(UI.roomId || UI.floatingRoomId); }
  async function rvmPlay(i) {
    if (RVM.busy) return;
    var m = RVM.tracks[i]; if (!m) return;
    var r = rvmCurRoom();
    if (!r || !canControlRoomMusic(r)) { toast("للمشرفين فقط"); return; }
    if (!global.AgoraRTC || !voice.client || voice.client.connectionState !== "CONNECTED") { toast("استنى لحد ما الصوت يتصل في الغرفة وجرّب تاني"); return; }
    if (seatIndexOf(r, S.me.id) < 0) { toast("اطلع على مايك الأول عشان الكل يسمع الموسيقى 🎤"); return; }
    RVM.busy = true;
    try {
      await rvMusicHalt();
      var blob = await rvmGetBlob(m);
      if (!blob) throw new Error("missing");
      var file = new File([blob], m.title + ".mp3", { type: blob.type || "audio/mpeg" });
      var t = await AgoraRTC.createBufferSourceAudioTrack({ source: file });
      try { t.setVolume(RVM.vol); } catch (e) { /* */ }
      t.on("source-state-change", function (st) { if (st === "stopped" && RVM.t === t) rvmEnded(); });
      t.startProcessAudioBuffer({ loop: RVM.mode === "one" });
      t.play();
      await voice.client.publish([t]);
      RVM.t = t; RVM.idx = i; RVM.playing = true;
      setRoomMusicRemote(r.id, { url: "", title: m.title, artist: "", playing: true, live: true, positionSec: 0, updatedAt: now() });
    } catch (e) { toast("تعذر تشغيل الملف ده"); await rvMusicHalt(); }
    RVM.busy = false; rvmRender();
  }
  function rvmNextIdx(dir) {
    var n = RVM.tracks.length; if (!n) return -1;
    if (RVM.mode === "shuffle" && n > 1) { var k; do { k = Math.floor(Math.random() * n); } while (k === RVM.idx); return k; }
    var c = RVM.idx < 0 ? 0 : RVM.idx;
    return (c + dir + n) % n;
  }
  function rvmEnded() { var n = rvmNextIdx(1); RVM.t = null; RVM.playing = false; if (n >= 0) rvmPlay(n); else rvmRender(); }
  async function rvmToggle() {
    if (!RVM.tracks.length) { rvmOpenDevice(); return; }
    if (!RVM.t) { rvmPlay(RVM.idx >= 0 ? RVM.idx : 0); return; }
    try {
      if (RVM.playing) { RVM.t.pauseProcessAudioBuffer(); RVM.playing = false; }
      else { RVM.t.resumeProcessAudioBuffer(); RVM.playing = true; }
    } catch (e) { /* */ }
    rvmRender();
  }
  async function rvmStopAll() {
    await rvMusicHalt();
    var r = rvmCurRoom();
    if (r && canControlRoomMusic(r)) setRoomMusicRemote(r.id, { url: "", title: "", artist: "", playing: false, positionSec: 0, updatedAt: now() });
    rvmRender();
  }

  function rvmCss() {
    if ($("rvm-css")) return;
    var s = document.createElement("style"); s.id = "rvm-css";
    s.textContent =
      "#rvm{position:fixed;inset:0;z-index:99990;display:flex;align-items:flex-end;background:rgba(10,0,30,.62);direction:rtl;font-family:inherit;-webkit-tap-highlight-color:transparent}" +
      "#rvm .rvm-p{width:100%;border-radius:30px 30px 0 0;background:radial-gradient(120% 70% at 50% 0%,#6d28d9 0%,#3b0f78 42%,#140033 100%);color:#fff;padding:12px 18px calc(22px + env(safe-area-inset-bottom,0px));box-shadow:0 -12px 44px rgba(124,58,237,.5),inset 0 2px 0 rgba(255,255,255,.22);position:relative;max-height:92vh;overflow:hidden}" +
      "#rvm .rvm-p.list{height:88vh;display:flex;flex-direction:column}" +
      "#rvm .rvm-h{width:46px;height:5px;border-radius:9px;background:rgba(255,255,255,.35);margin:0 auto 10px}" +
      "#rvm .rvm-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}" +
      "#rvm .rvm-top h3{margin:0;font-size:19px;text-shadow:0 2px 0 rgba(0,0,0,.4)}" +
      "#rvm .rvm-link{border:0;background:none;color:#e9d5ff;font-size:15px;padding:6px 8px;cursor:pointer}" +
      "#rvm .rvm-disc{width:176px;height:176px;margin:10px auto 14px;border-radius:50%;position:relative;background:radial-gradient(circle,#12002e 0 15%,#e9d5ff 15.5% 17.5%,transparent 18%),repeating-radial-gradient(circle,rgba(0,0,0,.22) 0 2px,transparent 2px 5px),conic-gradient(from 30deg,#7c3aed,#d8b4fe,#4c1d95,#a855f7,#6d28d9,#c084fc,#7c3aed);box-shadow:0 20px 28px rgba(0,0,0,.55),0 0 40px rgba(168,85,247,.65),inset 0 -10px 16px rgba(0,0,0,.5),inset 0 8px 12px rgba(255,255,255,.3);animation:rvmspin 5s linear infinite;animation-play-state:paused}" +
      "#rvm .rvm-disc.on{animation-play-state:running}" +
      "#rvm .rvm-disc:before{content:'';position:absolute;inset:0;border-radius:50%;background:linear-gradient(135deg,rgba(255,255,255,.4) 0%,transparent 38%,transparent 62%,rgba(255,255,255,.14) 100%)}" +
      "#rvm .rvm-disc:after{content:'\\1F3B5';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:38px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.7))}" +
      "@keyframes rvmspin{to{transform:rotate(360deg)}}" +
      "#rvm .rvm-ttl{text-align:center;font-size:18px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 2px 0 rgba(0,0,0,.45);margin:0 6px 2px}" +
      "#rvm .rvm-sub{text-align:center;color:#d8b4fe;font-size:13px;margin-bottom:14px}" +
      "#rvm .rvm-row2{display:flex;align-items:center;gap:10px;direction:ltr;margin:8px 0}" +
      "#rvm .rvm-row2 small{min-width:38px;text-align:center;color:#e9d5ff;font-size:12px}" +
      "#rvm input[type=range]{-webkit-appearance:none;appearance:none;flex:1;height:10px;border-radius:9px;outline:none;background:linear-gradient(90deg,#e9d5ff,#a855f7) 0/var(--p,0%) 100% no-repeat,rgba(0,0,0,.45);box-shadow:inset 0 2px 4px rgba(0,0,0,.6),0 1px 0 rgba(255,255,255,.18)}" +
      "#rvm input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0,#e9d5ff 30%,#9333ea 80%);box-shadow:0 4px 8px rgba(0,0,0,.55),0 0 12px rgba(168,85,247,.9)}" +
      "#rvm .rvm-ctl{display:flex;align-items:center;justify-content:space-between;direction:ltr;margin:16px 4px 4px}" +
      "#rvm .rvm-b{border:0;cursor:pointer;color:#fff;font-size:20px;width:50px;height:50px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,#c9a7ff 0%,#8b3dff 48%,#4c1d95 100%);box-shadow:0 6px 0 #2e1065,0 12px 18px rgba(124,58,237,.55),inset 0 2px 0 rgba(255,255,255,.65),inset 0 -3px 6px rgba(0,0,0,.35);transition:transform .08s,box-shadow .08s}" +
      "#rvm .rvm-b:active{transform:translateY(4px);box-shadow:0 2px 0 #2e1065,0 4px 8px rgba(124,58,237,.5),inset 0 2px 0 rgba(255,255,255,.5),inset 0 -2px 4px rgba(0,0,0,.35)}" +
      "#rvm .rvm-b.big{width:80px;height:80px;font-size:32px}" +
      "#rvm .rvm-b.dim{background:linear-gradient(180deg,#5b3a9c,#2a1260);box-shadow:0 5px 0 #14002e,0 9px 14px rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.3)}" +
      "#rvm .rvm-add{display:block;width:100%;border:0;cursor:pointer;color:#fff;font-size:18px;font-weight:700;height:56px;border-radius:30px;margin-top:12px;background:linear-gradient(180deg,#c9a7ff 0%,#8b3dff 48%,#4c1d95 100%);box-shadow:0 6px 0 #2e1065,0 12px 20px rgba(124,58,237,.55),inset 0 2px 0 rgba(255,255,255,.65),inset 0 -3px 6px rgba(0,0,0,.35)}" +
      "#rvm .rvm-add:active{transform:translateY(4px);box-shadow:0 2px 0 #2e1065,0 4px 8px rgba(124,58,237,.5)}" +
      "#rvm .rvm-add.red{background:linear-gradient(180deg,#ff9aa8,#e11d48 50%,#881337);box-shadow:0 6px 0 #4c0519,0 12px 20px rgba(225,29,72,.5),inset 0 2px 0 rgba(255,255,255,.55)}" +
      "#rvm .rvm-q{width:100%;box-sizing:border-box;height:46px;border-radius:24px;border:0;padding:0 16px;margin:8px 0 6px;color:#fff;background:rgba(0,0,0,.35);box-shadow:inset 0 3px 6px rgba(0,0,0,.55),0 1px 0 rgba(255,255,255,.15);font-size:15px;outline:none}" +
      "#rvm .rvm-q::placeholder{color:#b794f4}" +
      "#rvm .rvm-list{flex:1;overflow-y:auto;margin:4px -6px 0;padding:0 6px}" +
      "#rvm .rvm-it{display:flex;align-items:center;gap:10px;padding:13px 10px;border-radius:16px;margin:6px 0;cursor:pointer;background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,.04));box-shadow:0 3px 0 rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.2)}" +
      "#rvm .rvm-it.cur{background:linear-gradient(180deg,#8b3dff,#4c1d95);box-shadow:0 3px 0 #2e1065,0 0 16px rgba(168,85,247,.7),inset 0 1px 0 rgba(255,255,255,.5)}" +
      "#rvm .rvm-it .n{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px}" +
      "#rvm .rvm-it .d{color:#d8b4fe;font-size:12px}" +
      "#rvm .rvm-ck{width:22px;height:22px;border-radius:7px;border:2px solid #d8b4fe;display:flex;align-items:center;justify-content:center;font-size:14px;flex:none}" +
      "#rvm .rvm-ck.on{background:#a855f7;border-color:#fff}" +
      "#rvm .rvm-empty{text-align:center;color:#d8b4fe;padding:26px 8px;line-height:1.8}";
    document.head.appendChild(s);
  }
  function rvmPct(el) { if (!el) return; var mx = Number(el.max) || 100; el.style.setProperty("--p", (Number(el.value) / mx * 100) + "%"); }
  function rvmFiltered() {
    var q = String(RVM.q || "").trim().toLowerCase();
    var out = []; RVM.tracks.forEach(function (t, i) { if (!q || String(t.title).toLowerCase().indexOf(q) >= 0) out.push(i); });
    return out;
  }
  function rvmListHtml() {
    var ids = rvmFiltered();
    if (!ids.length) return "<div class='rvm-empty'>" + (RVM.tracks.length ? "مفيش نتايج" : "لسه مفيش موسيقى 🎶<br>دوس \"إضافة الموسيقى\" واختار أغانيك من الجهاز") + "</div>";
    return ids.map(function (i) {
      var t = RVM.tracks[i], cur = i === RVM.idx && RVM.t;
      return "<div class='rvm-it" + (cur ? " cur" : "") + "' data-act='pick' data-i='" + i + "'>" +
        (RVM.del ? "<span class='rvm-ck" + (RVM.sel[t.id] ? " on" : "") + "'>" + (RVM.sel[t.id] ? "✓" : "") + "</span>" : "") +
        "<span class='n'>" + (cur ? (RVM.playing ? "▶ " : "⏸ ") : "🎵 ") + esc(t.title) + "</span><span class='d'>" + (t.dur ? rvmFmt(t.dur) : "") + "</span></div>";
    }).join("");
  }
  function rvmRender() {
    var o = $("rvm"); if (!o) return;
    var p = o.querySelector(".rvm-p"); if (!p) return;
    var m = RVM.tracks[RVM.idx], playingNow = !!(RVM.t && RVM.playing);
    if (RVM.view === "dev" && RVM.dev) {
      p.className = "rvm-p list";
      p.innerHTML = "<div class='rvm-h'></div><div class='rvm-top'><button class='rvm-link' data-act='devback' type='button'>›</button><h3>موسيقى الجهاز</h3><button class='rvm-link' data-act='devall' type='button'>تحديد الكل</button></div>" +
        "<input class='rvm-q' id='rvm-dq' placeholder='🔍 البحث في أغاني الجهاز' value='" + esc(RVM.dev.q) + "'><div class='rvm-list' id='rvm-dlist'>" + rvmDevListHtml() + "</div>" +
        "<button class='rvm-add' id='rvm-devgo' data-act='devgo' type='button'>＋ إضافة المحدد (" + rvmDevCount() + ")</button>" +
        "<button class='rvm-link' data-act='devfiles' type='button' style='width:100%;margin-top:6px'>📁 اختيار من الملفات بدل كده</button>";
      return;
    }
    if (RVM.view === "list") {
      var nSel = Object.keys(RVM.sel).filter(function (k) { return RVM.sel[k]; }).length;
      p.className = "rvm-p list";
      p.innerHTML = "<div class='rvm-h'></div><div class='rvm-top'><button class='rvm-link' data-act='back' type='button'>›</button><h3>قائمة تشغيل</h3><button class='rvm-link' data-act='deltog' type='button'>" + (RVM.del ? "تم" : "حذف") + "</button></div>" +
        "<input class='rvm-q' id='rvm-q' placeholder='🔍 البحث عن الموسيقى' value='" + esc(RVM.q) + "'><div class='rvm-list' id='rvm-list'>" + rvmListHtml() + "</div>" +
        (RVM.del ? "<button class='rvm-add red' data-act='delgo' type='button'>" + (RVM.delAsk ? "تأكيد الحذف (" + nSel + ")" : "حذف المحدد (" + nSel + ")") + "</button>" : "<button class='rvm-add' data-act='add' type='button'>＋ إضافة الموسيقى</button>");
      return;
    }
    p.className = "rvm-p";
    var dur = RVM.t ? (RVM.t.duration || (m && m.dur) || 0) : (m ? m.dur : 0);
    p.innerHTML = "<div class='rvm-h'></div><div class='rvm-top'><button class='rvm-link' data-act='close' type='button'>✕</button><h3>🎵 موسيقى الغرفة</h3><button class='rvm-link' data-act='stop' type='button'>" + (RVM.t ? "⏹ إيقاف" : "") + "</button></div>" +
      "<div class='rvm-disc" + (playingNow ? " on" : "") + "'></div>" +
      "<div class='rvm-ttl'>" + (m && RVM.t ? esc(m.title) : (RVM.tracks.length ? "اختار أغنية للتشغيل" : "مفيش موسيقى لسه")) + "</div>" +
      "<div class='rvm-sub'>" + (RVM.t ? "بتتسمع لكل اللي في الغرفة 🔊" : "من ملفات جهازك") + "</div>" +
      "<div class='rvm-row2'><small id='rvm-cur'>0:00</small><input type='range' id='rvm-seek' min='0' max='1000' value='0'><small id='rvm-dur'>" + rvmFmt(dur) + "</small></div>" +
      "<div class='rvm-row2'><span>🔈</span><input type='range' id='rvm-vol' min='0' max='100' value='" + RVM.vol + "'><small id='rvm-volv'>" + RVM.vol + "%</small></div>" +
      "<div class='rvm-ctl'><button class='rvm-b dim' data-act='list' type='button'>☰</button><button class='rvm-b' data-act='prev' type='button'>⏮</button><button class='rvm-b big' data-act='toggle' type='button'>" + (playingNow ? "⏸" : "▶") + "</button><button class='rvm-b' data-act='next' type='button'>⏭</button><button class='rvm-b dim' data-act='mode' type='button'>" + (RVM.mode === "one" ? "🔂" : RVM.mode === "shuffle" ? "🔀" : "🔁") + "</button></div>" +
      (RVM.tracks.length ? "" : "<button class='rvm-add' data-act='add' type='button'>＋ إضافة الموسيقى</button>");
    rvmPct($("rvm-vol")); rvmPct($("rvm-seek"));
  }
  function rvmTick() {
    var o = $("rvm"); if (!o) return;
    if (RVM.view !== "player" || !RVM.t || RVM.seeking) return;
    var t = RVM.t, d = t.duration || 0, c = t.currentTime || 0;
    var sk = $("rvm-seek"), cu = $("rvm-cur"), du = $("rvm-dur");
    if (sk && d) { sk.value = Math.min(1000, Math.round(c / d * 1000)); rvmPct(sk); }
    if (cu) cu.textContent = rvmFmt(c);
    if (du && d) du.textContent = rvmFmt(d);
  }
  function rvmClose() {
    if (RVM.timer) { clearInterval(RVM.timer); RVM.timer = null; }
    var o = $("rvm"); if (o) o.remove();
  }
  function rvMusicBack() { if (RVM.view === "dev") { RVM.dev = null; RVM.view = "list"; rvmRender(); } else if (RVM.view === "list") { RVM.view = "player"; RVM.del = false; RVM.delAsk = false; RVM.sel = {}; rvmRender(); } else rvmClose(); }
  async function rvMusicOpen() {
    rvmCss();
    if (!window.indexedDB) { toast("الجهاز ده مش بيدعم حفظ الموسيقى"); return; }
    rvmClose();
    var o = document.createElement("div"); o.id = "rvm";
    o.innerHTML = "<div class='rvm-p'></div>";
    document.body.appendChild(o);
    RVM.view = "player"; RVM.del = false; RVM.delAsk = false; RVM.sel = {}; RVM.q = "";
    if (!RVM.loaded) { try { RVM.tracks = await rvmLoadAll(); RVM.loaded = true; } catch (e) { toast("تعذر قراءة مكتبة الموسيقى"); } }
    if (RVM.idx >= RVM.tracks.length) RVM.idx = -1;
    rvmRender();
    o.addEventListener("click", function (e) {
      if (e.target === o) { rvmClose(); return; }
      var b = e.target.closest("[data-act]"); if (!b) return;
      var a = b.getAttribute("data-act");
      if (a === "close") rvmClose();
      else if (a === "back") rvMusicBack();
      else if (a === "list") { RVM.view = "list"; rvmRender(); }
      else if (a === "add") rvmOpenDevice();
      else if (a === "devback") { RVM.dev = null; RVM.view = "list"; rvmRender(); }
      else if (a === "devfiles") { RVM.dev = null; RVM.view = "list"; rvmRender(); rvmPick(); }
      else if (a === "devall") {
        if (!RVM.dev || RVM.dev.loading) return;
        var L = rvmDevNew(), allOn = L.length && L.every(function (it) { return RVM.dev.sel[it.id]; });
        L.forEach(function (it) { RVM.dev.sel[it.id] = !allOn; }); rvmDevRefresh();
      }
      else if (a === "devpick") { var did = b.getAttribute("data-id"); if (RVM.dev) { RVM.dev.sel[did] = !RVM.dev.sel[did]; rvmDevRefresh(); } }
      else if (a === "devgo") rvmDevAdd();
      else if (a === "toggle") rvmToggle();
      else if (a === "stop") rvmStopAll();
      else if (a === "prev") { var n = rvmNextIdx(-1); if (n >= 0) rvmPlay(n); }
      else if (a === "next") { var n2 = rvmNextIdx(1); if (n2 >= 0) rvmPlay(n2); }
      else if (a === "mode") { RVM.mode = RVM.mode === "all" ? "one" : RVM.mode === "one" ? "shuffle" : "all"; toast(RVM.mode === "one" ? "تكرار أغنية واحدة 🔂" : RVM.mode === "shuffle" ? "تشغيل عشوائي 🔀" : "تكرار الكل 🔁"); rvmRender(); }
      else if (a === "deltog") { RVM.del = !RVM.del; RVM.delAsk = false; RVM.sel = {}; rvmRender(); }
      else if (a === "pick") {
        var i = Number(b.getAttribute("data-i")), t = RVM.tracks[i]; if (!t) return;
        if (RVM.del) { RVM.sel[t.id] = !RVM.sel[t.id]; RVM.delAsk = false; rvmRender(); }
        else { RVM.view = "player"; rvmPlay(i); rvmRender(); }
      } else if (a === "delgo") {
        var ids = Object.keys(RVM.sel).filter(function (k) { return RVM.sel[k]; });
        if (!ids.length) { toast("اختار أغاني للحذف"); return; }
        if (!RVM.delAsk) { RVM.delAsk = true; rvmRender(); return; }
        (async function () {
          var cur = RVM.tracks[RVM.idx];
          if (cur && ids.indexOf(cur.id) >= 0) await rvmStopAll();
          try { await rvmDelIds(ids); } catch (e) { toast("تعذر الحذف"); }
          RVM.tracks = RVM.tracks.filter(function (t) { return ids.indexOf(t.id) < 0; });
          RVM.idx = -1; RVM.del = false; RVM.delAsk = false; RVM.sel = {}; rvmRender(); toast("تم الحذف 🗑️");
        })();
      }
    });
    o.addEventListener("input", function (e) {
      var el = e.target;
      if (el.id === "rvm-dq") { if (RVM.dev) { RVM.dev.q = el.value; rvmDevRefresh(); } }
      else if (el.id === "rvm-q") { RVM.q = el.value; var l = $("rvm-list"); if (l) l.innerHTML = rvmListHtml(); }
      else if (el.id === "rvm-vol") { RVM.vol = Number(el.value) || 0; rvmPct(el); var v = $("rvm-volv"); if (v) v.textContent = RVM.vol + "%"; if (RVM.t) { try { RVM.t.setVolume(RVM.vol); } catch (er) { /* */ } } }
      else if (el.id === "rvm-seek") { RVM.seeking = true; rvmPct(el); var d = RVM.t ? (RVM.t.duration || 0) : 0, cu = $("rvm-cur"); if (cu && d) cu.textContent = rvmFmt(Number(el.value) / 1000 * d); }
    });
    o.addEventListener("change", function (e) {
      if (e.target.id === "rvm-seek") {
        var d = RVM.t ? (RVM.t.duration || 0) : 0;
        if (RVM.t && d) { try { RVM.t.seekAudioBuffer(Number(e.target.value) / 1000 * d); } catch (er) { /* */ } }
        RVM.seeking = false;
      }
    });
    if (RVM.timer) clearInterval(RVM.timer);
    RVM.timer = setInterval(rvmTick, 400);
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
    on("pf-badges-list", function (e) {
      var h = e.target.closest('[data-badge-hide]');
      if (h) { setBadgeHide(h.getAttribute('data-badge-hide'), h.getAttribute('data-hide') === '1'); return; }
      var b = e.target.closest('[data-badge-action]'); if (!b) return;
      setUserBadge(b.getAttribute('data-badge-action') === 'remove' ? 0 : Number(b.getAttribute('data-badge-id')));
    });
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
    on("facebook-login-btn", signInWithFacebookApp);
    on("guest-login-btn", startWithoutGoogle);
    on("ob-submit-btn", completeOnboarding);
    on("ob-birth", obAgeWarn, "change");
    on("ob-birth", obAgeWarn, "input");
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
    
    on("room-leave-top", function () { rvExitAsk(); });
    on("room-send", sendRoomMsg);
    on("room-input", function (e) { if (e.key === "Enter") sendRoomMsg(); }, "keydown");
    on("chat-back", function () { closeDM(); });
    on("chat-send", sendDM);
    on("chat-input", function (e) { if (e.key === "Enter") sendDM(); }, "keydown");
    on("floating-room-orb", function (e) { if (e.target.id !== "floating-orb-leave") openRoom(UI.floatingRoomId); });
    on("floating-orb-leave", function (e) { e.stopPropagation(); leaveRoom(true); });
    on("pf-admin-btn", function () { location.href = "admin.html"; });
    on("pf-agent-btn", function () { openAgentPanel(); });
    on("pf-superadmin-btn", function () { openSuperAdminPanel(); });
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
    /* 🔔 أول ما أي مستخدم (جديد أو قديم) يفتح التطبيق نطلب منه إذن الإشعارات */
    setTimeout(function () { try { rvNotifGranted().catch(function () { /* */ }); } catch (e) { /* */ } }, 2500);
    if (isGuestSession()) setGuestSession(false);
    if (cloudOk && cloud.auth) {
      cloud.auth.getRedirectResult().catch(function () {});
      cloud.auth.onAuthStateChanged(function (u) {
        if (u && u.isAnonymous) { try { cloud.auth.signOut(); } catch (e) { /* */ } hideSplash(); showAuthGate(true, "login"); }
        else if (u) handleAuthenticatedUser(u);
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
  var RBG_DEFAULT_IMG = "data:image/webp;base64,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";
  var RBG = { roomId: "", data: null, timer: null, def: "", defLoaded: false };
  function rbgApply() {
    var layer = $("room-bg-layer"); if (!layer) return;
    clearTimeout(RBG.timer);
    var d = RBG.data, ok = !!(d && d.image && Number(d.expiresAt) > Date.now());
    /* الخلفية الأساسية للغرفة: لو مفيش خلفية مشتراة سارية بتظهر الافتراضية (الإدارة تقدر تغيّرها من app_settings/roomDefaultBackground/image) */
    var img = ok ? String(d.image) : String(RBG.def || RBG_DEFAULT_IMG);
    var rvEl = $("room-view"); if (rvEl) rvEl.classList.toggle("has-bg", !!img);
    if (img) {
      layer.style.backgroundImage = 'url("' + img.replace(/"/g, "") + '")';
      layer.classList.add("on");
    } else { layer.classList.remove("on"); layer.style.backgroundImage = ""; }
    if (ok) {
      var left = Number(d.expiresAt) - Date.now();
      RBG.timer = setTimeout(rbgApply, Math.min(left + 500, 2147000000));
    }
  }
  function rbgWatch(roomId) {
    offDb("roomBg"); RBG.roomId = roomId || ""; RBG.data = null; rbgApply();
    if (!roomId || !cloud.on || !cloud.db) return;
    if (!RBG.defLoaded) {
      RBG.defLoaded = true;
      cloud.db.ref("app_settings/roomDefaultBackground").once("value").then(function (s) {
        var v = s.val(); if (v && typeof v.image === "string" && /^(https?:\/\/|data:image\/|\.?\/?[\w\-\/.]+\.(webp|png|jpe?g))/i.test(v.image)) { RBG.def = v.image; rbgApply(); }
      }).catch(function () { /* */ });
    }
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
    var kickTs = Number(r.kicks && r.kicks[me]) || 0;
    if (kickTs && Math.abs(Date.now() - kickTs) < KICK_BLOCK_MS && !isRoomModOrOwner(r, me)) { toast("تم طردك من هذه الغرفة مؤقتاً، حاول بعد شوية"); return; }
    UI.kickSeenRoom = "";
    if (isBlockedEitherWay(r.owner)) { toast(hasBlockedUser(r.owner) ? "أنت حاظر صاحب الغرفة، الغي الحظر الأول" : "صاحب الغرفة مسجل عنده حظر ليك"); return; }
    if (r.passcode && !isRoomModOrOwner(r, me)) {
      var p = global.prompt("\u0643\u0644\u0645\u0629 \u0633\u0631 \u0627\u0644\u063a\u0631\u0641\u0629");
      if (p !== r.passcode) { toast("\u0643\u0644\u0645\u0629 \u0627\u0644\u0633\u0631 \u063a\u064a\u0631 \u0635\u062d\u064a\u062d\u0629"); return; }
    }
    UI.roomId = id; UI.roomSessionStart = now(); snapChatBase(r);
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
    UI.chatBase = null; rbgWatch(""); UI.roomId = null; UI.floatingRoomId = null; offDb("giftFx"); offDb("entryFx"); efReset(); ytDestroy();
    $("room-view").classList.remove("open");
    updateOverlayLock(); renderFloatingOrb(); renderCurrentPage(); try { RVMN.on = true; rvMicNotifSync(); } catch (e0) { /* */ }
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
    rcPillTouch(r);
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

  function ensureRcStyle() {
    if ($("rc-style")) return;
    var st = document.createElement("style"); st.id = "rc-style";
    st.textContent =
      "#rc-page{position:fixed;inset:0;z-index:640;background:#0a0a0c;color:#fff;display:flex;flex-direction:column;align-items:center;direction:rtl;font-family:inherit;padding:calc(env(safe-area-inset-top,0px) + 14px) 22px calc(env(safe-area-inset-bottom,0px) + 18px);overflow:auto}" +
      "#rc-page .rc-x{align-self:flex-start;width:44px;height:44px;border:0;background:none;color:#fff;font-size:30px;line-height:1;cursor:pointer}" +
      "#rc-page .rc-photo{margin-top:clamp(20px,8vh,70px);width:min(46vw,190px);aspect-ratio:1;border-radius:28px;background:#1c1c20;display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden;color:#7d7d86}" +
      "#rc-page .rc-photo img{width:100%;height:100%;object-fit:cover;display:block}" +
      "#rc-page .rc-photo svg{width:42%;height:42%}" +
      "#rc-page .rc-lbl{align-self:stretch;margin-top:34px;font-size:20px;font-weight:800}" +
      "#rc-page .rc-in{align-self:stretch;margin-top:14px;background:transparent;border:0;border-bottom:1px solid #2c2c33;color:#fff;font-size:17px;padding:12px 0;outline:none;font-family:inherit}" +
      "#rc-page .rc-in::placeholder{color:#8b8b95}" +
      "#rc-page .rc-cnt{align-self:stretch;text-align:left;direction:ltr;color:#6f6f78;font-size:15px;margin-top:8px}" +
      "#rc-page .rc-go{margin-top:46px;width:min(100%,330px);padding:17px;border:0;border-radius:999px;background:linear-gradient(90deg,#6d28d9,#a855f7);color:#fff;font-size:19px;font-weight:800;cursor:pointer;font-family:inherit}" +
      "#rc-page .rc-go:disabled{background:linear-gradient(90deg,#2e1065,#4c1d95);color:#cfc3ea;opacity:.75}" +
      "#rc-page .rc-hint{margin-top:14px;font-size:12px;color:#8b8b95;text-align:center}";
    document.head.appendChild(st);
  }
  function closeRoomCreatePage() { var p = $("rc-page"); if (p && p.parentNode) p.parentNode.removeChild(p); }
  function createRoomSheet() {
    var mine = myOwnedRoom();
    if (mine) { toast("عندك غرفة بالفعل — دخلناك عليها"); openRoom(mine.id); return; }
    if (UI.isGuest || !cloud.on) { toast("سجّل الدخول لإنشاء غرفة"); return; }
    if (S.appSettings && S.appSettings.allowCreateRoom === false) { toast("إنشاء الغرف متوقف حالياً"); return; }
    ensureRcStyle(); closeRoomCreatePage();
    var CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.6-2.4h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.3" r="3.6"/><circle cx="17.6" cy="10.4" r=".6" fill="currentColor"/></svg>';
    var pg = document.createElement("div"); pg.id = "rc-page";
    pg.innerHTML = '<button type="button" class="rc-x" aria-label="إغلاق">✕</button>' +
      '<label class="rc-photo" for="rc-photo-input" id="rc-prev">' + CAM + '</label><input id="rc-photo-input" type="file" accept="image/*" class="hidden" />' +
      '<div class="rc-lbl">اسم الغرفة</div>' +
      '<input id="rc-name" class="rc-in" maxlength="16" autocomplete="off" placeholder="لا يمكن أكثر من 16 حرف" />' +
      '<div class="rc-cnt" id="rc-cnt">0/16</div>' +
      '<button type="button" class="rc-go" id="rc-go" disabled>إنشاء غرفة</button>' +
      '<div class="rc-hint">لكل عضو غرفة واحدة فقط، ومش هتقدر تحذفها بعد كده</div>';
    document.body.appendChild(pg);
    var photoData = "";
    function refresh() {
      var n = clean($("rc-name").value || "").trim();
      $("rc-cnt").textContent = ($("rc-name").value || "").length + "/16";
      $("rc-go").disabled = !(n && photoData);
    }
    pg.querySelector(".rc-x").onclick = closeRoomCreatePage;
    $("rc-name").oninput = refresh;
    $("rc-photo-input").onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      readImageFileAsDataUrl(f, 800, 0.85).then(function (d) {
        photoData = d; $("rc-prev").innerHTML = '<img src="' + d + '" alt="" />'; refresh();
      }).catch(function (e) { toast((e && e.message) || "تعذر قراءة الصورة"); });
    };
    $("rc-go").onclick = async function () {
      var name = clean($("rc-name").value || "").trim();
      if (!name) { toast("اكتب اسم الغرفة"); return; }
      if (!photoData) { toast("اختار صورة للغرفة"); return; }
      if (myOwnedRoom()) { toast("عندك غرفة بالفعل"); return; }
      var btn = this; btn.disabled = true;
      var n = 10, id = "room_" + S.me.id;
      var payload = { name: name, desc: "", cat: "chat", owner: S.me.id, seatCount: n, seats: makeSeats(n), micApprovalMode: false, priv: false, passcode: "", locked: false, adminOrder: 1000, created: Date.now(), color: Math.floor(Math.random() * COVERS.length), icon: Math.floor(Math.random() * COVER_ICONS.length), roomPhoto: photoData };
      try {
        var res = await roomRef(id).transaction(function (cur) { return cur === null ? payload : undefined; });
        if (!res || !res.committed) { toast("عندك غرفة بالفعل"); btn.disabled = false; return; }
        try { cloud.db.ref("userRoomIndex/" + S.me.id).set(id).catch(function () { /* */ }); } catch (e2) { /* */ }
        S.rooms = dedupeRoomsList([normalizeRoom(id, Object.assign({}, payload, { created: now() }))].concat(S.rooms || []));
        updateMyRoomCard(); closeRoomCreatePage(); openRoom(id);
      } catch (e) { toast("تعذر إنشاء الغرفة — راجع قواعد Firebase"); btn.disabled = false; }
    };
    setTimeout(function () { try { $("rc-name").focus(); } catch (e) { /* */ } }, 250);
  }

  function roomMenuSheet() {
    var r = getRoom(UI.roomId); if (!r) return;
    var mod = isRoomModOrOwner(r, S.me.id), owner = r.owner === S.me.id;
    openSheet("<h3>\u062e\u064a\u0627\u0631\u0627\u062a \u0627\u0644\u063a\u0631\u0641\u0629</h3><div class='actlist'>" +
      "<button id='rm-spk' type='button'>" + (UI.roomSpeakerMuted ? "\ud83d\udd0a \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0633\u0645\u0627\u0639\u0629" : "\ud83d\udd07 \u0643\u062a\u0645 \u0627\u0644\u0633\u0645\u0627\u0639\u0629") + "</button>" +
      (mod ? "<button id='rm-appr' type='button'>\u270b \u0637\u0644\u0628 \u0627\u0644\u0645\u0627\u064a\u0643: " + (r.micApprovalMode ? "\u0645\u0641\u0639\u0651\u0644" : "\u0645\u062a\u0648\u0642\u0641") + "</button>" : "") +
      (owner ? "<button id='rm-clear' type='button'>\ud83e\uddf9 \u0645\u0633\u062d \u0627\u0644\u062f\u0631\u062f\u0634\u0629 \u0644\u0644\u062c\u0645\u064a\u0639</button>" : "") +
      (owner ? "<button id='rm-name' type='button'>\u270f\ufe0f \u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0627\u0633\u0645</button>" : "") + "</div>");
    $("rm-spk").onclick = function () { closeSheet(); UI.roomSpeakerMuted = !UI.roomSpeakerMuted; applyRoomSpeakerMuteState(); };
    if ($("rm-appr")) $("rm-appr").onclick = function () { closeSheet(); roomRef(r.id).child("micApprovalMode").set(!r.micApprovalMode); };
    if ($("rm-clear")) $("rm-clear").onclick = function () {
      closeSheet();
      if (!global.confirm("\u0645\u0633\u062d \u0643\u0644 \u0627\u0644\u0631\u0633\u0627\u0626\u0644 \u0645\u0646 \u0627\u0644\u063a\u0631\u0641\u0629 \u0646\u0647\u0627\u0626\u064a\u0627\u064b\u061f \u0645\u062d\u062f\u0634 \u0647\u064a\u0634\u0648\u0641\u0647\u0627 \u062a\u0627\u0646\u064a.")) return;
      var p = (cloud.on && cloud.db && !UI.isGuest) ? roomRef(r.id).child("msgs").remove() : Promise.resolve();
      Promise.resolve(p).then(function () { r.msgs = []; renderRoomChat(); toast("\ud83e\uddf9 \u062a\u0645 \u0645\u0633\u062d \u0627\u0644\u062f\u0631\u062f\u0634\u0629"); saveLocal(); })
        .catch(function () { toast("\u062a\u0639\u0630\u0631 \u0645\u0633\u062d \u0627\u0644\u062f\u0631\u062f\u0634\u0629"); });
    };
    if ($("rm-name")) $("rm-name").onclick = function () { closeSheet(); var n = clean(global.prompt("\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u062c\u062f\u064a\u062f", r.name) || "").trim(); if (n) roomRef(r.id).child("name").set(n); };
  }

  function renderPresenceStack(r) {
    var box = $("pa-stack"); if (!box || !r) return;
    var ids = getRoomParticipantIds(r), total = ids.length;
    var show = ids.slice(-3).reverse();
    var paHtml = show.map(function (id) {
      var u = resolveLiveUser(id), n = esc((u.name || "?").charAt(0));
      return u.photo ? '<i class="pa-av" style="background-image:url(' + "'" + esc(u.photo) + "'" + ')"></i>' : '<i class="pa-av pa-ini">' + n + '</i>';
    }).join("") + (total > 3 ? '<i class="pa-av pa-more">+' + (total - 3) + '</i>' : "");
    if (box.__rvHtml !== paHtml || !box.firstChild) { box.innerHTML = paHtml; box.__rvHtml = paHtml; }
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
  /* تنسيق المؤثرات: مؤثر كبير واحد في المرة (هدية كاملة أو دخولية)، ومؤثرات الحظ تستنى */
  var gfUntil = 0, luckyUntil = 0;
  /* أثناء هدايا الحظ: نقفل أي مؤثر كبير شغال ونمنع الجديد لمدة 10 ثواني */
  function startLuckyMode() {
    luckyUntil = Date.now() + 10000; gfUntil = 0;
    Array.prototype.forEach.call(document.querySelectorAll("#rv-gfx-layer .gfull"), function (n) { n.parentNode.removeChild(n); });
    efReset();
  }
  function bigFxBusy() { return efActive === 1 || Date.now() < gfUntil; }
  function clearLuckyFx() {
    Array.prototype.forEach.call(document.querySelectorAll("#rv-lfx-rows,.rv-lfx-i,#rv-lp,#rv-lm"), function (n) { n.parentNode.removeChild(n); });
  }
  function playGiftFull(ev) {
    if (!UI.roomId || Date.now() < luckyUntil) return;
    if (/^\s*(ال)?[اأ]سد\s*$/.test(String(ev.n || ""))) return; /* مؤثر الأسد ملغي */
    if (bigFxBusy()) { if (!ev.tries || ev.tries < 20) { ev.tries = (ev.tries || 0) + 1; setTimeout(function () { playGiftFull(ev); }, 500); } return; }
    gfUntil = Date.now() + ((Number(ev.p) || 0) >= 2000 ? 5300 : 3700);
    clearLuckyFx();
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
      '';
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
  function isLuckyFxEvent(ev) {
    if (!ev) return false;
    if (ev.lk === 1 || ev.lk === true || ev.lucky === true || ev.type === "lucky") return true;
    var cfg = LUCKY && LUCKY.gifts && ev.gid != null ? LUCKY.gifts[ev.gid] : null;
    return !!(cfg && cfg.enabled === true);
  }
  function playGiftFx(ev) {
    var id = UI.roomId;
    if (!ev || !id) return;
    /* هدايا الحظ لا تعرض أي مؤثرات شاشة أو صور متحركة أو شرارات */
    if (isLuckyFxEvent(ev)) return;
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
      '';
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
    if (isLuckyFxEvent(ev)) return;
    var t = Date.now();
    giftFxNext = Math.max(giftFxNext, t);
    var d = giftFxNext - t;
    if (d > (ev.lk ? 2600 : 2600)) return; /* طابور تأثيرات طويل = هنج: نتجاهل الزيادة */
    giftFxNext += ev.lk ? 650 : 2400; /* لو رميت على أكتر من واحد: بتظهر واحدة ورا التانية */
    setTimeout(function () { playGiftFx(ev); }, d);
  }
  var gfxSeen = {}, gfxSeenN = 0;
  function attachGiftFx(id) {
    offDb("giftFx"); gfxSeen = {}; gfxSeenN = 0;
    if (!cloud.on || !cloud.db) return;
    var q = roomRef(id).child("giftFx").limitToLast(30), ready = false;
    onDb("giftFx", q, "child_added", function (snap) {
      /* كل حدث يتنفذ مرة واحدة بس — حتى لو Firebase رجّعه تاني لما النافذة اتحركت */
      if (gfxSeen[snap.key]) return;
      gfxSeen[snap.key] = 1; if (++gfxSeenN > 400) { gfxSeen = {}; gfxSeenN = 0; }
      if (!ready) return;
      var ev = snap.val();
      if (ev) {
        if (ev.emo) { if (S && S.me && String(ev.uid) !== String(S.me.id)) showEmotion(ev); }
        else if (ev.lc) showLuckyFx(ev); else queueGiftFx(ev);
      }
    });
    q.once("value").then(function () { ready = true; }).catch(function () { ready = true; });
  }
  /* ===== مؤثرات هدية الحظ (خفيفة): هدايا فردية طايرة للمقاعد + شرائط كومبو =====
     كله transform/opacity بس (بيشتغل على الـ GPU) وبحد أقصى للعناصر، فمفيش تهنيج. */
  var lfxCombo = {}, lfxLive = 0, lfxRows = {}, LFX_MAX = 18, lastLuckyMsg = 0;
  function broadcastLuckyFx(r, g, to, res, qty, price, nAll) {
    var k = g.id + ">" + to, now = Date.now(), c = lfxCombo[k];
    c = lfxCombo[k] = { n: (c && now - c.t < 8000 ? c.n : 0) + qty, t: now };
    var pay = Number(res && res.payout) || 0;
    var ev = { lc: 1, from: S.me.id, to: to, fromName: S.me.name || "", toName: resolveLiveUser(to).name || "",
      gid: g.id, e: g.e || "🎁", img: g.image || "", n: g.n || "", p: price, lk: 0, fs: 0, snd: "",
      all: nAll > 1 ? 1 : 0, q: Math.min(qty, 6), c: c.n, win: pay, t: serverTs() };
    if (!cloud.on || !cloud.db) { showLuckyFx(ev); return; }
    var ref = roomRef(r.id).child("giftFx").push();
    ref.set(ev).then(function () { setTimeout(function () { ref.remove().catch(function () { /* */ }); }, 15000); })
      .catch(function () { showLuckyFx(ev); });
  }
  function ensureLuckyFxStyle() {
    if ($("rv-lfx-style")) return;
    var st = document.createElement("style"); st.id = "rv-lfx-style";
    st.textContent =
      "#rv-lfx-rows{position:fixed;right:6px;top:56%;z-index:9991;pointer-events:none;display:flex;flex-direction:column;align-items:flex-end;gap:5px;max-width:92vw;direction:rtl}" +
      ".lfx-r{display:flex;align-items:center;gap:6px;height:36px;padding:2px 2px 2px 12px;border-radius:40px;border:1.5px solid #ffd45a;background:linear-gradient(270deg,#7a1fe0,#3a0b86 60%,rgba(58,11,134,.45));box-shadow:0 0 10px rgba(170,80,255,.6);color:#fff;font-weight:900;font-size:10px;will-change:transform,opacity}" +
      ".lfx-r .av{width:30px;height:30px;border-radius:50%;border:1.5px solid #ffd45a;background:#2a0766 center/cover no-repeat;flex:none}" +
      ".lfx-r .tx{display:flex;flex-direction:column;line-height:1.2;min-width:0;max-width:26vw}" +
      ".lfx-r .tx span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".lfx-r .g{width:24px;height:24px;object-fit:contain;font-size:19px;line-height:24px;text-align:center;flex:none}" +
      ".lfx-r .w{color:#ffe14d;font-size:12px;direction:ltr;white-space:nowrap}" +
      ".lfx-r .x{color:#ffd45a;font-size:20px;font-style:italic;text-shadow:0 2px 0 #7a4300;direction:ltr;display:inline-block;padding-right:4px}" +
      ".rv-lfx-i{position:fixed;left:0;top:0;z-index:9990;pointer-events:none;object-fit:contain;text-align:center;will-change:transform,opacity}" +
      "#rv-lm{position:fixed;left:50%;top:27%;z-index:9993;pointer-events:none;width:210px;margin-left:-105px;text-align:center;direction:rtl;font-weight:900;color:#fff;will-change:transform,opacity}" +
      "#rv-lm .m{position:relative;width:138px;height:138px;margin:26px auto 0;border-radius:50%;background:radial-gradient(circle at 50% 30%,#f0abfc,#a21caf 55%,#581c87);border:6px solid #fbbf24;box-shadow:0 0 0 3px #7a4300,0 6px 16px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;justify-content:center}" +
      "#rv-lm .c{position:absolute;top:-30px;font-size:42px;line-height:1}#rv-lm .n{font-size:56px;line-height:1;color:#fff8d6;text-shadow:0 3px 0 #92400e}" +
      "#rv-lm .t{font-size:15px;background:#d97706;border-radius:10px;padding:0 12px;margin-top:2px}" +
      "#rv-lm .rb{position:relative;margin:-16px auto 0;width:196px;padding:5px 0;background:linear-gradient(#fcd34d,#d97706);border-radius:8px;color:#4a1d00;font-size:18px;box-shadow:0 3px 0 #7a4300}" +
      "#rv-lm .a{margin-top:8px;font-size:24px;color:#ffe14d;text-shadow:0 2px 4px #000}";
    document.head.appendChild(st);
  }
  function lfxIcon(ev) {
    var isImg = /^(https?:|data:image\/|\.\/)/.test(String(ev.img || ""));
    var n = document.createElement(isImg ? "img" : "span");
    if (isImg) { n.src = ev.img; n.alt = ""; n.decoding = "async"; } else n.textContent = ev.e || "🎁";
    return n;
  }
  function lfxSeatPt(uid) {
    var grid = $("room-seats"); if (!grid || !uid) return null;
    var all = grid.querySelectorAll(".seat"), hit = null, k;
    for (k = 0; k < all.length; k++) if (all[k].getAttribute("data-uid") === String(uid)) { hit = all[k]; break; }
    if (!hit) { var r0 = getRoom(UI.roomId), ix = r0 ? seatIndexOf(r0, uid) : -1; if (ix >= 0) hit = grid.querySelector('[data-seat="' + ix + '"]'); }
    if (!hit) return null;
    var o = hit.querySelector(".seat-orb") || hit, bb = o.getBoundingClientRect();
    if (!bb.width && !bb.height) return null;
    return { x: bb.left + bb.width / 2, y: bb.top + bb.height / 2, w: bb.width };
  }
  /* هدية طايرة فردية من المرسل لمقعد المستلم (للمرسل بتشتغل فوراً قبل رد السيرفر) */
  function luckyFly(ev) {
    if (!UI.roomId || document.hidden || !ev) return;
    ensureLuckyFxStyle();
    var W = global.innerWidth, H = global.innerHeight;
    var n = 1; /* هدية واحدة طايرة لكل مستلم في كل إرسال */
    if (lfxLive + n > LFX_MAX) n = LFX_MAX - lfxLive;
    if (n <= 0) return;
    var dst = lfxSeatPt(ev.to) || { x: W / 2, y: H * 0.3, w: 60 };
    var isSelf = String(ev.from) === String(ev.to), sp = isSelf ? null : lfxSeatPt(ev.from);
    var sx = sp ? sp.x : W / 2, sy = sp ? sp.y : H * 0.86;
    var s = Math.round(Math.max(28, Math.min(dst.w * 0.75, W * 0.13)));
    for (var i = 0; i < n; i++) (function (i) {
      var el = lfxIcon(ev); el.className = "rv-lfx-i";
      el.style.width = el.style.height = s + "px"; el.style.fontSize = Math.round(s * 0.8) + "px";
      if (!el.animate) return;
      document.body.appendChild(el); lfxLive++;
      var x0 = sx - s / 2, y0 = sy - s / 2, x1 = dst.x - s / 2, y1 = dst.y - s / 2;
      var mx = (x0 + x1) / 2 + (i % 2 ? 36 : -36), my = Math.min(y0, y1) - 60;
      var a = el.animate([
        { transform: "translate3d(" + x0 + "px," + y0 + "px,0) scale(.4)", opacity: 0 },
        { transform: "translate3d(" + mx + "px," + my + "px,0) scale(1.1)", opacity: 1, offset: 0.45 },
        { transform: "translate3d(" + x1 + "px," + y1 + "px,0) scale(.8)", opacity: 1, offset: 0.9 },
        { transform: "translate3d(" + x1 + "px," + y1 + "px,0) scale(.3)", opacity: 0 }
      ], { duration: 1400, delay: i * 130, easing: "cubic-bezier(.4,0,.3,1)", fill: "both" });
      a.onfinish = a.oncancel = function () { if (el.parentNode) { el.parentNode.removeChild(el); lfxLive = Math.max(0, lfxLive - 1); } };
    })(i);
  }
  function lfxRowDrop(key, instant) {
    var R = lfxRows[key]; if (!R) return;
    clearTimeout(R.tm); delete lfxRows[key];
    var el = R.el; if (!el.parentNode) return;
    if (instant || !el.animate) { el.parentNode.removeChild(el); return; }
    var a = el.animate([{ transform: "translateX(0)", opacity: 1 }, { transform: "translateX(100%)", opacity: 0 }], { duration: 220, fill: "forwards" });
    a.onfinish = function () { if (el.parentNode) el.parentNode.removeChild(el); };
  }
  /* شريط تركواز: المرسل + المستلم/جميع الميك + الهدية + عدّاد الكومبو + الربح (بيتحدث مكانه بدل ما يتكرر) */
  function lfxRow(ev) {
    var host = $("rv-lfx-rows");
    if (!host) { host = document.createElement("div"); host.id = "rv-lfx-rows"; document.body.appendChild(host); }
    var key = ev.from + ">" + ev.gid + ">" + (ev.all ? "all" : ev.to), R = lfxRows[key];
    /* شريط واحد بس: أي هدية جديدة بتشيل اللي قبلها فوراً، وأي شريط عالق بيتنضف */
    Object.keys(lfxRows).forEach(function (k) { if (k !== key) lfxRowDrop(k, true); });
    Array.prototype.forEach.call(host.querySelectorAll(".lfx-r"), function (n) { if (!R || n !== R.el) { if (n.parentNode) n.parentNode.removeChild(n); } });
    var win = Number(ev.win) || 0, cnt = Number(ev.c) || 1;
    if (R && R.el.parentNode) { R.win += win; R.n = Math.max(R.n, cnt); }
    else {
      var el = document.createElement("div"); el.className = "lfx-r";
      el.innerHTML = '<i class="av"></i><div class="tx"><span></span><span></span></div><span class="gi"></span><b class="w"></b><b class="x"></b>';
      el.querySelector(".tx span").textContent = ev.fromName || "مستخدم";
      el.querySelectorAll(".tx span")[1].textContent = ev.all ? "جميع الميك" : "إلى " + (ev.toName || "");
      var gi = lfxIcon(ev); gi.className = "g"; el.replaceChild(gi, el.querySelector(".gi"));
      var photo = String(resolveLiveUser(ev.from).photo || "");
      if (/^(https?:|data:image\/)/.test(photo)) el.firstChild.style.backgroundImage = 'url("' + photo.replace(/["\\\n]/g, "") + '")';
      host.appendChild(el);
      R = lfxRows[key] = { el: el, n: cnt, win: win, tm: setTimeout(function () { lfxRowDrop(key); }, 3200) };
      if (el.animate) el.animate([{ transform: "translateX(100%)", opacity: 0 }, { transform: "translateX(0)", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,1,.3,1)" });
    }
    var xe = R.el.querySelector(".x"), we = R.el.querySelector(".w");
    xe.textContent = "×" + R.n;
    we.textContent = R.win > 0 ? "+" + fmtCoins(R.win) + " 🪙" : "";
    if (xe.animate) xe.animate([{ transform: "scale(1.5)" }, { transform: "scale(1)" }], { duration: 200, easing: "ease-out" });
    clearTimeout(R.tm); R.tm = setTimeout(function () { lfxRowDrop(key); }, 3200);
  }
  var lfxSeen = {};
  function showLuckyFx(ev) {
    if (!UI.roomId || document.hidden || !ev) return;
    var dk = (ev.from || "") + ">" + (ev.to || "") + ">" + (ev.gid || "") + ">" + (ev.c || 0) + ">" + (ev.t || "");
    if (typeof ev.t === "number" || ev.t) { if (lfxSeen[dk]) return; lfxSeen[dk] = 1; var ks = Object.keys(lfxSeen); if (ks.length > 60) delete lfxSeen[ks[0]]; }
    startLuckyMode();
    ensureLuckyFxStyle();
    if (String(ev.from) !== String(S.me && S.me.id)) luckyFly(ev); /* أنا طيّرتها فوراً وقت الضغط */
    lfxRow(ev);
  }
  function broadcastGiftFx(r, g, to) {
    /* لا ننشر أحداث مؤثرات لهدايا الحظ؛ شريط الفوز ورسالة النتيجة مستقلان */
    if (isLuckyGift(g) || (g && g.luck && g.luck.enabled === true)) return;
    var ev = {
      from: S.me.id, to: to, fromName: S.me.name || "", toName: resolveLiveUser(to).name || "",
      gid: g.id, e: g.e || "🎁", img: g.image || "", n: g.n || "", p: Number(g.p) || 0, lk: 0, snd: g.sound || "", fs: g.full === false ? 0 : 1, t: serverTs()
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
  /* ===== شريط الفوز بهدايا الحظ (Lucky Win Banner) — تصميم CSS احترافي بدون صور ===== */
  var gbQueue = [], gbBusy = false, gbSeen = {};
  function ensureGiftBannerStyle() {
    if ($("rv-gb-style")) return;
    var st = document.createElement("style"); st.id = "rv-gb-style";
    st.textContent = "#rv-gb-layer{position:fixed;left:0;right:0;top:0;z-index:100000;pointer-events:none;display:flex;justify-content:center;padding-top:calc(env(safe-area-inset-top,0px) + 6px)}.rv-wb{position:relative;flex:none;width:min(98vw,460px);aspect-ratio:1100/339;background:url(./lucky-banner.webp) center/100% 100% no-repeat;container-type:inline-size;will-change:transform}.rv-wb .av{position:absolute;left:76.62%;top:23.04%;width:17.63%;height:57.23%;border-radius:50%;background:#2a0766 center/cover no-repeat;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:5cqw;z-index:-1}.rv-wb .tx{position:absolute;left:12.01%;top:36.90%;width:58.21%;height:36.60%;direction:rtl;display:flex;flex-direction:column;justify-content:center;text-align:center;color:#fff;font-weight:900;font-size:3.5cqw;line-height:1.35;text-shadow:0 1px 3px #000}.rv-wb .tx div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rv-wb b{color:#ffe27a}#rv-lp{position:fixed;left:50%;top:50%;z-index:9999;pointer-events:none;will-change:transform;width:min(50vw,220px,32vh);aspect-ratio:800/835;transform:translate(-50%,-50%);background:url(./lucky-popup.webp) center/100% 100% no-repeat;container-type:inline-size}#rv-lp .bd{position:absolute;left:7.65%;top:44.62%;width:84.79%;height:49.40%;direction:rtl;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-weight:900;text-shadow:0 2px 4px #000}#rv-lp .h{color:#7dff8a;font-size:9cqw}#rv-lp .a{color:#ffe14d;font-size:15cqw;line-height:1.2}#rv-lp .s{font-size:5.5cqw}";
    document.head.appendChild(st);
    ["./lucky-banner.webp", "./lucky-popup.webp"].forEach(function (u) { new Image().src = u; });
  }
  /* اختصار المبلغ: 1500 → 1.5K ، 2000000 → 2M */
  function l77Short(n) {
    n = Math.floor(Number(n) || 0);
    function t(v) { return String(Math.round(v * 10) / 10).replace(/\.0$/, ""); }
    if (n >= 1e9) return t(n / 1e9) + "B";
    if (n >= 1e6) return t(n / 1e6) + "M";
    if (n >= 1e3) return t(n / 1e3) + "K";
    return String(n);
  }
  function ensureL77BannerStyle() {
    if ($("rv-l77b-style")) return;
    var st = document.createElement("style"); st.id = "rv-l77b-style";
    st.textContent = "#rv-gb-layer .rv-lw{position:relative;flex:none;width:min(96vw,440px);height:56px;box-sizing:border-box;display:flex;align-items:center;gap:9px;direction:rtl;padding:0 8px;border-radius:99px;background:linear-gradient(90deg,#2a0a52 0%,#6a1db8 50%,#2a0a52 100%);border:2px solid #ffd45a;box-shadow:0 0 0 2px rgba(255,212,90,.25),0 6px 20px rgba(0,0,0,.55),0 0 22px rgba(168,85,247,.55);color:#fff;will-change:transform;overflow:hidden}#rv-gb-layer .rv-lw::before{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.22) 50%,transparent 65%);transform:translateX(-120%);animation:rvLwShine 1.6s ease-in-out .5s 1}@keyframes rvLwShine{to{transform:translateX(120%)}}#rv-gb-layer .rv-lw .av{flex:none;width:42px;height:42px;border-radius:50%;border:2.5px solid #ffd45a;background:#2a0766 center/cover no-repeat;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:15px;box-shadow:0 2px 8px rgba(0,0,0,.5)}#rv-gb-layer .rv-lw .tx{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}#rv-gb-layer .rv-lw .nm{font-weight:900;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px #000}#rv-gb-layer .rv-lw .sb{font-weight:800;font-size:11px;color:#ffe9a8;white-space:nowrap}#rv-gb-layer .rv-lw .sy{flex:none;width:34px;height:34px;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}#rv-gb-layer .rv-lw .am{flex:none;display:flex;align-items:center;gap:5px;background:rgba(0,0,0,.38);border:1.5px solid rgba(255,212,90,.7);border-radius:99px;padding:3px 10px 3px 4px;font-weight:900;font-size:16px;color:#ffe14d;text-shadow:0 1px 3px #000}#rv-gb-layer .rv-lw .co{width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff4b0,#f5b400 60%,#b97800);box-shadow:0 1px 3px rgba(0,0,0,.6);display:grid;place-items:center;font-size:10px;color:#a15d00;line-height:1}";
    document.head.appendChild(st);
  }
  /* شريط فوز LUCKY 77: صورة + اسم + مبلغ (K/M) مع عملة صغيرة */
  function gbBuildL77(ev) {
    ensureL77BannerStyle();
    var fn = String(ev.fromName || "") || "مستخدم", photo = String(ev.fromPhoto || "");
    var ok = /^(https?:|data:image\/)/.test(photo) && !/['"()\\\s]/.test(photo);
    var sy = ""; try { sy = (global.RVGames && global.RVGames.symImg && global.RVGames.symImg(ev.sym)) || ""; } catch (e) { sy = ""; }
    var el = document.createElement("div"); el.className = "rv-lw";
    el.innerHTML = '<div class="av">' + (ok ? "" : esc(initials(fn))) + '</div>' +
      '<div class="tx"><div class="nm">' + esc(fn) + '</div><div class="sb">🎰 ربح في LUCKY 77' + (Number(ev.inner) > 1 ? ' · x' + esc(String(ev.inner)) : '') + '</div></div>' +
      (sy ? '<img class="sy" alt="" src="' + sy + '">' : '') +
      '<div class="am"><span class="co">★</span><span>' + l77Short(Number(ev.win) || 0) + '</span></div>';
    if (ok) el.firstChild.style.backgroundImage = "url('" + photo + "')";
    return el;
  }
  /* شريط فوز TEEN PATTI / ROCKET CRASH: صورة + اسم + مبلغ (K/M) — نفس شكل شريط LUCKY 77 */
  function gbBuildGame(ev) {
    ensureL77BannerStyle();
    if (!$("rv-gm-style")) {
      var gs = document.createElement("style"); gs.id = "rv-gm-style";
      gs.textContent = "#rv-gb-layer .rv-lw .em{flex:none;font-size:28px;line-height:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}";
      document.head.appendChild(gs);
    }
    var isCrash = ev.kind === "crash";
    var fn = String(ev.fromName || "") || "مستخدم", photo = String(ev.fromPhoto || "");
    var ok = /^(https?:|data:image\/)/.test(photo) && !/['"()\\\s]/.test(photo);
    var sub = isCrash ? "🚀 ربح في ROCKET CRASH" + (Number(ev.mult) > 0 ? " · x" + esc(String(ev.mult)) : "") : "🃏 ربح في TEEN PATTI";
    var el = document.createElement("div"); el.className = "rv-lw";
    el.innerHTML = '<div class="av">' + (ok ? "" : esc(initials(fn))) + '</div>' +
      '<div class="tx"><div class="nm">' + esc(fn) + '</div><div class="sb">' + sub + '</div></div>' +
      '<div class="em">' + (isCrash ? "🚀" : "🃏") + '</div>' +
      '<div class="am"><span class="co">★</span><span>' + l77Short(Number(ev.win) || 0) + '</span></div>';
    if (ok) el.firstChild.style.backgroundImage = "url('" + photo + "')";
    return el;
  }
  function gbBuild(ev) {
    if (ev && (ev.kind === "tpt" || ev.kind === "crash")) return gbBuildGame(ev);
    if (ev && ev.kind === "l77") return gbBuildL77(ev);
    var fu = (ev.from && resolveLiveUser(ev.from)) || {};
    var fn = ev.fromName || fu.name || "مستخدم", photo = String(ev.fromPhoto || fu.photo || "");
    var ok = /^(https?:|data:image\/)/.test(photo) && !/['"()\\\s]/.test(photo);
    var wins = Number(ev.wins) || 1;
    var el = document.createElement("div"); el.className = "rv-wb";
    var qty = Math.max(1, Number(ev.qty) || 1);
    var line1, line2;
    if (Number(ev.win) > 0) {
      line1 = '<b>' + esc(fn) + '</b> أرسل ' + esc(ev.n || "هدية حظ");
      line2 = 'وكسب <b>' + fmtCoins(Number(ev.win)) + '</b> عملة' + (wins > 1 ? ' · فاز ' + wins + ' مرات' : '');
    } else {
      line1 = '<b>' + esc(fn) + '</b> أرسل ' + esc(ev.n || "هدية") + (qty > 1 ? ' ×' + qty : '') + (ev.toName ? ' إلى <b>' + esc(ev.toName) + '</b>' : '');
      line2 = 'بقيمة <b>' + fmtCoins((Number(ev.p) || 0) * qty) + '</b> عملة';
    }
    el.innerHTML = '<div class="av">' + (ok ? "" : esc(initials(fn))) + '</div><div class="tx"><div>' + line1 + '</div><div>' + line2 + '</div></div>';
    if (ok) el.firstChild.style.backgroundImage = "url('" + photo + "')";
    return el;
  }
  function gbNext() {
    if (gbBusy || !gbQueue.length) return;
    gbBusy = true;
    var ev = gbQueue.shift(), done = false;
    ensureGiftBannerStyle();
    var layer = $("rv-gb-layer");
    if (!layer) { layer = document.createElement("div"); layer.id = "rv-gb-layer"; document.body.appendChild(layer); }
    var el = gbBuild(ev); layer.appendChild(el);
    function end() { if (done) return; done = true; if (el.parentNode) el.parentNode.removeChild(el); gbBusy = false; setTimeout(gbNext, 150); }
    if (!el.animate) { setTimeout(end, 2000); return; }
    /* دخول من الشمال 0.6ث ← وقوف 2ث ← خروج من اليمين 0.6ث */
    var a = el.animate([
      { transform: "translateX(-110vw)", easing: "cubic-bezier(.16,1,.3,1)" },
      { transform: "translateX(0)", offset: 0.1875 },
      { transform: "translateX(0)", offset: 0.8125, easing: "cubic-bezier(.7,0,.84,0)" },
      { transform: "translateX(110vw)" }
    ], { duration: 3200, fill: "both" });
    a.onfinish = end; setTimeout(end, 3600);
  }
  /* نافذة "هدية الحظ" في نص الشاشة: للفائز فقط */
  var lpTimer = 0;
  function showLuckyPopup(res) {
    if (!res || !(Number(res.payout) > 0) || res.refunded > 0) return;
    if (bigFxBusy()) { setTimeout(function () { showLuckyPopup(res); }, 600); return; }
    ensureGiftBannerStyle();
    var old = $("rv-lp"); if (old) old.parentNode.removeChild(old);
    clearTimeout(lpTimer);
    var el = document.createElement("div"); el.id = "rv-lp";
    el.innerHTML = '<div class="bd"><div class="h">ربحت</div><div class="a">' + fmtCoins(Number(res.payout)) + ' 🪙</div>' +
      (Number(res.wins) > 0 ? '<div class="s">فوز ' + Number(res.wins) + ' مرات</div>' : '') +
      (res.cost != null ? '<div class="s">سعر الهدايا: -' + fmtCoins(Number(res.cost)) + '</div>' : '') +
      (res.net != null && Number(res.net) !== Number(res.payout) ? '<div class="s">الصافي في محفظتك: ' + (Number(res.net) >= 0 ? '+' : '-') + fmtCoins(Math.abs(Number(res.net))) + '</div>' : '') +
      (res.bal != null ? '<div class="s">رصيدك الآن: ' + fmtCoins(Number(res.bal)) + ' 🪙</div>' : '') + '</div>';
    document.body.appendChild(el);
    /* دخول من الشمال ← وقوف في نص الشاشة ← خروج من اليمين */
    var gone = function () { if (el.parentNode) el.parentNode.removeChild(el); };
    if (el.animate) {
      var pa = el.animate([
        { transform: "translate(calc(-50% - 110vw),-50%)", easing: "cubic-bezier(.16,1,.3,1)" },
        { transform: "translate(-50%,-50%)", offset: 0.2 },
        { transform: "translate(-50%,-50%)", offset: 0.8, easing: "cubic-bezier(.7,0,.84,0)" },
        { transform: "translate(calc(-50% + 110vw),-50%)" }
      ], { duration: 2800, fill: "both" });
      pa.onfinish = gone;
    }
    lpTimer = setTimeout(gone, 3300);
  }
  function queueGiftBanner(ev) {
    var isWin = !!ev && Number(ev.win) > 0;
    var isGift = !!ev && !ev.kind && ev.win == null && !!ev.giftId && Number(ev.p) > 0; /* هدية عادية */
    if (!isWin && !isGift) return;
    var key = ev.k || ((ev.from || "") + ">" + (ev.to || "") + ":" + (ev.giftId || ev.gid || "") + ":" + (ev.t || ""));
    if (gbSeen[key]) return; gbSeen[key] = 1;
    /* منع تكرار نفس الهدية (السيرفر + الكلاينت بيكتبوا نفس الحدث): نفس المرسل/المستلم/الهدية خلال 4 ثواني = شريط واحد */
    var sig = (ev.from || "") + ">" + (ev.to || "") + ":" + (ev.giftId || ev.gid || "") + ":" + Number(ev.win), tn = Date.now();
    if (isWin && gbSeen["sig:" + sig] && tn - gbSeen["sig:" + sig] < 4000) return;
    gbSeen["sig:" + sig] = tn;
    if (isWin) gbQueue = gbQueue.filter(function (q) { return !(Number(q.win) > 0 && q.from && q.from === ev.from && (q.giftId || q.gid) === (ev.giftId || ev.gid)); });
    if (gbQueue.length >= 8) gbQueue.shift(); /* منع التكدس */
    gbQueue.push(ev); gbNext();
  }
  function attachGiftBanner() {
    offDb("giftBanner");
    if (!cloud.on || !cloud.db) return;
    var q = cloud.db.ref("giftBanners").limitToLast(10), ready = false, offset = 0;
    onDb("giftBanner", cloud.db.ref(".info/serverTimeOffset"), "value", function (s) { offset = Number(s.val()) || 0; });
    onDb("giftBanner", q, "child_added", function (snap) {
      if (!ready) return;
      var ev = snap.val(); if (!ev) return;
      if (typeof ev.t === "number" && Math.abs(Date.now() + offset - ev.t) > 90000) return; /* حدث قديم */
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
  var EF_CAR_SND = "data:audio/mpeg;base64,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aKOPgHDQsKhkyLC+WCQqK1ihI1FW/1CqahdMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7csS1A9IBbtCmJNFAAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV";
  var EF_BUILTIN = { id: "builtin", imageUrl: EF_CAR_IMG, soundUrl: EF_CAR_SND, durationSec: 5 };
  var EF_FALLBACK_MS = 5000, EF_DEDUPE_MS = 600000, EF_QUEUE_MAX = 4, EF_IMG_WAIT_MS = 7000, EF_VID_WAIT_MS = 12000;
  var efQueue = [], efActive = 0, efLast = {}, efTok = 0, efAudio = null, efAudioUnlocked = false, efTimer = null;
  function efOkUrl(u) { u = String(u || ""); return /^(https:\/\/|\.\/|data:image\/)/.test(u); }
  /* 🎬 دخولية فيديو: mp4 / webm / mov (أو أي رابط Cloudinary تحت /video/upload/) */
  function efIsVid(u) { u = String(u || ""); return /\.(mp4|webm|mov|m4v)(\?[^#]*)?(#.*)?$/i.test(u) || /^https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\//i.test(u); }
  /* صورة مصغّرة خفيفة لفيديو Cloudinary (إطار أول ثانية كـ jpg صغير) — من غير ما نشغّل فيديو في القوائم عشان الموبايل ما يتقلش */
  function efThumbUrl(url) {
    var m = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(.+?)\.(mp4|webm|mov|m4v)(\?[^#]*)?(#.*)?$/i.exec(String(url || ""));
    return m ? m[1] + "so_0,w_240,c_limit,q_auto/" + m[2] + ".jpg" : "";
  }
  function efMediaHTML(url, cls, alt) {
    if (efIsVid(url)) {
      var t = efThumbUrl(url);
      return '<span style="position:absolute;inset:0;display:grid;place-items:center;font-size:38px;opacity:.85">🎬</span>' +
        (t ? '<img class="' + cls + '" src="' + esc(t) + '" alt="' + esc(alt || "") + '" loading="lazy" decoding="async" onerror="this.style.display=\'none\'">' : "");
    }
    return '<img class="' + cls + '" src="' + esc(url) + '" alt="' + esc(alt || "") + '" loading="lazy" decoding="async">';
  }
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
      ".rv-ef-car{opacity:var(--op,1)}.rv-ef-emoji{opacity:var(--op,1)}video.rv-ef-car{filter:none!important;background:transparent}" +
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
          (imgUrl ? (efIsVid(imgUrl) ? '<video class="rv-ef-car" draggable="false" playsinline webkit-playsinline preload="auto" disablepictureinpicture src="' + esc(imgUrl) + '"></video>' : '<img class="rv-ef-car" alt="" draggable="false" src="' + esc(imgUrl) + '" />') : '<div class="rv-ef-emoji">🏎️</div>') +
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
    if (efIsVid(url)) { cb(true); return; } /* الفيديو: ما نستناش تحميل مسبق (الموبايل بيتجاهل preload) — الفشل بيتعالج وقت التشغيل */
    var done = false, tm, vid = false, im = new Image();
    function fin(ok) { if (done) return; done = true; clearTimeout(tm); if (vid) { try { im.removeAttribute("src"); im.load(); } catch (e) { /* */ } } cb(!!ok); }
    if (vid) { im.muted = true; im.preload = "auto"; im.playsInline = true; im.oncanplay = function () { fin(true); }; im.onloadeddata = function () { fin(true); }; }
    else im.onload = function () { fin(true); };
    im.onerror = function () { fin(false); };
    tm = setTimeout(function () { fin(false); }, vid ? EF_VID_WAIT_MS : EF_IMG_WAIT_MS);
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
  /* تشغيل فيديو الدخولية: لو فيه soundUrl أو الغرفة مكتومة → الفيديو صامت، غير كده يشتغل بصوته (ولو المتصفح منع الصوت يكمل صامت) */
  function efPlayVideo(v, withOwnSound) {
    if (!v) return;
    try {
      v.muted = !(withOwnSound && !(UI && UI.roomSpeakerMuted)); v.volume = 0.85; v.currentTime = 0;
      var p = v.play();
      if (p && p.catch) p.catch(function () { try { v.muted = true; var p2 = v.play(); if (p2 && p2.catch) p2.catch(function () { /* */ }); } catch (e) { /* */ } });
    } catch (e) { /* */ }
  }
  function efStopSound() { try { if (efAudio) efAudio.pause(); } catch (e) { /* */ } }
  function efReset() {
    efTok++; efQueue.length = 0; efActive = 0; clearTimeout(efTimer); efStopSound();
    var layer = $("rv-ef-layer"); if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
  }
  function efNext() {
    if (!UI.roomId) { efReset(); return; } /* ما نعرضش لو الغرفة مش مفتوحة */
    if (efActive === 0 && efQueue.length) {
      if (Date.now() < gfUntil) { setTimeout(efNext, gfUntil - Date.now() + 200); return; }
      clearLuckyFx(); efShow(efQueue.shift()); /* واحدة في المرة */
    }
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
        var vEl = el.querySelector("video.rv-ef-car");
        if (vEl) {
          vEl.onerror = function () { /* الفيديو ما اشتغلش → العربية الأساسية بدله */
            try { var im = document.createElement("img"); im.className = "rv-ef-car"; im.alt = ""; im.src = EF_BUILTIN.imageUrl; vEl.parentNode.replaceChild(im, vEl); vEl = null; } catch (e) { /* */ }
          };
          efPlayVideo(vEl, !fx.soundUrl);
        }
        efPlaySound(fx.soundUrl);
        var done = false;
        function end() {
          if (done) return; done = true; clearTimeout(efTimer);
          if (vEl) { try { vEl.pause(); vEl.removeAttribute("src"); vEl.load(); } catch (e) { /* */ } }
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
  /* تسخين الكاش: تحميل مسبق لوسائط الدخولية */
  var efWarmed = {};
  function efWarm(uid) {
    try {
      var fx = efResolve(uid); if (!fx || !fx.imageUrl || efWarmed[fx.imageUrl]) return;
      efWarmed[fx.imageUrl] = 1;
      if (efIsVid(fx.imageUrl)) { var v = document.createElement("video"); v.preload = "auto"; v.muted = true; v.src = fx.imageUrl; }
      else { var im = new Image(); im.src = fx.imageUrl; }
      if (fx.soundUrl && !/^data:/.test(fx.soundUrl)) { var a = new Audio(); a.preload = "auto"; a.src = fx.soundUrl; }
    } catch (e) { /* */ }
  }
  function queueEntryFx(uid) {
    if (!uid || !UI.roomId) return;
    var t = Date.now();
    efWarm(uid); /* نبدأ تحميل صورة/فيديو الدخولية فوراً عشان تظهر من غير تأخير */
    if (efLast[uid] && t - efLast[uid] < EF_DEDUPE_MS) return; /* نفس الشخص يدخل ويطلع بسرعة = دخولية واحدة */
    efLast[uid] = t;
    if (efQueue.length >= EF_QUEUE_MAX) efQueue.shift(); /* منع التكدس لو دخل ناس كتير مرة واحدة */
    efQueue.push(uid); efNext();
  }
  function attachEntryFx(id) {
    offDb("entryFx"); efReset(); efLast = {}; efWarmed = {};
    if (!cloud.on || !cloud.db) return;
    var me = S.me && S.me.id, q = roomRef(id).child("listeners"), ready = false;
    onDb("entryFx", q, "child_added", function (snap) {
      if (!ready || snap.key === me) return; /* اللي موجودين قبلي ما يظهروش، وأنا بيظهرلي محلياً */
      queueEntryFx(snap.key);
    });
    q.once("value").then(function (snap) {
      ready = true;
      try { efWarm(me); snap.forEach(function (c) { efWarm(c.key); }); } catch (e) { /* */ }
    }).catch(function () { ready = true; });
    try { var bi = new Image(); bi.src = EF_BUILTIN.imageUrl; } catch (e) { /* */ }
  }

  /* هدايا الحظ بتعدي على Cloud Function مش السيرفر ده، فالكلاينت بيكتب الشريط بنفسه */
  function pushGiftBanner(g, to, roomId, lr) {
    if (!lr || !(Number(lr.payout) > 0)) return; /* مفيش شريط غير لما يفوز */
    try {
      if (!cloud.on || !cloud.db) return;
      var fu = resolveLiveUser(S.me.id), tu = resolveLiveUser(to), ref = cloud.db.ref("giftBanners").push();
      var bev = {
        from: S.me.id, to: to, roomId: roomId || "", fromName: fu.name || "", fromSid: fu.specialId || "", fromPhoto: fu.photo || "",
        toName: tu.name || "", toSid: tu.specialId || "", giftId: g.id, n: g.n || "", e: g.e || "🎁", img: g.image || "", p: Number(g.p) || 0, win: Number(lr.payout) || 0, mult: Number(lr.mult) || 0, wins: Number(lr.wins) || 0, t: serverTs()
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
  var giftBusy = false, lastGiftJob = null, lastGiftEnd = 0, sheetClosedAt = 0;
  /* عدّادات الغرفة في كتابة واحدة بدل 3 transactions (أخف بكتير مع الكومبو) */
  function bumpGiftStats(rid, to, me, amt) {
    if (!(amt > 0) || !cloud.on || !cloud.db) return;
    var SV = global.firebase && firebase.database && firebase.database.ServerValue;
    if (SV && SV.increment) {
      var u = {}; u["seatHearts/" + to] = SV.increment(amt); u["giftTotal"] = SV.increment(amt); u["giftSenders/" + me] = SV.increment(amt);
      roomRef(rid).update(u).catch(function () { bumpOld(); }); return;
    }
    bumpOld();
    function bumpOld() {
      var add = function (c) { return (Number(c) || 0) + amt; };
      roomRef(rid).child("seatHearts/" + to).transaction(add); roomRef(rid).child("giftTotal").transaction(add); roomRef(rid).child("giftSenders/" + me).transaction(add);
    }
  }
  async function sendOneNormal(r, g, to, qty) {
    return await callEconomyApi("sendGift", { roomId: r.id, toUid: to, giftId: g.id, qty: qty || 1 });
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
  function refreshMyWallet() {
    if (!cloud.on || !cloud.db || !S.me) return Promise.resolve();
    return cloud.db.ref("economy/wallets/" + S.me.id).once("value").then(function (snap) {
      var w = snap.val(); if (!w || typeof w !== "object") return;
      var bal = Number(w.balance != null ? w.balance : w.coins);
      if (Number.isFinite(bal)) S.me.coins = Math.max(0, bal);
      S.me.senderBonusBalance = Math.max(0, Number(w.senderBonusBalance || 0) || 0);
      S.me.diamonds = Math.max(0, Number(w.diamonds || 0) || 0);
      saveLocal(); renderTop();
    }).catch(function () { /* المستمع الحي بيصلّحها */ });
  }
  var lastSendSig = "", lastSendAt = 0;
  async function sendGiftAction(job) {
    if (giftBusy) return false;
    job.targets = (job.targets || []).filter(function (t, i, a) { return t && a.indexOf(t) === i; });
    if (!job.combo) {
      var sig = job.giftId + "|" + job.targets.join(",") + "|" + (job.qty || 1), nowS = Date.now();
      if (sig === lastSendSig && nowS - lastSendAt < 700) return false;
      lastSendSig = sig; lastSendAt = nowS;
    }
    var r = getRoom(job.roomId); if (!r) { toast("الغرفة غير متاحة"); return false; }
    var g = getActiveGifts().filter(function (x) { return x.id === job.giftId; })[0];
    if (!g) { toast("الهدية غير متاحة حالياً"); return false; }
    var price = Math.max(0, Number(g.p) || 0), qty = Math.max(1, job.qty || 1), me = S.me.id, lucky = isLuckyGift(g);
    if (price * job.targets.length * qty > getTotalSpendableCoins()) { toast("رصيدك غير كافٍ لإرسال هذه الهدية — اشحن رصيدك أولاً 🪙"); return false; }
    if (!job.combo) { cbPending = 0; cbJob = null; } /* اختيار هدية جديدة = إلغاء أي ضغطات كومبو متراكمة للهدية القديمة */
    giftBusy = true;
    var sentTo = [], failMsg = "", giftDiamonds = 0, pre = {};
    var lkPay = 0, lkBack = 0, lkCost = 0, lkRef = 0, lkWins = 0, lkOk = 0, lkBal = null;
    if (lucky) {
      /* الهدايا تطير فوراً، وكل الطلبات تتبعت مع بعض (مش واحد ورا التاني) = سلاسة حتى مع "الجميع" */
      startLuckyMode();
      job.targets.forEach(function (t) {
        luckyFly({ from: me, to: t, e: g.e, img: g.image, gid: g.id, q: qty, all: job.targets.length > 1 ? 1 : 0 });
        pre[t] = sendOneLucky(r, g, t, qty).catch(function () { return { ok: false, network: true, error: "لا يوجد اتصال بالإنترنت" }; });
      });
    }
    try {
      for (var j = 0; j < job.targets.length; j++) {
        var to = job.targets[j], res, okCount = 0;
        /* هدايا الحظ بتتبعت عبر luckySend حتى لو للنفس (السيرفر بقى بيسمح بكده) */
        var useLucky = lucky;
        if (useLucky) {
          res = await pre[to];
          if (!(res && res.ok)) { if (!failMsg) failMsg = luckyErrorText(res); continue; }
          okCount = qty;
          /* الرصيد والماس الحقيقيين من رد السيرفر (فيهم الجائزة) — يتحدثوا فوراً وبعدها refreshMyWallet يأكدهم */
          /* لو الردود وصلت بترتيب مختلف (كومبو سريع) نتجاهل أي رد أقدم من اللي اتطبق */
          if (res.wt == null || Number(res.wt) >= (S._walletWt || 0)) {
            if (res.wt != null) S._walletWt = Number(res.wt);
            if (res.balance != null) S.me.coins = Math.max(0, Number(res.balance) || 0);
            if (res.senderBonusBalance != null) S.me.senderBonusBalance = Math.max(0, Number(res.senderBonusBalance) || 0);
          }
          if (Number(res.diamonds) > 0) { giftDiamonds += Number(res.diamonds); if (to === me) S.me.diamonds = Math.max(0, Number(S.me.diamonds || 0)) + Number(res.diamonds); }
          try { renderTop(); } catch (e) { /* */ }
          lkOk++; if (res.balance != null) lkBal = Number(res.balance); lkPay += Number(res.payout) || 0; lkBack += Number(res.stakeBack) || 0; lkCost += price * qty; lkRef += Number(res.refunded) || 0; lkWins += Number(res.wins) || 0;
          broadcastLuckyFx(r, g, to, res, qty, price, job.targets.length);
        } else {
          /* الكمية كلها في طلب واحد (قبل كده كان طلب لكل قطعة = تعليق عند ×100). لو السيرفر قديم ومش بيدعم qty بنكمّل واحد واحد */
          var q = 0;
          while (q < qty) {
            res = await sendOneNormal(r, g, to, qty - q);
            if (!(res && res.ok !== false)) { failMsg = (res && res.error) || "تعذر إرسال الهدية"; break; }
            if (res.balance != null) S.me.coins = Math.max(0, Number(res.balance));
            if (res.senderBonusBalance != null) S.me.senderBonusBalance = Math.max(0, Number(res.senderBonusBalance));
            if (res.diamonds > 0) giftDiamonds += Number(res.diamonds);
            var did = Math.max(1, Math.min(qty - q, Number(res.qty) || 1)); q += did; okCount += did;
            try { renderTop(); } catch (e) { /* */ }
          }
        }
        if (okCount > 0) {
          sentTo.push(to);
          if (!(lucky || (g.luck && g.luck.enabled === true))) broadcastGiftFx(r, g, to);
          pushGiftBanner(g, to, r.id, useLucky && Number(res.payout) > 0 ? res : null);
          bumpGiftStats(r.id, to, me, price * okCount);
        }
        if (failMsg && !lucky) break;
      }
    } finally { giftBusy = false; lastGiftEnd = Date.now(); }
    if (lucky && lkOk) {
      /* رسالة/توست/نافذة واحدة مجمّعة لكل المستلمين بدل واحدة لكل مقعد */
      refreshMyWallet(); /* الرصيد الحقيقي من المحفظة (فيه الأرباح) بدل تخمين من ردود متوازية */
      var lmsg;
      if (lkRef > 0) lmsg = luckyMessage({ refunded: lkRef, payout: lkPay });
      else if (lkPay > 0 && lkPay + lkBack > lkCost) lmsg = "🍀 ربحت " + fmtCoins(lkPay) + " 🪙";
      else lmsg = "🍀 لم تربح هذه المرة";
      var tnow = Date.now();
      if (!job.combo || tnow - lastLuckyMsg > 2000) { lastLuckyMsg = tnow; pushRoomMsg(r, { uid: me, from: me, text: lmsg, type: "gift" }); }
      toast(lmsg);
      if (lkPay > 0 && lkPay + lkBack > lkCost && !(lkRef > 0)) showLuckyPopup({ payout: lkPay, wins: lkWins, net: lkPay + lkBack - lkCost, cost: lkCost, bal: lkBal });
    }
    if (failMsg) toast(failMsg);
    if (!sentTo.length) return false;
    if (!job.combo && giftDiamonds > 0 && sentTo.indexOf(me) >= 0 && sentTo.length === 1) toast("💎 رجع لمحفظتك " + fmtCoins(giftDiamonds) + " ماسة");
    try { if (!job.combo) closeSheet(); renderTop(); } catch (e) { /* */ }
    try { if (lucky && !job.combo) comboShow(job, g); } catch (e) { /* */ }
    try { var dk = $("room-dock-input"); if (dk && dk.style.display !== "none") dk.style.display = "none"; } catch (e) { /* */ }
    if (job.combo) return true; /* الكومبو: رسالة النتيجة كفاية، منكتبش رسالة تانية في كل ضغطة */
    pushRoomMsg(r, { uid: me, from: me, text: "أرسل " + (g.e || "🎁") + " " + (g.n || "") + (qty > 1 ? " ×" + qty : "") + " إلى " + sentTo.map(function (t) { return t === me ? "نفسه" : resolveLiveUser(t).name; }).join("، "), type: "gift" });
    return true;
  }

  /* زر "إرسال نفس الهدية" اتشال — الدالة دي بس بتنضف أي نسخة قديمة من الزر لو لسه موجودة في الصفحة */
  function hideRepeatButton() { var el = $("rv-repeat"); if (el && el.parentNode) el.parentNode.removeChild(el); }

  /* ===================================================================
   * زر الكومبو 3D — بعد أي هدية حظ يظهر زر دائري، كل ضغطة = إرسال نفس الهدية لنفس الأشخاص
   * بيختفي لوحده بعد ٩ ثواني من آخر ضغطة أو لو خرجت من الغرفة
   * =================================================================== */
  var CB = { job: null, count: 1, busy: false, iv: null, last: 0 }, CB_MS = 9000;
  function ensureComboStyle() {
    if ($("rv-cb-style")) return;
    var st = document.createElement("style"); st.id = "rv-cb-style";
    st.textContent =
      "#rv-combo{position:fixed;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 158px);width:92px;height:92px;z-index:250;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;touch-action:manipulation}" +
      "#rv-combo .ring{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);overflow:visible}" +
      "#rv-combo .ring circle{fill:none;stroke-width:5;stroke-linecap:round}" +
      "#rv-combo .ring .bg{stroke:rgba(255,255,255,.18)}" +
      "#rv-combo .ring .pg{stroke:#ffd24a;stroke-dasharray:289;stroke-dashoffset:0;animation:rvCbRing " + CB_MS + "ms linear forwards}" +
      "@keyframes rvCbRing{from{stroke-dashoffset:0}to{stroke-dashoffset:289}}" +
      "#rv-combo .orb{position:absolute;inset:10px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;" +
        "background:radial-gradient(circle at 34% 26%,#ffe1cf 0%,#ff7a45 20%,#e4161f 52%,#8c0610 100%);" +
        "box-shadow:inset 0 -9px 14px rgba(70,0,0,.6),0 6px 0 #62040d;transition:transform .08s}" +
      "#rv-combo:active .orb,#rv-combo.press .orb{transform:translateY(5px) scale(.97)}" +
      "#rv-combo .orb:before{content:'';position:absolute;top:5px;left:15%;right:15%;height:36%;border-radius:50%;background:linear-gradient(180deg,rgba(255,255,255,.75),rgba(255,255,255,0));pointer-events:none}" +
      "#rv-combo .tt{position:relative;font-size:17px;font-weight:900;font-style:italic;color:#fff;letter-spacing:.3px;text-shadow:0 2px 0 #7a0710,0 0 10px rgba(255,255,255,.55)}" +
      "#rv-combo .pr{position:relative;font-size:11px;font-weight:900;color:#ffe9a8;text-shadow:0 1px 2px rgba(0,0,0,.8)}" +
      "#rv-combo .cnt{position:absolute;top:-8px;right:-4px;min-width:36px;padding:2px 7px;border-radius:14px;text-align:center;font-size:19px;font-weight:900;font-style:italic;color:#fff;background:linear-gradient(180deg,#ffd24a,#f08a00);-webkit-text-stroke:1px #8a3f00;text-shadow:0 2px 3px rgba(0,0,0,.5);box-shadow:0 3px 8px rgba(0,0,0,.5);display:none}" +
      "#rv-combo.busy{opacity:.75}" +
      "#rv-combo .bal{position:absolute;left:0;bottom:100%;margin-bottom:14px;white-space:nowrap;padding:3px 10px;border-radius:14px;background:rgba(10,6,30,.85);border:1px solid #ffd24a;color:#ffe9a8;font-size:13px;font-weight:900;pointer-events:none}" +
      "@keyframes rvCbIn{0%{transform:scale(.2);opacity:0}60%{transform:scale(1.15);opacity:1}100%{transform:scale(1)}}" +
      "@keyframes rvCbBeat{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}" +
      "#rv-combo.in{animation:rvCbIn .45s cubic-bezier(.2,1.4,.4,1)}" +
      "#rv-combo.beat .orb{animation:rvCbBeat .22s ease-out}";
    document.head.appendChild(st);
  }
  function comboHide() {
    if (CB.iv) { clearInterval(CB.iv); CB.iv = null; }
    CB.job = null; CB.count = 1; CB.busy = false; cbPending = 0; cbJob = null;
    var el = $("rv-combo"); if (el && el.parentNode) el.parentNode.removeChild(el);
  }
  function comboRing(el) {
    var pg = el.querySelector(".pg"); if (!pg) return;
    var n = pg.cloneNode(true); pg.parentNode.replaceChild(n, pg); /* يعيد تشغيل العد التنازلي */
    n.addEventListener("animationend", comboHide);
  }
  function comboDraw(el) {
    var c = el.querySelector(".cnt"); if (!c) return;
    if (CB.count > 1) { c.style.display = "block"; c.textContent = "x" + CB.count; } else c.style.display = "none";
  }
  function comboShow(job, g) {
    if (!job || !job.roomId || !job.targets || !job.targets.length) return;
    ensureComboStyle();
    var price = Math.max(0, Number(g && g.p) || 0) * job.targets.length * Math.max(1, job.qty || 1);
    var el = $("rv-combo"), fresh = !el;
    cbPending = 0; cbJob = null;
    CB.job = { roomId: job.roomId, giftId: job.giftId, targets: job.targets.slice(), qty: job.qty || 1 }; CB.count = 1;
    if (!el) {
      el = document.createElement("div"); el.id = "rv-combo"; el.setAttribute("role", "button"); el.setAttribute("aria-label", "إرسال نفس الهدية");
      el.innerHTML = '<svg class="ring" viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="46"/><circle class="pg" cx="50" cy="50" r="46"/></svg>' +
        '<div class="orb"><span class="tt">Combo</span><span class="pr"></span></div><span class="cnt"></span><span class="bal"></span>';
      document.body.appendChild(el);
      el.addEventListener("click", comboPress);
    }
    var pr = el.querySelector(".pr"); if (pr) pr.textContent = "🪙 " + fmtCoins(price);
    comboDraw(el); comboRing(el); renderTop();
    if (fresh) { el.classList.add("in"); setTimeout(function () { el.classList.remove("in"); }, 520); }
    if (!CB.iv) CB.iv = setInterval(function () { if (!CB.job || UI.roomId !== CB.job.roomId) comboHide(); }, 400);
  }
  /* الضغطة تتسجل فوراً، والضغطات المتراكمة تتبعت مع بعض في طلب واحد */
  var cbPending = 0, cbSending = false, cbJob = null;
  function comboPress() {
    var el = $("rv-combo"); if (!el || !CB.job) return;
    var nowT = Date.now(); if (nowT - CB.last < 120) return; CB.last = nowT;
    if (UI.roomId !== CB.job.roomId) { comboHide(); return; }
    try { var dk2 = $("room-dock-input"); if (dk2) dk2.style.display = "none"; } catch (e) { /* */ }
    if (global.navigator && navigator.vibrate) { try { navigator.vibrate(18); } catch (e) { /* */ } }
    if (cbJob && (cbJob.giftId !== CB.job.giftId || String(cbJob.targets) !== String(CB.job.targets))) cbPending = 0;
    cbJob = CB.job; cbPending++;
    CB.count++; comboDraw(el); comboRing(el);
    var orb = el.querySelector(".orb"); if (orb && orb.animate) orb.animate([{ transform: "scale(1)" }, { transform: "scale(1.07)" }, { transform: "scale(1)" }], { duration: 200, easing: "ease-out" });
    comboFlush();
  }
  async function comboFlush() {
    if (cbSending) return;
    cbSending = true;
    while (cbPending > 0 && cbJob && UI.roomId === cbJob.roomId) {
      if (!CB.job || cbJob.giftId !== CB.job.giftId || String(cbJob.targets) !== String(CB.job.targets)) { cbPending = 0; break; }
      if (giftBusy) { await new Promise(function (ok) { setTimeout(ok, 100); }); continue; }
      var job = cbJob, base = Math.max(1, job.qty || 1);
      var n = Math.min(cbPending, Math.max(1, Math.floor(100 / base)));
      cbPending -= n;
      var ok = false;
      try { ok = await sendGiftAction(Object.assign({}, job, { qty: base * n, combo: true })); } catch (e) { ok = false; }
      if (!ok) { cbPending = 0; comboHide(); }
    }
    cbPending = 0; cbSending = false;
  }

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
      var pct = S.appSettings && S.appSettings.diamondPct != null ? Number(S.appSettings.diamondPct) : 10;
      if (!(pct >= 0 && pct <= 100)) pct = 10;
      if ($("gx-hint")) $("gx-hint").textContent = "💎 المستلم بياخد " + pct + " ماسة عن كل 100 عملة";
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


  /* ===== قائمة الترتيب: غرفة / مساهمة (الثروة) / الشهرة (الجاذبية) × يومي / أسبوعي / شهري ===== */
  var RK = { kind: "room", per: "d", data: {}, timer: 0, reqId: 0 };
  var RK_STAR = '<svg viewBox="0 0 24 24"><defs><linearGradient id="rkg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff176"/><stop offset="1" stop-color="#f9a825"/></linearGradient></defs><path d="M12 2.2l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17l-5.9 3.3 1.3-6.6L2.5 9.1l6.6-.8z" fill="url(#rkg)" stroke="#b9770e" stroke-width=".8" stroke-linejoin="round"/></svg>';
  var RK_TROPHY = '<svg viewBox="0 0 64 64"><defs><linearGradient id="rkt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".55" stop-color="#ffc83a"/><stop offset="1" stop-color="#c9780c"/></linearGradient></defs><path d="M18 8h28v16c0 9-6 15-14 15S18 33 18 24z" fill="url(#rkt)" stroke="#8a5200" stroke-width="1.5"/><path d="M18 12H8c0 9 4 15 11 16M46 12h10c0 9-4 15-11 16" fill="none" stroke="#e8a317" stroke-width="3.5" stroke-linecap="round"/><path d="M28 39h8v8h-8z" fill="#d98a10"/><rect x="19" y="47" width="26" height="8" rx="2.5" fill="url(#rkt)" stroke="#8a5200" stroke-width="1.4"/><path d="M32 14l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="#fff8d6" opacity=".9"/></svg>';
  function rkCrown(i) {
    var c = [["#fff6b0", "#ffc928", "#b9770e", "#ffe27a"], ["#f3fbff", "#8ac8ff", "#3f78c4", "#d6efff"], ["#ffe7da", "#e5a083", "#a85f4a", "#ffd2bd"]][i], g = "rkc" + i;
    return '<svg class="rk-crown" viewBox="0 0 120 48"><defs><linearGradient id="' + g + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".55" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient></defs>' +
      '<path d="M2 24c14-2 26 0 40 8-12 0-26-2-40-8zM118 24c-14-2-26 0-40 8 12 0 26-2 40-8zM10 30c12 0 22 1 34 8-10 0-24-2-34-8zM110 30c-12 0-22 1-34 8 10 0 24-2 34-8z" fill="url(#' + g + ')" opacity=".95"/>' +
      '<path d="M40 38l-4-24 11 11 7-17 7 17 11-11-4 24z" fill="url(#' + g + ')" stroke="' + c[2] + '" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<rect x="40" y="36" width="40" height="6" rx="3" fill="url(#' + g + ')" stroke="' + c[2] + '" stroke-width="1.2"/>' +
      '<circle cx="36" cy="14" r="2.2" fill="' + c[3] + '"/><circle cx="60" cy="8" r="2.4" fill="' + c[3] + '"/><circle cx="84" cy="14" r="2.2" fill="' + c[3] + '"/>' +
      '<text x="60" y="33" text-anchor="middle" font-size="14" font-weight="900" fill="#fff" stroke="' + c[2] + '" stroke-width=".7" paint-order="stroke" font-family="Arial">' + (i + 1) + '</text></svg>';
  }
  function rkFmt(n) { n = Math.floor(Number(n) || 0); if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, "") + "B"; if (n >= 1e6) return (n / 1e6).toFixed(2) + "M"; if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K"; return String(n); }
  function rkEntity(x) {
    if (RK.kind === "room") {
      var r = getRoom(x.id) || {};
      return { name: r.name || "غرفة", media: '<div class="rk-rm">' + (r.roomPhoto ? '<img src="' + esc(r.roomPhoto) + '" alt="" loading="lazy" onerror="this.remove()">' : "🎙️") + "</div>", chips: "", click: "data-room" };
    }
    var u = resolveLiveUser(x.id), vip = getEffectiveVip(u), lv = RK.kind === "charm" ? getCharmLevel(u.charm) : computeLevelFromXp(u.xp || 0);
    return { name: u.name || "مستخدم", media: avatarHTML(u, ""), click: "data-user",
      chips: (vip > 0 ? '<span class="rk-chip rk-vip">VIP' + vip + "</span>" : "") + '<span class="rk-chip rk-lv">' + lv + "</span>" };
  }
  function rkRowHtml(x, i) {
    var e = rkEntity(x), top = i < 3, attr = e.click + '="' + esc(x.id) + '"', val = '<span class="rk-val">' + RK_STAR + "<span>" + rkFmt(x.v) + "</span></span>";
    var mid = '<div class="rk-mid"><div class="rk-nm">' + esc(e.name) + '</div><div class="rk-chips">' + e.chips + "</div></div>";
    if (top) return '<div class="rk-card r' + (i + 1) + '" ' + attr + ">" + rkCrown(i) + '<div class="rk-av">' + e.media + "</div>" + mid + val + "</div>";
    return '<div class="rk-row' + (x.id === S.me.id ? " me" : "") + '" ' + attr + '><span class="rk-n">' + (i + 1) + '</span><div class="rk-av">' + e.media + "</div>" + mid + val + "</div>";
  }
  function rkRender() {
    var box = $("rk-body"), d = RK.data[RK.kind + RK.per], me = $("rk-me");
    if (!box) return;
    if (!d) { box.innerHTML = '<div class="rk-load">جارِ التحميل…</div>'; me.style.display = "none"; return; }
    if (d.err) { box.innerHTML = '<div class="rk-empty"><span class="e">📡</span>' + esc(d.err) + '<br><span style="text-decoration:underline" id="rk-retry">إعادة المحاولة</span></div>'; me.style.display = "none"; var rt = $("rk-retry"); if (rt) rt.onclick = function () { rkLoad(true); }; return; }
    if (!d.rows.length) { box.innerHTML = '<div class="rk-empty"><span class="e">🏆</span>مفيش ترتيب لسه في الفترة دي<br>أول هدية هتحط صاحبها في الصدارة!</div>'; }
    else box.innerHTML = d.rows.map(rkRowHtml).join("");
    if (RK.kind === "room") me.style.display = "none";
    else {
      var u = resolveLiveUser(S.me.id), idx = -1, k; for (k = 0; k < d.rows.length; k++) if (d.rows[k].id === S.me.id) { idx = k; break; }
      me.style.display = "flex";
      me.innerHTML = '<div class="rk-av">' + avatarHTML(u, "") + '</div><div><div class="t">ترتيبي</div><div class="nm">' + esc(u.name || "") + '</div></div><div class="rank"><b>' + (idx >= 0 ? idx + 1 : "—") + "</b><span>" + (idx >= 0 ? "المركز" : "خارج الـ50") + '</span></div><span class="rk-val">' + RK_STAR + "<span>" + rkFmt(d.mine) + "</span></span>";
    }
  }
  function rkTick() {
    var d = RK.data[RK.kind + RK.per], el = $("rk-cd"); if (!el) return;
    if (!d || !d.resetAt) { el.innerHTML = ""; return; }
    var s = Math.max(0, Math.floor((d.resetAt - (Date.now() + (d.skew || 0))) / 1000)), dd = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60, p2 = function (n) { return (n < 10 ? "0" : "") + n; };
    el.innerHTML = "يتجدد الترتيب بعد <b>" + (dd ? dd + " يوم " : "") + p2(hh) + ":" + p2(mm) + ":" + p2(ss) + "</b>";
    if (s === 0 && !RK.reload) { RK.reload = true; setTimeout(function () { RK.reload = false; delete RK.data[RK.kind + RK.per]; rkLoad(true); }, 2500); }
  }
  async function rkLoad(force) {
    var key = RK.kind + RK.per, c = RK.data[key], id = ++RK.reqId;
    if (c && !c.err && !force && Date.now() - c.at < 20000) { rkRender(); rkTick(); return; }
    if (!c || c.err) { delete RK.data[key]; rkRender(); }
    var res = await callEconomyApi("rankings", { kind: RK.kind, period: RK.per });
    if (res && res.ok) RK.data[key] = { rows: res.rows || [], mine: res.mine || 0, resetAt: res.resetAt, skew: (res.now || Date.now()) - Date.now(), at: Date.now() };
    else if (!c) RK.data[key] = { err: (res && res.error) || "تعذر تحميل الترتيب", rows: [] };
    if (id === RK.reqId || RK.data[key]) { rkRender(); rkTick(); }
  }
  function rkSync() {
    ["room", "wealth", "charm"].forEach(function (k) { var b = $("rk-t-" + k); if (b) b.classList.toggle("on", RK.kind === k); });
    ["d", "w", "m"].forEach(function (k) { var b = $("rk-p-" + k); if (b) b.classList.toggle("on", RK.per === k); });
  }
  function openRank() {
    var pg = $("rk-page"); if (!pg) return;
    pg.classList.add("open"); pg.setAttribute("aria-hidden", "false"); rkSync(); rkLoad(false);
    clearInterval(RK.timer); RK.timer = setInterval(rkTick, 1000);
  }
  function closeRank() { var pg = $("rk-page"); if (pg) { pg.classList.remove("open"); pg.setAttribute("aria-hidden", "true"); } clearInterval(RK.timer); var h = $("rk-help"); if (h) h.classList.remove("open"); }
  function rkHelp() {
    var T = { room: ["غرفة", "يعتمد ترتيب الغرف على القيمة الإجمالية للهدايا المُرسلة داخل الغرفة."],
      wealth: ["مساهمة", "المساهمة = الثروة: يعتمد ترتيبك على إجمالي قيمة الهدايا التي أرسلتها للآخرين (1 عملة = 1 ثروة، وهدايا الحظ كل 10 = 1)."],
      charm: ["الشهرة", "الشهرة = الجاذبية: يعتمد ترتيبك على إجمالي قيمة الهدايا التي استلمتها."] }[RK.kind];
    $("rk-hb").innerHTML = "<h3>" + T[0] + "</h3><div>" + T[1] + "</div><div style='margin-top:10px'>الفترة الإحصائية:</div>" +
      "<div>• الترتيب اليومي يُحتسب الساعة 00:00 (UTC+3)</div><div>• الترتيب الأسبوعي يُحتسب الساعة 00:00 كل يوم أحد (UTC+3)</div><div>• الترتيب الشهري يُحتسب الساعة 00:00 في اليوم الأول من كل شهر (UTC+3)</div>" +
      "<div style='margin-top:6px'>كل هدية تُرسل في أي غرفة تُحتسب تلقائياً في الترتيب.</div><span class='ok' id='rk-ok'>تمام</span>";
    $("rk-help").classList.add("open"); $("rk-ok").onclick = function () { $("rk-help").classList.remove("open"); };
  }
  function rkInit() {
    var pg = $("rk-page"); if (!pg || pg.getAttribute("data-init")) return; pg.setAttribute("data-init", "1");
    ["room", "wealth", "charm"].forEach(function (k) { $("rk-t-" + k).onclick = function () { RK.kind = k; rkSync(); rkLoad(false); }; });
    ["d", "w", "m"].forEach(function (k) { $("rk-p-" + k).onclick = function () { RK.per = k; rkSync(); rkLoad(false); }; });
    $("rk-back").onclick = closeRank; $("rk-q").onclick = rkHelp; $("rk-ref").onclick = function () { rkLoad(true); };
    $("rk-help").onclick = function (e) { if (e.target === this) this.classList.remove("open"); };
    $("rk-body").onclick = function (e) {
      var r = e.target.closest && e.target.closest("[data-room]"); if (r) { closeRank(); openRoom(r.getAttribute("data-room")); return; }
      var u = e.target.closest && e.target.closest("[data-user]"); if (u) showUserSheet(u.getAttribute("data-user"));
    };
  }

  /* ===== كاس الغرفة اليومي + قائمة المساهمات (يومي / أسبوعي / شهري) ===== */
  var RC = { per: "d", data: {}, pill: { roomId: "", v: 0, at: 0, gt: -1 } };
  function rcCoin() { return "<b></b>"; }
  function rcPillTouch(r) {
    var el = $("rc-pill-v"), row = $("rc-pillrow"); if (!el || !r) return;
    var P = RC.pill, gt = Number(r.giftTotal || 0);
    if (P.roomId !== r.id) { P.roomId = r.id; P.v = 0; P.at = 0; P.gt = -1; }
    el.textContent = rkFmt(P.v);
    if (Date.now() - P.at > 25000 || (P.gt !== gt && Date.now() - P.at > 3000)) {
      P.at = Date.now(); P.gt = gt;
      callEconomyApi("roomRank", { roomId: r.id, period: "d" }).then(function (res) {
        if (res && res.ok && P.roomId === r.id) { P.v = res.total || 0; el.textContent = rkFmt(P.v); }
      });
    }
  }
  function rcRender() {
    var box = $("rc-scroll"), d = RC.data[RC.per], me = S.me.id; if (!box) return;
    var tabs = box.parentNode.querySelectorAll(".rc-tb"); for (var t = 0; t < tabs.length; t++) tabs[t].classList.toggle("on", tabs[t].getAttribute("data-p") === RC.per);
    if (!d) { box.innerHTML = '<div class="rc-empty">جارِ التحميل…</div>'; $("rc-tot").innerHTML = ""; return; }
    if (d.err) { box.innerHTML = '<div class="rc-empty"><span>📡</span>' + esc(d.err) + "</div>"; return; }
    $("rc-tot").innerHTML = "إجمالي الغرفة " + rkFmt(d.total) + " " + RK_STAR;
    if (!d.rows.length) { box.innerHTML = '<div class="rc-empty"><span>🎁</span>مفيش مساهمات لسه في الفترة دي<br>ابعت هدية وخلّي اسمك أول واحد!</div>'; return; }
    var top = d.rows.slice(0, 3), order = [2, 0, 1], h = '<div class="rc-pod">';
    order.forEach(function (i) {
      var x = top[i]; if (!x) { h += '<div class="rc-p"></div>'; return; }
      var u = resolveLiveUser(x.id);
      h += '<div class="rc-p p' + (i + 1) + '" data-user="' + esc(x.id) + '">' + '<div class="rc-pa">' + avatarHTML(u, "") + '</div><div class="rc-pn">' + esc(u.name || "مستخدم") + '</div><div class="rc-pv">' + rcCoin() + "<span>" + fmtCoins(x.v) + '</span></div><div class="rc-num">' + (i + 1) + "</div></div>";
    });
    h += "</div>";
    h += d.rows.slice(3).map(function (x, k) {
      var u = resolveLiveUser(x.id), vip = getEffectiveVip(u);
      return '<div class="rc-row' + (x.id === me ? " me" : "") + '" data-user="' + esc(x.id) + '"><span class="n">' + (k + 4) + '</span><div class="av">' + avatarHTML(u, "") + '</div><div class="nm">' + esc(u.name || "مستخدم") + (vip > 0 ? ' <span class="rk-chip rk-vip">VIP' + vip + "</span>" : "") + '</div><span class="pv">' + rcCoin() + "<span>" + fmtCoins(x.v) + "</span></span></div>";
    }).join("");
    box.innerHTML = h;
  }
  async function rcLoad(force) {
    var r = getRoom(UI.roomId); if (!r) return;
    var c = RC.data[RC.per];
    if (c && !c.err && !force && c.roomId === r.id && Date.now() - c.at < 15000) { rcRender(); return; }
    if (!c || c.roomId !== r.id || c.err) { delete RC.data[RC.per]; rcRender(); }
    var per = RC.per, res = await callEconomyApi("roomRank", { roomId: r.id, period: per });
    if (res && res.ok) RC.data[per] = { roomId: r.id, rows: res.rows || [], total: res.total || 0, at: Date.now() };
    else if (!RC.data[per]) RC.data[per] = { err: (res && res.error) || "تعذر تحميل المساهمات", rows: [], roomId: r.id };
    if (per === RC.per) rcRender();
  }
  function openRcSheet() {
    if (!getRoom(UI.roomId)) return;
    var sh = $("rc-sheet"); sh.classList.add("open"); RC.data = {}; rcLoad(true);
  }
  function rcInit() {
    var sh = $("rc-sheet"); if (!sh || sh.getAttribute("data-init")) return; sh.setAttribute("data-init", "1");
    sh.onclick = function (e) {
      if (e.target === sh || e.target.id === "rc-x") { sh.classList.remove("open"); return; }
      var tb = e.target.closest && e.target.closest(".rc-tb"); if (tb) { RC.per = tb.getAttribute("data-p"); rcLoad(false); return; }
      var u = e.target.closest && e.target.closest("[data-user]"); if (u) showUserSheet(u.getAttribute("data-user"));
    };
  }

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
        (isMod ? row("\ud83d\udeab قائمة الحظر", banIds.length + " محظور", "ri-bans", true) + '<div id="ri-box-bans"></div>' : "") + '</div>' +
        '<div class="ri-sec-t">خيارات الغرفة</div><div class="ri-card">' +
        row(UI.roomSpeakerMuted ? "🔊 تشغيل السماعة" : "🔇 كتم السماعة", UI.roomSpeakerMuted ? "مكتومة" : "شغّالة", "ri-spk", true) +
        (isMod ? row("✋ طلب المايك", r.micApprovalMode ? "مفعّل" : "متوقف", "ri-appr", true) : "") +
        (isOwner ? row("🧹 مسح الدردشة للجميع", "", "ri-clear", true) : "") + '</div></div>';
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
      var sp = $("ri-spk"); if (sp) sp.onclick = function () { UI.roomSpeakerMuted = !UI.roomSpeakerMuted; applyRoomSpeakerMuteState(); paint(); };
      var ap = $("ri-appr"); if (ap) ap.onclick = function () { var nv = !r.micApprovalMode; Promise.resolve(roomRef(r.id).child("micApprovalMode").set(nv)).then(function () { r.micApprovalMode = nv; paint(); }).catch(function () { toast("تعذر التغيير"); }); };
      var cl = $("ri-clear"); if (cl) cl.onclick = function () {
        if (!global.confirm("مسح كل الرسائل من الغرفة نهائياً؟ محدش هيشوفها تاني.")) return;
        var p = (cloud.on && cloud.db && !UI.isGuest) ? roomRef(r.id).child("msgs").remove() : Promise.resolve();
        Promise.resolve(p).then(function () { r.msgs = []; renderRoomChat(); toast("🧹 تم مسح الدردشة"); saveLocal(); }).catch(function () { toast("تعذر مسح الدردشة"); });
      };
    }
    paint();
  }


  /* ===== الموشن: إيموجي متحرك بيظهر فوق مقعد اللي ضغط عليه (الكتالوج من لوحة التحكم ← 🎭 الموشن) =====
     الكتالوج:  app_settings/emotions/{id} = { id, name, imageUrl, sec, active, order }
     البث للغرفة: بنستخدم rooms/{id}/giftFx بعلامة emo:1 + lk:1 (النسخ القديمة بتتجاهلها ومفيش تغيير في قواعد Firebase). */
  var emoLast = 0, emoLive = {};
  function emoCatalog() {
    var o = (S && S.appSettings && S.appSettings.emotions) || {}, a = [];
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (!v || typeof v !== "object" || v.active === false) return;
      if (!/^https:\/\//.test(String(v.imageUrl || ""))) return;
      a.push({ id: v.id || k, name: v.name || "", imageUrl: v.imageUrl, sec: v.sec, order: v.order, createdAt: v.createdAt });
    });
    a.sort(function (x, y) { return (Number(x.order) || 0) - (Number(y.order) || 0) || (Number(x.createdAt) || 0) - (Number(y.createdAt) || 0); });
    return a;
  }
  function ensureEmoStyle() {
    if ($("rv-emo-style")) return;
    var st = document.createElement("style"); st.id = "rv-emo-style";
    st.textContent =
      ".rv-emo{position:fixed;z-index:9992;pointer-events:none!important;object-fit:contain;will-change:transform,opacity;filter:drop-shadow(0 3px 6px rgba(0,0,0,.45))}" +
      ".emo-wrap{padding:6px 14px 18px;direction:rtl;color:#fff}" +
      ".emo-h{font-weight:900;font-size:16px;text-align:center;padding:4px 0 12px;color:#ffe9a0}" +
      ".emo-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:10px 6px;max-height:44vh;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px}" +
      ".emo-it{display:flex;flex-direction:column;align-items:center;gap:3px;background:none;border:0;padding:4px 0;color:#d9d2ff;font:inherit;font-size:10px;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
      ".emo-it img{width:min(15vw,62px);height:min(15vw,62px);object-fit:contain;transition:transform .12s}" +
      ".emo-it:active img{transform:scale(.88)}" +
      ".emo-it span{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".emo-empty{text-align:center;padding:34px 10px 26px;color:#b9a9ee;font-weight:800;line-height:1.9}" +
      ".emo-empty b{display:block;font-size:44px;margin-bottom:6px;opacity:.85}";
    document.head.appendChild(st);
  }
  function emoSheet() {
    if (!S || !S.me) { toast("انتظر تحميل الحساب"); return; }
    if (!getRoom(UI.roomId)) { toast("ادخل غرفة أولاً"); return; }
    ensureEmoStyle();
    var list = emoCatalog();
    var body = list.length
      ? '<div class="emo-grid">' + list.map(function (e, i) {
          return '<button type="button" class="emo-it" data-emo="' + i + '"><img src="' + esc(e.imageUrl) + '" alt="" decoding="async" draggable="false"><span>' + esc(e.name) + '</span></button>';
        }).join("") + '</div>'
      : '<div class="emo-empty"><b>🎭</b>لسه مفيش موشن<br>هيتضاف قريباً</div>';
    openSheet('<div class="emo-wrap"><div class="emo-h">🎭 الموشن</div>' + body + '</div>');
    var sh = $("sheet"); if (sh) sh.classList.add("gift-sheet");
    var g = sh && sh.querySelector(".emo-grid");
    if (g) g.addEventListener("click", function (e) {
      var b = e.target.closest("[data-emo]"); if (!b) return;
      var it = list[Number(b.getAttribute("data-emo"))]; if (it) sendEmotion(it);
    });
  }
  function sendEmotion(it) {
    var r = getRoom(UI.roomId); if (!r || !S || !S.me) return;
    if (seatIndexOf(r, S.me.id) < 0) { toast("اطلع على المايك الأول عشان تستخدم الموشن 🎙️"); return; }
    var now = Date.now(); if (now - emoLast < 1200) return; emoLast = now;
    var sec = Math.max(2, Math.min(8, Number(it.sec) || 4));
    var ev = { emo: 1, lk: 1, uid: S.me.id, id: it.id || "", img: it.imageUrl, sec: sec, t: serverTs() };
    closeSheet();
    showEmotion(ev);
    if (!cloud.on || !cloud.db) return;
    var ref = roomRef(r.id).child("giftFx").push();
    ref.set(ev).then(function () { setTimeout(function () { ref.remove().catch(function () { /* */ }); }, 8000); }).catch(function () { /* */ });
  }
  function showEmotion(ev) {
    if (!ev || !UI.roomId || document.hidden || !/^https:\/\//.test(String(ev.img || ""))) return;
    var pt = lfxSeatPt(ev.uid); if (!pt) return;
    ensureEmoStyle();
    var key = String(ev.uid), old = emoLive[key];
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var size = Math.round(Math.max(72, pt.w * 1.7)), sec = Math.max(2, Math.min(8, Number(ev.sec) || 4));
    var el = document.createElement("img"); el.className = "rv-emo"; el.alt = ""; el.decoding = "async"; el.src = ev.img;
    el.style.cssText = "left:" + Math.round(pt.x - size / 2) + "px;top:" + Math.round(pt.y - size / 2) + "px;width:" + size + "px;height:" + size + "px";
    document.body.appendChild(el); emoLive[key] = el;
    if (el.animate) el.animate([
      { transform: "scale(.2)", opacity: 0 },
      { transform: "scale(1.14)", opacity: 1, offset: 0.14 },
      { transform: "scale(1)", opacity: 1, offset: 0.22 },
      { transform: "scale(1)", opacity: 1, offset: 0.88 },
      { transform: "scale(.85)", opacity: 0 }
    ], { duration: sec * 1000, easing: "ease-out", fill: "both" });
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); if (emoLive[key] === el) delete emoLive[key]; }, sec * 1000 + 80);
  }

  function wireRoomExtras() {
    on("room-chat", function (e) {
      var av = e.target.closest(".rv-ch-av"); if (!av) return;
      var row = av.closest(".rv-chatrow"), uid = row && row.getAttribute("data-uid");
      if (uid) showUserSheet(uid);
    });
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
    on("room-menu", openRoomInfo);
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
    on("room-emo-btn", emoSheet);
    on("room-games-dock", function () { if (global.RVGames && global.RVGames.open) global.RVGames.open(); else toast("\ud83c\udfae \u0627\u0644\u0623\u0644\u0639\u0627\u0628 \u0642\u0631\u064a\u0628\u0627\u064b"); });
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
    on("room-cup-btn", openRoomCup); on("room-cup-top", function () { var b = $("room-cup-btn"); if (b) b.click(); }); rkInit(); on("rk-banner", openRank); rcInit(); on("room-day-pill", openRcSheet);
    on("room-cup-strip", openRoomCup);
    on("room-id-chip", function () { var r = getRoom(UI.roomId); if (!r) return; var v = roomDisplayId(r); try { navigator.clipboard.writeText(v); } catch (e) { /* */ } toast("تم نسخ ID الغرفة: " + v + " ✅"); });
    on("gift-cup-back", function () { $("gift-cup-page").classList.remove("open"); });
    on("room-info-top", function () { $("room-info-btn").click(); });
    on("room-chat-btn", function () { var tn = Date.now(); if (giftBusy || tn - lastGiftEnd < 1500 || tn - sheetClosedAt < 800) return; /* لمسة زيادة بعد إرسال هدية متفتحش الشات بالغلط */ var d = $("room-dock-input"); var open = d.style.display === "none"; d.style.display = open ? "flex" : "none"; if (open) $("room-input").focus(); });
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
    global.__rvOldMusic = openMusicSheet;
    var openNewMusic = function () {
      var r = getRoom(UI.roomId); if (!r) return;
      if (!canControlRoomMusic(r)) { toast("\u0644\u0644\u0645\u0634\u0631\u0641\u064a\u0646 \u0641\u0642\u0637"); return; }
      rvMusicOpen();
    };
    on("room-music", openNewMusic); global.__rvOpenMusic = openNewMusic;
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
    function btn(id, ico, txt, a, b, c) { return "<button class='set3-row' id='" + id + "' type='button'><i class='ic' style='--a:" + a + ";--b:" + b + ";--c:" + c + "'>" + ico + "</i><span class='tx'>" + txt + "</span><i class='go'>‹</i></button>"; }
    function sw(id, ico, txt, a, b, c, on) { return "<label class='set3-row'><i class='ic' style='--a:" + a + ";--b:" + b + ";--c:" + c + "'>" + ico + "</i><span class='tx'>" + txt + "</span><input type='checkbox' class='sw3' id='" + id + "'" + (on ? " checked" : "") + "></label>"; }
    openSheet("<h3>⚙️ الإعدادات</h3><div class='set3'>" +
      "<div class='set3-grp'>" + btn("st-edit", "✏️", "تعديل الملف الشخصي", "#38bdf8", "#0b7bd0", "#064e8a") + btn("st-link", "🔗", "ربط الحساب", "#34d399", "#059669", "#065f46") + "</div>" +
      "<div class='set3-grp'>" + sw("st-notif", "🔔", "الإشعارات", "#fbbf24", "#d97706", "#7c3a04", st.notif !== false) +
      sw("st-sound", "🔊", "تنبيهات الإشعارات", "#f472b6", "#db2777", "#7a1347", st.sound !== false) +
      sw("st-hide", "🙈", "إخفائي من نتائج البحث", "#a78bfa", "#6d28d9", "#3b1a82", !!st.hideFromSearch) + "</div>" +
      "<button class='set3-out' id='st-out' type='button'>🚪 تسجيل الخروج</button></div>");
    function bindSw(id, key) { $(id).onchange = function () { S.settings[key] = this.checked; save(); }; }
    bindSw("st-notif", "notif"); bindSw("st-sound", "sound"); bindSw("st-hide", "hideFromSearch");
    $("st-edit").onclick = editProfileSheet;
    $("st-link").onclick = linkAccountSheet;
    $("st-out").onclick = function () { closeSheet(); signOutApp(); };
  }

  /* ===== 🔗 ربط الحساب: اربط Google و Facebook بنفس الحساب عشان تدخل بأي واحد فيهم ===== */
  function linkAccountSheet() {
    var u = cloud.auth && cloud.auth.currentUser;
    if (!u || u.isAnonymous) { toast("سجّل الدخول بحساب Google أو Facebook الأول"); return; }
    function has(pid) { return (u.providerData || []).some(function (p) { return p && p.providerId === pid; }); }
    function row(pid, ico, name, a, b, c) {
      var on = has(pid);
      return "<div class='set3-row'><i class='ic' style='--a:" + a + ";--b:" + b + ";--c:" + c + "'>" + ico + "</i><span class='tx'>" + name + "<small>" + (on ? "مربوط بحسابك" : "غير مربوط") + "</small></span>" +
        (on ? "<span class='set3-ok'>✅ مربوط</span>" : "<button class='set3-btn' data-link='" + pid + "' type='button'>ربط</button>") + "</div>";
    }
    openSheet("<h3>🔗 ربط الحساب</h3>" +
      "<div style='opacity:.8;font-size:13px;line-height:1.8;margin-bottom:12px'>اربط حسابك بـ Facebook أو Google، وتقدر تدخل بأي واحد فيهم على نفس الحساب بنفس بياناتك.</div>" +
      "<div class='set3'><div class='set3-grp'>" + row("google.com", "🇬", "Google", "#ef4444", "#b91c1c", "#6b0f0f") + row("facebook.com", "📘", "Facebook", "#4f7bff", "#1d4ed8", "#14307f") + "</div></div>");
    var btns = document.querySelectorAll("[data-link]");
    for (var i = 0; i < btns.length; i++) btns[i].onclick = function () { linkProvider(this.getAttribute("data-link"), this); };
  }
  async function linkProvider(pid, btn) {
    var u = cloud.auth && cloud.auth.currentUser;
    if (!u) { toast("سجّل الدخول الأول"); return; }
    if (btn) { btn.disabled = true; btn.textContent = "..."; }
    try {
      var FA = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.FirebaseAuthentication;
      var native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && FA);
      if (pid === "facebook.com") {
        if (native && FA.signInWithFacebook) {
          var nf = await FA.signInWithFacebook({ skipNativeAuth: true });
          var tok = nf && nf.credential && nf.credential.accessToken;
          if (!tok) throw { code: "native/no-token", message: "no accessToken" };
          await u.linkWithCredential(firebase.auth.FacebookAuthProvider.credential(tok));
        } else {
          var fp = new firebase.auth.FacebookAuthProvider(); fp.addScope("email"); fp.addScope("public_profile");
          await u.linkWithPopup(fp);
        }
      } else {
        if (native && FA.signInWithGoogle) {
          var ng = await FA.signInWithGoogle({ skipNativeAuth: true });
          var idt = ng && ng.credential && ng.credential.idToken;
          if (!idt) throw { code: "native/no-token", message: "no idToken" };
          await u.linkWithCredential(firebase.auth.GoogleAuthProvider.credential(idt));
        } else {
          await u.linkWithPopup(new firebase.auth.GoogleAuthProvider());
        }
      }
      toast("تم ربط الحساب ✅");
      linkAccountSheet();
    } catch (e) {
      var code = e && e.code ? e.code : "";
      if (code === "auth/credential-already-in-use" || code === "auth/email-already-in-use") toast("الحساب ده مربوط بحساب تاني في التطبيق");
      else if (code === "auth/provider-already-linked") { toast("مربوط بالفعل ✅"); linkAccountSheet(); }
      else if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request" || /cancel/i.test(String(e && e.message))) { /* المستخدم لغى */ }
      else toast("تعذر الربط (" + (code || "error") + ")");
      if (btn) { btn.disabled = false; btn.textContent = "ربط"; }
    }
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
    box.innerHTML = ids.length ? ids.map(function (id) { return personRow(id, "ID: " + esc(resolveLiveUser(id).specialId || "\u2014")) + quickActs(id, "find"); }).join("") :
      '<div class="us-hint">\u0644\u0627 \u062a\u0648\u062c\u062f \u0646\u062a\u0627\u0626\u062c</div>';
    var rows = box.querySelectorAll("[data-user]");
    for (var i = 0; i < rows.length; i++) rows[i].onclick = function () { showUserSheet(this.getAttribute("data-user")); };

    bindQuickActs(box);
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
    on("ps-link", function () { linkAccountSheet(); });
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
    if (canMode) h += '<div class="rmb-cnt"><span>🎤</span>' + RM_COUNTS.map(function (c) { return '<button type="button" data-cnt="' + c + '" class="' + (c === n ? "on" : "") + '">' + c + '</button>'; }).join("") + '</div>';
    if (bar.getAttribute("data-sig") !== h) { bar.innerHTML = h; bar.setAttribute("data-sig", h); }
  }
  function setRoomSeatCount(r, n) {
    if (!r || !cloud.on || !cloud.db || UI.isGuest || !S.me || !canControlRoomMusic(r)) { toast("تغيير عدد المايكات للمالك والمشرفين فقط"); return; }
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

  /* جسر لقسم الألعاب (games.js) */
  global.RV_BRIDGE = {
    api: function (ep, body) { return callEconomyApi(ep, body); },
    base: function () { return ECONOMY_API_BASE; },
    toast: function (m) { toast(m); },
    me: function () { return S && S.me; },
    settings: function () { return (S && S.appSettings) || {}; },
    isGuest: function () { return !!(UI && UI.isGuest); },
    setCoins: function (n) { if (typeof n === "number" && S && S.me) { S.me.coins = n; try { saveLocal(); renderTop(); } catch (e) { /* */ } } },
    setWallet: function (balance, bonus) { if (S && S.me) { if (typeof balance === "number") S.me.coins = balance; if (typeof bonus === "number") S.me.senderBonusBalance = bonus; try { saveLocal(); renderTop(); } catch (e) { /* */ } } }
  };
  /* 👤 الضغط على صورة الحساب في "حسابي" يفتح البروفايل الكامل */
  document.addEventListener("click", function (e) {
    var av = e.target && e.target.closest ? e.target.closest("#pf-avatar") : null;
    if (av && S && S.me && !UI.isGuest) { e.preventDefault(); openUserProfile(S.me.id); }
  });
})(typeof window !== "undefined" ? window : globalThis);
