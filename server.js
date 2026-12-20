/* REAL VOICE server — endpoints: GET /  |  POST /rtc-token  |  POST /initWallet  |  POST /sendGift */
const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");
const { RtcTokenBuilder, RtcRole } = require("agora-token");

const need = (k) => { if (!process.env[k]) console.error("[env] المتغير ناقص: " + k); return process.env[k]; };

/* الطريقة الأسهل: متغير واحد FIREBASE_SERVICE_ACCOUNT يحتوي محتوى ملف الـ JSON كاملاً.
   أو الطريقة القديمة: FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY */
function loadCredential() {
  let raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (raw) {
    raw = String(raw).trim();
    /* لو اتلصق بين علامات تنصيص زيادة */
    if (raw.length > 1 && (raw[0] === "'" || raw[0] === '"') && raw[raw.length-1] === raw[0] && raw[1] === "{") raw = raw.slice(1, -1);
    /* لو اتلصق Base64 */
    if (raw[0] !== "{") { try { raw = Buffer.from(raw, "base64").toString("utf8"); } catch (e) {} }
    let sa = null;
    try { sa = JSON.parse(raw); }
    catch (e1) {
      /* محاولة ثانية: أسطر حقيقية داخل private_key بتكسر JSON */
      try { sa = JSON.parse(raw.replace(/\r?\n/g, "\\n")); } catch (e2) { console.error("[env] FIREBASE_SERVICE_ACCOUNT ليس JSON صالحاً:", e1.message); }
    }
    if (sa) {
      const c = {
        projectId: sa.project_id || sa.projectId || process.env.FIREBASE_PROJECT_ID,
        clientEmail: sa.client_email || sa.clientEmail,
        privateKey: String(sa.private_key || sa.privateKey || "").replace(/\\n/g, "\n"),
      };
      if (!c.clientEmail || !c.privateKey) console.error("[env] FIREBASE_SERVICE_ACCOUNT ناقص client_email أو private_key — الصق ملف الـ JSON كاملاً");
      return c;
    }
  }
  return {
    projectId: need("FIREBASE_PROJECT_ID"),
    clientEmail: need("FIREBASE_CLIENT_EMAIL"),
    privateKey: (need("FIREBASE_PRIVATE_KEY") || "").replace(/\\n/g, "\n"),
  };
}
try {
  admin.initializeApp({
    credential: admin.credential.cert(loadCredential()),
    databaseURL: process.env.FIREBASE_DATABASE_URL || "https://real-voice-aec71-default-rtdb.firebaseio.com",
  });
} catch (e) {
  console.error("[firebase] فشل التهيئة — راجع متغيرات Vercel:", e.message);
  if (!process.env.VERCEL) process.exit(1);
}
const db = admin.database();
const INITIAL_COINS = Math.max(0, Number(process.env.INITIAL_COINS || 0));

const app = express();
app.use(cors({ origin: true, methods: ["GET", "POST", "OPTIONS"], allowedHeaders: ["Content-Type", "Authorization"] }));
app.use(express.json({ limit: "900kb" })); /* سكرين التحويل مضغوط من التطبيق */

/* ---------- auth ---------- */
async function auth(req, res, next) {
  try {
    const h = String(req.headers.authorization || "");
    const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (!t) return res.status(401).json({ ok: false, error: "غير مصرح — سجل الدخول أولاً" });
    req.uid = (await admin.auth().verifyIdToken(t)).uid;
    next();
  } catch (e) { res.status(401).json({ ok: false, error: "جلسة غير صالحة — أعد تسجيل الدخول" }); }
}

/* ---------- helpers ---------- */
function readWallet(w) {
  const o = (w && typeof w === "object") ? w : { balance: Number(w || 0) };
  return Object.assign({}, o, {
    balance: Math.max(0, Number(o.balance != null ? o.balance : (o.coins || 0)) || 0),
    senderBonusBalance: Math.max(0, Number(o.senderBonusBalance || 0) || 0),
    recipientRewardBalance: Math.max(0, Number(o.recipientRewardBalance || 0) || 0),
    diamonds: Math.max(0, Number(o.diamonds || 0) || 0),
  });
}
/* يرجّع نسخة محفظة جديدة بعد تعديل حقول معينة (ويشيل حقل coins القديم) */
function patchWallet(w, patch) {
  const o = Object.assign({}, (w && typeof w === "object") ? w : {}, readWallet(w), patch);
  delete o.coins;
  return o;
}
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/* ---------- إعدادات من app_settings (تتعدل من لوحة التحكم) ---------- */
const SETTING_CACHE = new Map(); /* key → { t, p } — إعدادات لوحة التحكم بتتحدّث خلال 5 ثواني بالكتير */
const SETTING_TTL_MS = 5000;
async function getSetting(key, def) {
  try {
    const now = Date.now();
    let c = SETTING_CACHE.get(key);
    if (!c || now - c.t > SETTING_TTL_MS) {
      c = { t: now, p: db.ref("app_settings/" + key).once("value").then((s) => s.val()) };
      SETTING_CACHE.set(key, c);
      c.p.catch(() => { if (SETTING_CACHE.get(key) === c) SETTING_CACHE.delete(key); });
    }
    const v = await c.p;
    return v == null ? def : v;
  } catch (e) { return def; }
}
const DEFAULT_PACKAGES = [
  { id: "p50", coins: 50000, price: 50 }, { id: "p100", coins: 100000, price: 100 },
  { id: "p250", coins: 250000, price: 250 }, { id: "p500", coins: 500000, price: 500 },
  { id: "p1000", coins: 1000000, price: 1000 }, { id: "p2500", coins: 2500000, price: 2500 },
];
async function getPackages() {
  const v = await getSetting("topupPackages", null);
  const arr = Array.isArray(v) ? v : (v && typeof v === "object" ? Object.values(v) : []);
  const list = arr.filter((p) => p && Number(p.coins) > 0 && Number(p.price) > 0)
    .map((p, i) => ({ id: String(p.id || ("p" + i)), coins: Math.floor(Number(p.coins)), price: Number(p.price) }));
  return list.length ? list : DEFAULT_PACKAGES;
}

/* ---------- خصم/رد رصيد (الرصيد أولاً ثم رصيد المكافآت) ---------- */
async function spend(uid, price) {
  let enough = true, usedMain = 0, usedBonus = 0;
  const r = await db.ref("economy/wallets/" + uid).transaction((w) => {
    enough = true; usedMain = 0; usedBonus = 0;
    if (w === null) return null; /* أول استدعاء من الكاش — Firebase هيعيد بالقيمة الحقيقية */
    const cur = readWallet(w);
    if (cur.balance + cur.senderBonusBalance < price) { enough = false; return; }
    usedMain = Math.min(cur.balance, price); usedBonus = price - usedMain;
    return patchWallet(w, { balance: cur.balance - usedMain, senderBonusBalance: cur.senderBonusBalance - usedBonus });
  });
  if (!r.committed || !enough || !r.snapshot.exists()) return { ok: false };
  return { ok: true, main: usedMain, bonus: usedBonus, wallet: readWallet(r.snapshot.val()) };
}
async function refund(uid, parts) {
  await db.ref("economy/wallets/" + uid).transaction((w) => {
    const cur = readWallet(w);
    return patchWallet(w, { balance: cur.balance + parts.main, senderBonusBalance: cur.senderBonusBalance + parts.bonus });
  });
}
function adminOnly(req, res, next) {
  db.ref("users/" + req.uid + "/isAdmin").once("value").then((s) => {
    if (s.val() === true) return next();
    res.status(403).json({ ok: false, error: "للأدمن فقط" });
  }).catch(() => res.status(500).json({ ok: false, error: "تعذر التحقق من الصلاحية" }));
}
function superAdminOnly(req, res, next) {
  db.ref("superAdmins/" + req.uid).once("value").then((s) => {
    if (s.val() === true) return next();
    res.status(403).json({ ok: false, error: "للسوبر أدمن فقط" });
  }).catch(() => res.status(500).json({ ok: false, error: "تعذر التحقق من الصلاحية" }));
}
/* Firebase بيرفض أي قيمة undefined (كانت بترمي خطأ متزامن وبتوقّف العملية بعد التنفيذ) — بنشيلها ونبلع أي خطأ في السجل */
const audit = (e) => {
  try {
    const clean = {};
    Object.keys(e || {}).forEach((k) => { if (e[k] !== undefined) clean[k] = e[k]; });
    return db.ref("adminAuditLogs").push(Object.assign({ createdAt: Date.now() }, clean)).catch(() => {});
  } catch (_) { return Promise.resolve(); }
};

app.get("/health", (_req, res) => res.json({ ok: true, agoraAppId: agoraCreds().appId, agoraCertSet: !!agoraCreds().cert, agoraCandidates: agoraCreds().pairs.length, build: SERVER_BUILD }));
app.get("/", (_req, res) => res.json({ ok: true, service: "real-voice", version: "2026-12-13-push-fix", routes: ["/rtc-token (GET/POST)", "/initWallet", "/sendGift", "/luckySend", "/rankings", "/roomRank", "/convertDiamonds", "/buyFrame", "/buyEntrance", "/dailyCheckinStatus", "/dailyCheckin", "/buyRoomBackground", "/roomBackgroundGallery", "/buyRoomBackgroundCatalog", "/removeRoomBackground", "/admin/roomBg*", "/topupRequest", "/admin/approveTopup", "/admin/rejectTopup", "/admin/agentSet", "/admin/agentFund", "/greedylion/state", "/greedylion/bet", "/greedylion/myHistory", "/admin/greedylionStats", "/admin/agentList", "/agent/me", "/agent/lookup", "/agent/send", "/admin/superAdmin*", "/admin/bd*", "/superadmin/*"] }));

/* ---------- Agora token ---------- */
/* App ID في Agora مش سر (بيظهر في الكلاينت أصلاً) فبنثبّته كقيمة افتراضية.
   ده بيصلّح الغلطة الشائعة على Vercel: لصق الـ Certificate في AGORA_APP_ID أو العكس. */
const DEFAULT_AGORA_APP_ID = "fdfa1443d6c64326bfe61199d1e9c2d4";
/* شهادة مشروع Agora الحالي (Default Project) — مثبّتة كأول احتمال عشان الصوت ما يقعش لو متغيرات Vercel قديمة أو في مشروع غلط.
   المتغيرات (لو متظبطة صح) بتتجرّب بعدها كاحتياطي. */
const DEFAULT_AGORA_CERT = "ca0d32eaa04f4672885fa3688ead1fe2";
const SERVER_BUILD = "agora-pinned-1";
function agoraCreds() {
  const clean = (v) => String(v || "").trim().replace(/^["']|["']$/g, "");
  const isKey = (v) => /^[0-9a-fA-F]{32}$/.test(v);
  const a = clean(process.env.AGORA_APP_ID), c = clean(process.env.AGORA_APP_CERTIFICATE);
  const known = clean(process.env.AGORA_REAL_APP_ID) || DEFAULT_AGORA_APP_ID;
  const eq = (x, y) => String(x).toLowerCase() === String(y).toLowerCase();
  /* App ID و Certificate الاتنين 32 حرف hex ومينفعش نفرّق بينهم بالشكل، فبنجهّز كل الاحتمالات المنطقية
     والتطبيق بيجرّبهم بالترتيب لحد ما Agora تقبل واحد (بدل ما كل الصوت يقع بسبب لصق متغير مكان التاني). */
  const pairs = [];
  const add = (appId, cert) => { if (isKey(appId) && isKey(cert) && !eq(appId, cert) && !pairs.some((p) => eq(p.appId, appId) && eq(p.cert, cert))) pairs.push({ appId, cert }); };
  add(known, DEFAULT_AGORA_CERT);   /* الأول دايماً: المشروع الحالي المثبّت */
  if (a && c) {
    if (eq(a, known)) add(a, c);
    else if (eq(c, known)) add(c, a);
    else { add(a, c); add(c, a); add(known, c); add(known, a); }   /* مشروع Agora جديد: نثق في أسماء المتغيرات أولاً */
  } else if (a || c) {
    const x = a || c;
    add(known, x);
  }
  const first = pairs[0] || { appId: known, cert: "" };
  return { appId: first.appId, cert: first.cert, pairs, swapped: !!a && !eq(a, first.appId) };
}
function buildRtc(req, res, body, forceAudience) {
  try {
    const { pairs, swapped } = agoraCreds();
    if (swapped) console.warn("[rtc-token] تحذير: AGORA_APP_ID/AGORA_APP_CERTIFICATE متبدّلين أو مختلفين عن الـ App ID المعروف — السيرفر هيجرّب كل الاحتمالات تلقائياً، صحّح المتغيرات.");
    if (!pairs.length) { console.error("[rtc-token] AGORA_APP_CERTIFICATE ناقص أو مش 32 حرف في متغيرات السيرفر"); return res.status(500).json({ ok: false, error: "إعدادات Agora ناقصة في السيرفر (AGORA_APP_CERTIFICATE)" }); }
    const channelName = String((body && body.channelName) || "").trim();
    const uid = Number((body && body.uid) || 0) >>> 0;
    if (!channelName) return res.status(400).json({ ok: false, error: "channelName مطلوب" });
    const role = (forceAudience || (body && body.role) === "audience") ? RtcRole.SUBSCRIBER : RtcRole.PUBLISHER;
    /* مهم: مكتبة agora-token v2 بتاخد المدة بالثواني من دلوقتي (مش وقت UNIX مطلق). */
    const ttl = 6 * 3600;
    const list = pairs.slice(0, 4).map((p) => ({ appId: p.appId, token: RtcTokenBuilder.buildTokenWithUid(p.appId, p.cert, channelName, uid, role, ttl, ttl) }));
    return res.json({ ok: true, token: list[0].token, appId: list[0].appId, uid, channelName, expiresIn: ttl, alts: list.slice(1) });
  } catch (e) { console.error("[rtc-token]", e); return res.status(500).json({ ok: false, error: "فشل إنشاء تصريح الصوت" }); }
}
/* GET: للضيوف أو لو فشل الـ POST — بدون تسجيل دخول يُعطى دور مستمع فقط */
app.get("/rtc-token", async (req, res) => {
  let isUser = false;
  try {
    const h = String(req.headers.authorization || ""); const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (t) { await admin.auth().verifyIdToken(t); isUser = true; }
  } catch (e) { /* ضيف */ }
  buildRtc(req, res, req.query, !isUser);
});
app.post("/rtc-token", auth, (req, res) => buildRtc(req, res, req.body, false));
/* ---------- wallet init ---------- */
/* قائمة الهدايا لكل المستخدمين (يقرأها السيرفر بصلاحيات الأدمن فلا تعتمد على قواعد القراءة) */
app.post("/gifts", auth, async (_req, res) => {
  try { res.json({ ok: true, gifts: (await db.ref("gifts").once("value")).val() || {} }); }
  catch (e) { res.status(500).json({ ok: false, error: "تعذر تحميل الهدايا" }); }
});

/* 🎁 هدية الترحيب: عملات مجانية مرة واحدة للمستخدم الجديد المسجّل (مش الزائر). الإعدادات من app_settings/welcomeGift = { enabled, coins, days } */
app.post("/claimWelcome", auth, async (req, res) => {
  try {
    const cfg = (await getSetting("welcomeGift", null)) || {};
    const coins = Math.floor(Number(cfg.coins != null ? cfg.coins : 5000)) || 0;
    const days = Number(cfg.days) > 0 ? Number(cfg.days) : 7;
    if (cfg.enabled === false || coins <= 0) return res.json({ ok: true, granted: 0 });
    const u = await admin.auth().getUser(req.uid);
    if (!u.providerData || !u.providerData.length) return res.json({ ok: true, granted: 0, reason: "guest" }); /* الزائر مالوش هدية */
    const created = Date.parse(u.metadata && u.metadata.creationTime) || 0;
    if (!created || Date.now() - created > days * 86400000) return res.json({ ok: true, granted: 0 }); /* حساب قديم */
    const c = await db.ref("welcomeGift/" + req.uid).transaction((cur) => (cur === null ? { t: Date.now(), coins } : undefined));
    if (!c.committed) return res.json({ ok: true, granted: 0 }); /* اتاخدت قبل كده */
    let wallet;
    try {
      const r = await db.ref("economy/wallets/" + req.uid).transaction((w) => patchWallet(w, { balance: readWallet(w).balance + coins }));
      wallet = readWallet(r.snapshot.val());
    } catch (e) { await db.ref("welcomeGift/" + req.uid).remove().catch(() => {}); throw e; }
    db.ref("economy/transactions").push({ type: "welcomeGift", to: req.uid, coins, t: admin.database.ServerValue.TIMESTAMP }).catch(() => {});
    res.json({ ok: true, granted: coins, balance: wallet.balance });
  } catch (e) { console.error("[claimWelcome]", e); res.status(500).json({ ok: false, error: "تعذر إضافة هدية الترحيب" }); }
});


/* ================= 🆔 ID المستخدم: بيبدأ من 15899806 وبيزيد 1 لكل مستخدم جديد (بيتعيّن من السيرفر بس) ================= */
const USER_ID_START = 15899806;
const USER_ID_MAX = 99999999;
const okSid = (v) => { v = String(v == null ? "" : v).trim(); return /^\d{3,10}$/.test(v) ? v : ""; };
async function sidTaken(id, uid) {
  for (const node of ["publicProfiles", "users"]) for (const v of [id, Number(id)]) {
    const hit = (await db.ref(node).orderByChild("specialId").equalTo(v).limitToFirst(3).once("value")).val() || {};
    if (Object.keys(hit).some((k) => k !== uid)) return true;
  }
  return false;
}
/* بيحجز رقم جديد من العداد (transaction ذرّي) وبيتخطى أي رقم مستخدم قبل كده */
async function allocNewId(uid, usedSet) {
  for (let tries = 0; tries < 50; tries++) {
    const r = await db.ref("system/userIdCounterV2/lastAssignedId").transaction((c) => {
      let n = typeof c === "number" && isFinite(c) ? Math.floor(c) : USER_ID_START - 1;
      if (n < USER_ID_START - 1) n = USER_ID_START - 1;
      if (n >= USER_ID_MAX) return;
      return n + 1;
    });
    if (!r.committed) throw new Error("ID counter exhausted");
    const id = String(r.snapshot.val());
    if (usedSet) { if (usedSet.has(id)) continue; usedSet.add(id); return id; }
    if (!(await sidTaken(id, uid))) return id;
  }
  throw new Error("could not allocate id");
}
const _idBusy = new Map();
/* يضمن إن المستخدم عنده ID (في users و publicProfiles)، ولو مفيش بيدّيه رقم جديد. آمن للاستدعاء أكتر من مرة. */
function ensureUserId(uid) {
  if (_idBusy.has(uid)) return _idBusy.get(uid);
  const p = (async () => {
    const [a, b] = await Promise.all([db.ref("users/" + uid + "/specialId").once("value"), db.ref("publicProfiles/" + uid + "/specialId").once("value")]);
    const own = okSid(a.val()), pub = okSid(b.val());
    let id = own || pub;
    if (id && await sidTaken(id, uid)) {
      /* مكرر عند حد تاني: الأقدم يحتفظ بيه (نفس منطق fixDuplicateIds) — هنا بنقارن بالـ createdAt */
      const ca = Number((await db.ref("users/" + uid + "/createdAt").once("value")).val()) || Infinity;
      let older = false;
      for (const v of [id, Number(id)]) {
        const hit = (await db.ref("publicProfiles").orderByChild("specialId").equalTo(v).limitToFirst(3).once("value")).val() || {};
        for (const k of Object.keys(hit)) if (k !== uid) {
          const co = Number((await db.ref("users/" + k + "/createdAt").once("value")).val()) || Infinity;
          if (co <= ca) older = true;
        }
      }
      if (older) id = "";
    }
    if (!id) id = await allocNewId(uid);
    if (own !== id || pub !== id) await db.ref().update({ ["users/" + uid + "/specialId"]: id, ["publicProfiles/" + uid + "/specialId"]: id });
    return id;
  })();
  _idBusy.set(uid, p);
  const clear = () => { if (_idBusy.get(uid) === p) _idBusy.delete(uid); };
  p.then(clear, clear);
  return p;
}
app.post("/ensureId", auth, async (req, res) => {
  try { res.json({ ok: true, id: await ensureUserId(req.uid) }); }
  catch (e) { console.error("[ensureId]", e); res.status(500).json({ ok: false, error: "تعذر تعيين الـ ID — حاول تاني" }); }
});

app.post("/initWallet", auth, async (req, res) => {
  try {
    ensureUserId(req.uid).catch((e) => console.error("[initWallet/ensureId]", e && e.message));
    const ref = db.ref("economy/wallets/" + req.uid);
    const r = await ref.transaction((w) => (w == null ? { balance: INITIAL_COINS, senderBonusBalance: 0, recipientRewardBalance: 0, diamonds: 0 } : w));
    const w = readWallet(r.snapshot.val());
    res.json({ ok: true, balance: w.balance, senderBonusBalance: w.senderBonusBalance, recipientRewardBalance: w.recipientRewardBalance, diamonds: w.diamonds });
  } catch (e) { console.error("[initWallet]", e); res.status(500).json({ ok: false, error: "تعذر تجهيز المحفظة" }); }
});

/* ---------- ترتيب الغرف / المساهمة (الثروة) / الشهرة (الجاذبية): يومي - أسبوعي - شهري بتوقيت UTC+3 ----------
   كل هدية بتزوّد 3 عدّادات × 3 فترات في rankings/{kind}/{periodKey}/{id} (بيتصفّر لوحده لأن المفتاح بيتغيّر). */
const RK_TZ = 3 * 3600e3;
function rkParts(ts) { const d = new Date((ts || Date.now()) + RK_TZ), p = (n) => String(n).padStart(2, "0"); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay(), p }; }
function rankKeys(ts) {
  const t = rkParts(ts), p = t.p, w = new Date(Date.UTC(t.y, t.m, t.d - t.wd)), wy = w.getUTCFullYear() + p(w.getUTCMonth() + 1) + p(w.getUTCDate());
  return { d: "d" + t.y + p(t.m + 1) + p(t.d), w: "w" + wy, m: "m" + t.y + p(t.m + 1) };
}
function rankResetAt(per) {
  const t = rkParts();
  const loc = per === "d" ? Date.UTC(t.y, t.m, t.d + 1) : per === "w" ? Date.UTC(t.y, t.m, t.d - t.wd + 7) : Date.UTC(t.y, t.m + 1, 1);
  return loc - RK_TZ;
}
function rankBump(kind, id, amt) {
  amt = Math.floor(Number(amt) || 0); if (!id || !(amt > 0)) return [];
  const k = rankKeys(), inc = admin.database.ServerValue.increment(amt);
  return ["d", "w", "m"].map((per) => { try { return db.ref("rankings/" + kind + "/" + k[per] + "/" + id).set(inc); } catch (_) { return Promise.resolve(); } });
}
function rankBumpRC(roomId, uid, amt) {
  amt = Math.floor(Number(amt) || 0); if (!roomId || !uid || !(amt > 0)) return [];
  const k = rankKeys(), inc = admin.database.ServerValue.increment(amt);
  return ["d", "w", "m"].map((per) => { try { return db.ref("rankings/rc/" + roomId + "/" + k[per] + "/" + uid).set(inc); } catch (_) { return Promise.resolve(); } });
}
function rankBumpAll(o) { return [...rankBump("room", o.roomId, o.room), ...rankBump("wealth", o.from, o.wealth), ...rankBump("charm", o.to, o.charm), ...rankBumpRC(o.roomId, o.from, o.room)]; }
/* مساهمات غرفة معينة (مين بعت هدايا فيها) + إجمالي الغرفة في الفترة */
app.post("/roomRank", auth, async (req, res) => {
  try {
    const roomId = String((req.body && req.body.roomId) || "");
    if (!roomId || /[.#$\[\]\/]/.test(roomId)) return res.status(400).json({ ok: false, error: "غرفة غير صالحة" });
    const per = ["d", "w", "m"].includes(req.body && req.body.period) ? req.body.period : "d";
    const key = rankKeys()[per];
    const [snap, tot] = await Promise.all([
      db.ref("rankings/rc/" + roomId + "/" + key).orderByValue().limitToLast(50).once("value"),
      db.ref("rankings/room/" + key + "/" + roomId).once("value"),
    ]);
    const rows = []; snap.forEach((c) => { const v = Number(c.val()) || 0; if (v > 0) rows.push({ id: c.key, v }); });
    rows.sort((a, b) => b.v - a.v);
    res.json({ ok: true, period: per, rows, total: Number(tot.val()) || 0, resetAt: rankResetAt(per) });
  } catch (e) { console.error("[roomRank]", e); res.status(500).json({ ok: false, error: "تعذر تحميل المساهمات" }); }
});
const rkCache = new Map();
app.post("/rankings", auth, async (req, res) => {
  try {
    const kind = ["room", "wealth", "charm"].includes(req.body && req.body.kind) ? req.body.kind : "room";
    const per = ["d", "w", "m"].includes(req.body && req.body.period) ? req.body.period : "d";
    const key = rankKeys()[per], ck = kind + key, hit = rkCache.get(ck);
    let rows;
    if (hit && Date.now() - hit.t < 15000) rows = hit.rows;
    else {
      const snap = await db.ref("rankings/" + kind + "/" + key).orderByValue().limitToLast(50).once("value");
      rows = []; snap.forEach((c) => { const v = Number(c.val()) || 0; if (v > 0) rows.push({ id: c.key, v }); });
      rows.sort((a, b) => b.v - a.v);
      rkCache.set(ck, { t: Date.now(), rows });
      if (rkCache.size > 60) rkCache.delete(rkCache.keys().next().value);
    }
    let mine = 0;
    if (kind !== "room") mine = Number((await db.ref("rankings/" + kind + "/" + key + "/" + req.uid).once("value")).val()) || 0;
    res.json({ ok: true, kind, period: per, key, rows, mine, resetAt: rankResetAt(per), now: Date.now() });
  } catch (e) { console.error("[rankings]", e); res.status(500).json({ ok: false, error: "تعذر تحميل الترتيب" }); }
});

/* ---------- send normal gift ----------
   - مسموح الإرسال لأي حد (ولنفسك كمان).
   - المرسل بيتخصم منه السعر كامل.
   - المستلم بياخد "ماسات" بنسبة diamondPct من السعر (الافتراضي 50%) بدل العملات.
   - لو أي خطوة فشلت بعد الخصم بنرجّع الفلوس للمرسل. */
app.post("/sendGift", auth, async (req, res) => {
  let spent = null, done = false; const from = req.uid;
  try {
    const roomId = String((req.body && req.body.roomId) || "");
    const to = String((req.body && req.body.toUid) || "");
    const giftId = String((req.body && req.body.giftId) || "");
    if (!roomId || !to || !giftId) return res.status(400).json({ ok: false, error: "بيانات الهدية ناقصة" });

    const g = (await db.ref("gifts/" + giftId).once("value")).val();
    if (!g || g.active === false) return res.status(404).json({ ok: false, error: "الهدية غير متاحة" });
    const isCbGift = String(g.cat || g.category || "") === "CB";
    if (isCbGift) {
      const pr = (await db.ref("cbPairs/" + from).once("value")).val();
      if (pr !== to) return res.status(403).json({ ok: false, error: "هدية CB بتتبعت لشريكك بس" });
      const pk = [from, to].sort().join("__");
      db.ref("cbDays/" + pk).transaction((v) => (Number(v) || 0) + 1).catch(() => {});
      db.ref().update({ ["cbLive/" + from]: to, ["cbLive/" + to]: from }).catch(() => {});
    }
    const price = Math.floor(Number(g.p != null ? g.p : g.price));
    if (!Number.isFinite(price) || price <= 0) { console.error("[sendGift] سعر غير صالح للهدية " + giftId, g); return res.status(400).json({ ok: false, error: "سعر الهدية غير صالح" }); }
    const isLuckyG = g.type === "lucky" || !!(g.luck && g.luck.enabled);
    const gName = String(g.n || g.name || "هدية"), gEmoji = String(g.e || g.emoji || "🎁");
    const qty = clamp(Math.floor(Number(req.body && req.body.qty) || 1), 1, 100); /* كمية الهدية في طلب واحد (بدل 100 طلب ورا بعض) */
    const total = price * qty;

    /* لا تشترط وجود ملف عام منفصل عند الإرسال للنفس؛ قد يكون الحساب
       مسجلاً ومحفظته مهيأة بينما publicProfiles لم يكتمل إنشاؤه بعد.
       أما إرسال الهدايا للآخرين فيظل مشروطاً بوجود المستلم كما كان. */
    if (to !== from) {
      const toExists = (await db.ref("publicProfiles/" + to).once("value")).exists() || (await db.ref("economy/wallets/" + to).once("value")).exists();
      if (!toExists) return res.status(404).json({ ok: false, error: "المستلم غير موجود" });
    }

    spent = await spend(from, total);
    if (!spent.ok) return res.status(402).json({ ok: false, code: "INSUFFICIENT", error: "رصيدك غير كافٍ لإرسال هذه الهدية" });

    /* الماس اتنقل لوكالة المضيفين: بيتحسب في تارجت المضيف (لو المستلم مضيف في وكالة) بنسبة هدية عادية/حظ */
    const hc = await haCredit(to, total, isLuckyG ? "lucky" : "normal", from).catch(() => ({ d: 0, pct: 0 }));
    const diamonds = hc.d, pct = hc.pct;
    done = true; /* من هنا الفلوس اتحركت بشكل سليم */

    const fromName = (await db.ref("publicProfiles/" + from + "/name").once("value")).val() || "";
    await Promise.allSettled([
      db.ref("users/" + to + "/receivedGifts/" + giftId).transaction((c) => { const n = (c && typeof c === "object") ? Number(c.count || 0) : Number(c || 0); return n + qty; }),
      db.ref("users/" + to + "/charm").transaction((c) => (Number(c) || 0) + total),
      /* نسخة عامة من حائط الهدايا والجاذبية: عشان باقي المستخدمين يشوفوها في ملف المستلم */
      db.ref("publicProfiles/" + to + "/receivedGifts/" + giftId).transaction((c) => { const n = (c && typeof c === "object") ? Number(c.count || 0) : Number(c || 0); return n + qty; }),
      db.ref("publicProfiles/" + to + "/charm").transaction((c) => (Number(c) || 0) + total),
      /* قيمة الثروة للمرسل: 1 كوينز = 1 ثروة (هدايا الحظ كل 10 = 1) */
      db.ref("users/" + from + "/xp").transaction((c) => (Number(c) || 0) + (isLuckyG ? Math.floor(total / 10) : total)),
      db.ref("publicProfiles/" + from + "/xp").transaction((c) => (Number(c) || 0) + (isLuckyG ? Math.floor(total / 10) : total)),
      db.ref("users/" + to + "/receivedGiftLog").push({ from, fromName: String(fromName), giftId, giftName: gName, e: gEmoji, count: qty, price, t: admin.database.ServerValue.TIMESTAMP }),
      db.ref("economy/transactions").push({ type: "gift", from, to, roomId, giftId, price, qty, diamonds, pct, t: admin.database.ServerValue.TIMESTAMP }),
      ...rankBumpAll({ roomId, from, to, room: total, charm: total, wealth: isLuckyG ? Math.floor(total / 10) : total }),
    ]);
    /* شريط الهدية العام: بيظهر فوق في كل الغرف والرئيسية عند كل المستخدمين (لا يؤثر على نجاح الإرسال لو فشل) */
    try {
      const minP = Math.max(0, Number(await getSetting("giftBannerMin", 0)) || 0);
      if (price >= minP) {
        const [fp, tp] = await Promise.all([db.ref("publicProfiles/" + from).once("value"), db.ref("publicProfiles/" + to).once("value")]);
        const F = fp.val() || {}, T = tp.val() || {};
        /* تنظيف شرائط الهدايا القديمة (لأن setTimeout مش مضمون على Vercel) */
        try {
          const oldSnap = await db.ref("giftBanners").orderByKey().limitToFirst(30).once("value");
          const cutoff = Date.now() - 60000, rm = [];
          oldSnap.forEach((c) => { const v = c.val(); if (v && Number(v.t) && Number(v.t) < cutoff) rm.push(c.ref.remove().catch(() => {})); });
          await Promise.all(rm);
        } catch (_) {}
        const bref = db.ref("giftBanners").push();
        await bref.set({
          from, to, roomId,
          fromName: String(F.name || fromName || ""), fromSid: String(F.specialId || ""), fromPhoto: String(F.photo || ""),
          toName: String(T.name || ""), toSid: String(T.specialId || ""),
          giftId, n: gName, e: gEmoji, img: String(g.gifUrl || g.image || ""), p: price, qty,
          t: admin.database.ServerValue.TIMESTAMP
        });
        setTimeout(() => { bref.remove().catch(() => {}); }, 60000);
      }
    } catch (be) { console.error("[sendGift] banner", be); }
    res.json({ ok: true, balance: spent.wallet.balance, senderBonusBalance: spent.wallet.senderBonusBalance, price, qty, giftId, diamonds });
  } catch (e) {
    console.error("[sendGift]", e);
    if (spent && spent.ok && !done) { try { await refund(from, spent); } catch (r) { console.error("[sendGift] فشل الرد!", from, spent, r); } }
    res.status(500).json({ ok: false, error: "تعذر إرسال الهدية" });
  }
});


/* =====================================================================
   🍀 هدايا الحظ — كل الحساب على السيرفر (المتصفح مالوش أي تأثير على النتيجة)
   الحماية:
   1) رقم عشوائي مشفّر (crypto.randomInt) مش Math.random.
   2) رفض أي هدية RTP بتاعها أعلى من luckyMaxRtp (افتراضي 95%).
   3) سقف الجوائز من الإيراد الفعلي: مجموع الجوائز ≤ (الإيراد × luckyPoolCapPct%) + احتياطي البداية.
      لو الجايزة أكبر من اللي في الصندوق بتتنزّل لأكبر جايزة تتغطّى (أو 0) — فالجوايز الكبيرة (×100 / ×1000) مستحيل تفلّس المنصة.
   4) سقف صافي ربح اللاعب يومياً (luckyDailyNetCap).
   5) txId لمنع التكرار، ورد الفلوس تلقائياً لو أي خطوة فشلت قبل الدفع.
   ===================================================================== */
const crypto = require("crypto");
const secureRand = () => crypto.randomInt(0, 1000000000) / 1000000000;
function cleanLuckOdds(g) {
  const raw = g && g.luck && g.luck.odds ? (Array.isArray(g.luck.odds) ? g.luck.odds : Object.values(g.luck.odds)) : [];
  const odds = raw.map((o) => ({ mult: Math.max(0, Number(o && o.mult) || 0), pct: Math.max(0, Number(o && o.pct) || 0) })).filter((o) => o.pct > 0);
  const tot = odds.reduce((a, o) => a + o.pct, 0);
  const rtp = odds.reduce((a, o) => a + o.mult * o.pct, 0); /* % من سعر الهدية */
  return { odds, tot, rtp };
}
function rollLuckMult(odds, tot) {
  let x = secureRand() * tot, a = 0;
  for (const o of odds) { a += o.pct; if (x < a) return o.mult; }
  return odds[odds.length - 1].mult;
}
/* =====================================================================
   🎯 نظام الشرائح (Tiers) — عائد مستهدف (Target RTP) مش حد أقصى
   - المضاعفات (×0.2 … ×1000) من سعر الهدية، وجايزة الرمية = السعر × المضاعف بالكامل في المحفظة.
   - ضربات صغيرة كتير (المحفظة بتتحرك باستمرار) + ضربات كبيرة نادرة (×5 ×10 ×20 ×30 ×50 ×100 ×1000) بشريط.
   - احتمال الفوز W بيتحسب تلقائياً = (العائد المستهدف ÷ متوسط المضاعف عند الفوز) → العائد على المدى الطويل = الهدف بالظبط.
   - ضابط تكيّفي: لو الدفع الفعلي أقل/أعلى من الهدف لهدية معينة، W بيتعدّل بنسبة بسيطة عشان يرجع للهدف.
   - الإعدادات (app_settings): luckyMode ("tiers" افتراضي | "legacy" للنظام القديم)، luckyTargetRtp، luckyTiers، luckyBannerMinMult، luckyMaxWinChance
   ===================================================================== */
const DEFAULT_LUCK_TIERS = [
  { m: 0.3, w: 22 }, { m: 0.5, w: 18 }, { m: 1, w: 14 }, { m: 1.5, w: 8 }, { m: 2, w: 6 }, { m: 3, w: 4 },
  /* أوزان الضربات الكبيرة موزعة عشان كل المستويات (×5 … ×1000) تظهر — قبل كده ×5 كان بياخد ~80% من الضربات الكبيرة. العائد الكلي مضبوط تلقائياً في luckRollsTiered */
  { m: 5, w: 28 }, { m: 10, w: 23 }, { m: 20, w: 17 }, { m: 30, w: 13 }, { m: 50, w: 9 }, { m: 100, w: 6 }, { m: 1000, w: 1.5 },
];
const LUCK_BADGES = [1000, 100, 50, 30, 20, 10, 5];
const luckTierLabel = (mult) => { for (const b of LUCK_BADGES) if (mult >= b) return b; return 0; };
function cleanTiers(raw) {
  const arr = raw ? (Array.isArray(raw) ? raw : Object.values(raw)) : [];
  let t = arr.map((o) => ({ m: Number(o && o.m), w: Number(o && o.w) })).filter((o) => Number.isFinite(o.m) && o.m > 0 && Number.isFinite(o.w) && o.w > 0);
  if (!t.length) t = DEFAULT_LUCK_TIERS;
  const tot = t.reduce((a, o) => a + o.w, 0);
  const em = t.reduce((a, o) => a + o.m * o.w, 0) / tot; /* متوسط المضاعف عند الفوز */
  return { tiers: t, odds: t.map((o) => ({ mult: o.m, pct: o.w })), tot, em };
}
/* احتمال الفوز اللازم للوصول للعائد المستهدف + تعديل تكيّفي من إحصائيات الهدية الفعلية */
function luckWinChance(targetPct, em, st, price, maxW) {
  let W = (targetPct / 100) / em;
  const sin = Number(st && st.in) || 0, sout = Number(st && st.out) || 0;
  const expected = sin * targetPct / 100;
  const adj = clamp((expected - sout) / Math.max(expected, price * 2000), -0.12, 0.3);
  return clamp(W * (1 + adj), 0.02, maxW);
}
/* 🎯 نتيجة الإرسال الكامل (مهما كانت الكمية/الكومبو) عشوائية: يا خسارة، يا مكسب صغير، يا ضربة كبيرة (×5 فما فوق).
   - الجايزة = إجمالي الهدية (السعر × الكمية) × المضاعف، بتدخل المحفظة كاملة وبتظهر في الشريط لو ضربة كبيرة.
   - bigShare = نسبة العائد اللي بتيجي من الضربات الكبيرة (luckyBigShare، افتراضي 65%) والباقي من المكاسب الصغيرة.
   - الاحتمالات محسوبة عشان العائد الكلي = العائد المستهدف بالظبط، وفيه ضابط تكيّفي خفيف. */
/* 🎯 تكرار الشرايط حسب سعر الهدية: هدية رخيصة (≤100) = ضربات ×5/×10/×20 كتير، هدية غالية (≥1000) = ضربات أقل وأكبر. العائد الكلي (RTP) ثابت. */
function luckFreqK(price) { const lp = Math.log10(Math.max(1, Number(price) || 1)); return clamp(0.6 * (3 - lp), 0, 0.6); }
function luckRollsTiered(tiers, T, st, price, qty, bigFrom, maxW, bigShare, seats, freqK) {
  seats = Math.max(1, Math.floor(Number(seats) || 1));
  const kk = Number(freqK) > 0 ? Number(freqK) : 0;
  const bigRaw = tiers.filter((o) => o.m >= bigFrom), m0 = bigRaw.length ? Math.min(...bigRaw.map((x) => x.m)) : 1;
  if (kk > 0) tiers = tiers.map((o) => o.m >= bigFrom ? { m: o.m, w: o.w * Math.pow(m0 / o.m, kk) } : o);
  const small = tiers.filter((o) => o.m < bigFrom);
  let big = tiers.filter((o) => o.m >= bigFrom);
  const smallTot = small.reduce((a, o) => a + o.w, 0);
  const Es = smallTot > 0 ? small.reduce((a, o) => a + o.m * o.w, 0) / smallTot : 0;
  const sin = Number(st && st.in) || 0, sout = Number(st && st.out) || 0, tf = T / 100;
  const expected = sin * tf;
  const f = 1 + clamp((expected - sout) / Math.max(expected, price * 2000), -0.12, 0.3);
  const calc = () => {
    const bigTot = big.reduce((a, o) => a + o.w, 0), Eb = bigTot > 0 ? big.reduce((a, o) => a + o.m * o.w, 0) / bigTot : 0;
    const shB = Eb > 0 ? (Es > 0 ? bigShare : 1) : 0;
    const q = Eb > 0 ? clamp(tf * shB / Eb * f, 0, 0.6) : 0; /* احتمال ضربة كبيرة للإرسال */
    return { bigTot, Eb, shB, q };
  };
  let c = calc();
  /* 🐉 الهدايا الرخيصة: أعلى مستوى (×1000) يطلع تقريباً مرة كل ~2000 ضغطة (من غير ما العائد الكلي يتغير — q بيتظبط تلقائياً) */
  if (kk > 0 && big.length > 1 && c.q > 0) {
    const top = big.reduce((x, o) => (o.m > x.m ? o : x), big[0]), others = big.filter((o) => o !== top), ot = others.reduce((a, o) => a + o.w, 0);
    const pTop = (1 / 2000) * Math.min(1, kk / 0.6);
    let fs = 0.01;
    for (let i = 0; i < 5; i++) {
      big = others.concat([{ m: top.m, w: fs / (1 - fs) * ot }]);
      c = calc();
      fs = clamp(pTop / Math.max(c.q, 1e-6), 0.0005, 0.2);
    }
    big = others.concat([{ m: top.m, w: fs / (1 - fs) * ot }]);
    c = calc();
  }
  const bigTot = c.bigTot, q = c.q;
  const ps = Es > 0 ? clamp(tf * (1 - c.shB) / Es * f, 0, Math.min(maxW, 1 - q)) : 0; /* احتمال مكسب صغير للإرسال */
  /* 🪑 المقاعد: كل مقعد بيبعت طلب لوحده، فاحتمال الفوز لكل طلب بيتقسم على عدد المقاعد والجايزة بتتضرب فيه = المضاعف على إجمالي كل المقاعد.
     العائد الكلي (RTP) بيفضل زي ما هو بالظبط (احتمال ÷ N × جايزة × N). */
  /* كل قطعة في الكمية ليها رمية مستقلة (الكومبو بيجمّع ضغطات في طلب واحد، فلازم كل ضغطة تاخد فرصتها) — الجايزة = المضاعف × المقاعد */
  const rolls = Array.from({ length: qty }, () => 0), bigOdds = big.map((o) => ({ mult: o.m, pct: o.w })), smallOdds = small.map((o) => ({ mult: o.m, pct: o.w }));
  let ev = 0;
  for (let i = 0; i < qty; i++) {
    const u = secureRand(); let m = 0;
    if (u < q / seats) m = rollLuckMult(bigOdds, bigTot);
    else if (u < (q + ps) / seats) m = rollLuckMult(smallOdds, smallTot);
    if (m > 0) { rolls[i] = m * seats; if (m > ev) ev = m; }
  }
  return { rolls, ev, q, ps };
}
async function cleanOldGiftBanners() {
  try {
    const snap = await db.ref("giftBanners").orderByKey().limitToFirst(30).once("value");
    const cutoff = Date.now() - 60000, rm = [];
    snap.forEach((c) => { const v = c.val(); if (v && Number(v.t) && Number(v.t) < cutoff) rm.push(c.ref.remove().catch(() => {})); });
    await Promise.all(rm);
  } catch (_) {}
}

app.post("/luckySend", auth, async (req, res) => {
  const from = req.uid, b = req.body || {};
  const txId = String(b.txId || ""), roomId = String(b.roomId || ""), to = String(b.toUid || ""), giftId = String(b.giftId || "");
  const qty = clamp(Math.floor(Number(b.qty) || 1), 1, 999);
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(txId) || !roomId || !to || !giftId) return res.status(400).json({ ok: false, error: "بيانات الهدية ناقصة" });

  const txRef = db.ref("luckyTx/" + from + "/" + txId);
  let claimed = false, spent = null, credited = false, statsApplied = null;
  const bail = async (status, body) => { if (claimed) await txRef.remove().catch(() => {}); return res.status(status).json(body); };
  try {
    const c = await txRef.transaction((cur) => (cur === null ? { status: "pending", t: Date.now() } : undefined));
    if (!c.committed) {
      const v = c.snapshot.val();
      if (v && v.status === "done" && v.result) return res.json(v.result);
      return res.status(409).json({ ok: false, code: "PENDING", error: "العملية قيد المعالجة" });
    }
    claimed = true;

    /* ⚡ كل القراءات المستقلة بتتبعت مع بعض من أول لحظة (قبل كده ~10 قراءات ورا بعض = تأخير في كل ضغطة كومبو) */
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const dayRef = db.ref("luckyDaily/" + from + "/" + day);
    const dayP = dayRef.once("value"), statsP = db.ref("luckyStats/" + giftId).once("value");
    const toP = Promise.all([db.ref("publicProfiles/" + to).once("value"), db.ref("economy/wallets/" + to).once("value")]);
    dayP.catch(() => {}); statsP.catch(() => {}); toP.catch(() => {});
    ["luckyMaxRtp", "luckyMode", "luckyTargetRtp", "luckyPoolCapPct", "luckyReserve", "luckyDailyNetCap", "luckyMaxWinChance", "luckyTiers", "luckyBannerMinMult", "luckyBigShare", "luckyTiersCap", "giftBannerMin", "luckyFreqByPrice"].forEach((k) => { getSetting(k, null); });

    const [gSnap, enSnap, gEnSnap] = await Promise.all([
      db.ref("gifts/" + giftId).once("value"), db.ref("luckySettings/enabled").once("value"), db.ref("luckySettings/gifts/" + giftId + "/enabled").once("value"),
    ]);
    const g = gSnap.val();
    if (!g || g.active === false) return bail(404, { ok: false, error: "الهدية غير متاحة" });
    if (enSnap.val() === false || gEnSnap.val() === false || !(g.type === "lucky" || (g.luck && g.luck.enabled))) return bail(403, { ok: false, code: "FEATURE_DISABLED", error: "نظام هدايا الحظ متوقف مؤقتاً" });
    const price = Math.floor(Number(g.p != null ? g.p : g.price));
    if (!Number.isFinite(price) || price <= 0) return bail(400, { ok: false, error: "سعر الهدية غير صالح" });

    const { odds, tot, rtp } = cleanLuckOdds(g);
    const maxRtp = clamp(Number(await getSetting("luckyMaxRtp", 95)) || 95, 1, 1000);
    const tiersMode = String(await getSetting("luckyMode", "tiers")) !== "legacy";
    if (!tiersMode && (!odds.length || Math.abs(tot - 100) > 0.01)) return bail(403, { ok: false, code: "FEATURE_DISABLED", error: "جدول الحظ لازم مجموعه 100%" });
    /* 🎛️ وضع التحكم الكامل: لو luckyTargetRtp > 0 الأدمن بيحدد بنفسه العائد الفعلي للاعب % ونسبة الفوز %، والسيرفر بيظبط حجم الجوائز تلقائياً من جدول المضاعفات */
    const tgtRaw = Number(await getSetting("luckyTargetRtp", 95)) || 0; /* مش مكتوب = 95% (المحفظة بتاخد الجايزة كاملة). اكتب 0 صراحةً للنظام القديم */
    const ctl = tgtRaw > 0;
    const posOdds = odds.filter((o) => o.mult > 0), posTot = posOdds.reduce((a, o) => a + o.pct, 0);
    if (!tiersMode && ctl && !posOdds.length) return bail(403, { ok: false, code: "FEATURE_DISABLED", error: "جدول الحظ ليس فيه أي جائزة" });
    if (!tiersMode && !ctl && rtp > maxRtp + 1e-9) return bail(403, { ok: false, code: "FEATURE_DISABLED", error: "عائد هذه الهدية أعلى من الحد الآمن (" + maxRtp + "%)" });

    const toExists = (await toP).some((x) => x.exists());
    if (!toExists) return bail(404, { ok: false, error: "المستلم غير موجود" });

    const total = price * qty;
    spent = await spend(from, total);
    if (!spent.ok) return bail(402, { ok: false, code: "INSUFFICIENT", error: "رصيدك غير كافٍ لإرسال هذه الهدية" });

    const poolCap = clamp(Number(await getSetting("luckyPoolCapPct", 100)), 0, 1000);
    const reserve = Math.max(0, Number(await getSetting("luckyReserve", 2000)) || 0);
    const dailyCap = Math.max(0, Number(await getSetting("luckyDailyNetCap", 500000)) || 0);
    const dv = ((await dayP) || { val: () => null }).val() || {};
    const dayNet0 = (Number(dv.out) || 0) - (Number(dv.in) || 0);
    /* ✅ سعر الهدية ثابت: بيتخصم كامل مع كل رمية (فاز أو خسر) ومبيترجعش أبداً. المحفظة بتاخد الجايزة بس كما هي. */
    const stakeBack = false;
    /* 🎯 زيادة بسيطة في الجوايز (luckyBoost، افتراضي 1.1 = +10%) من غير ما العائد يعدي 97% */
    let grossOf, netOf, rolls, capOdds = odds, evMult = 0;
    if (tiersMode) {
      const T = clamp(Number(await getSetting("luckyTargetRtp", 95)) || 95, 1, Math.max(1, maxRtp));
      const maxW = clamp(Number(await getSetting("luckyMaxWinChance", 0.85)) || 0.85, 0.1, 0.95);
      const ct = cleanTiers(await getSetting("luckyTiers", null));
      const st = ((await statsP) || { val: () => null }).val() || {};
      const bigFrom = Math.max(1, Number(await getSetting("luckyBannerMinMult", 5)) || 5);
      const bigShare = clamp(Number(await getSetting("luckyBigShare", 0.95)) || 0.95, 0.05, 0.95); /* 0.95: أغلب العائد من ضربات ×5 فما فوق (أكتر تكرار لـ ×5 ×10 ×20 ×30 ×50 ×100 ×1000) */
      const seats = clamp(Math.floor(Number(b.seats) || 1), 1, 20);
      const freqK = Number(await getSetting("luckyFreqByPrice", 1)) > 0 ? luckFreqK(price) : 0;
      const lr = luckRollsTiered(ct.tiers, T, st, price, qty, bigFrom, maxW, bigShare, seats, freqK);
      capOdds = ct.odds;
      grossOf = (m) => Math.floor(price * m);
      netOf = grossOf;
      rolls = lr.rolls; evMult = lr.ev;
    } else if (ctl) {
      /* العائد الفعلي = luckyTargetRtp % من إجمالي المدفوع على المدى الطويل، واحتمال الفوز = luckyWinChance % لكل رمية.
         حجم الجايزة = السعر × المضاعف × k  حيث k = (العائد ÷ 100) ÷ (احتمال الفوز × متوسط المضاعف عند الفوز). المحفظة بتاخد الجايزة كاملة. */
      const eff = clamp(tgtRaw, 1, Math.max(1, maxRtp));
      const w = clamp((Number(await getSetting("luckyWinChance", 40)) || 40) / 100, 0.01, 1);
      const em = posOdds.reduce((a, o) => a + o.mult * o.pct, 0) / posTot;
      const k = (eff / 100) / (w * em);
      grossOf = (m) => Math.floor(price * m * k);
      netOf = grossOf;
      rolls = Array.from({ length: qty }, () => (secureRand() < w ? rollLuckMult(posOdds, posTot) : 0));
    } else {
      const wantBoost = clamp(Number(await getSetting("luckyBoost", 1.1)) || 1.1, 1, 1.5);
      const boost = rtp > 0 ? Math.max(1, Math.min(wantBoost, 97 / rtp)) : 1;
      /* 🎲 مش كل ضربة بتكسب (luckyHitChance) — والمحفظة بتاخد نسبة من الجايزة (luckyWalletShare) */
      const hit = clamp(Number(await getSetting("luckyHitChance", 0.6)) || 0.6, 0.05, 1);
      const share = clamp(Number(await getSetting("luckyWalletShare", 0.5)) || 0.5, 0.01, 1);
      grossOf = (m) => Math.floor(price * m * boost / hit);
      netOf = (m) => Math.floor(grossOf(m) * share);
      rolls = Array.from({ length: qty }, () => (secureRand() < hit ? rollLuckMult(odds, tot) : 0)); /* كل رمية لها سحبتها (قبل كانت سحبة واحدة للكمية كلها) */
    }

    let outcome = null;
    const noCap = tiersMode && !(Number(await getSetting("luckyTiersCap", 0)) > 0); /* الشرائح: بدون سقف صندوق/يومي إلا لو luckyTiersCap > 0 */
    const tr = await db.ref("luckyStats/" + giftId).transaction((cur) => {
      const s = Object.assign({ in: 0, out: 0, plays: 0, wins: 0, maxWin: 0 }, cur || {});
      let net = dayNet0, payout = 0, back = 0, wins = 0, capped = false, wanted = 0, best = 0, gross = 0;
      const sb = stakeBack ? price : 0; /* سعر الهدية بيرجع مع كل فوز — وبيتحسب من سقف الصندوق عشان المنصة ما تفلّسش */
      for (const m of rolls) {
        s.in += price; s.plays += 1; net -= price;
        let prize = netOf(m); wanted += prize; let full = grossOf(m);
        const room = noCap ? Infinity : Math.min(Math.floor(s.in * poolCap / 100 + reserve - s.out), dailyCap > 0 ? Math.floor(dailyCap - net) : Infinity);
        if (prize > 0 && prize + sb > room) {
          capped = true;
          const alt = capOdds.map((o) => ({ n: netOf(o.mult), g: grossOf(o.mult) })).filter((x) => x.n > 0 && x.n + sb <= room && x.n <= prize).sort((a, z) => z.n - a.n)[0];
          prize = alt ? alt.n : 0; full = alt ? alt.g : 0;
        }
        if (prize > 0) gross += full;
        const bk = prize > 0 ? sb : 0;
        s.out += prize + bk; net += prize + bk; payout += prize; back += bk;
        if (prize > 0) { wins += 1; s.wins += 1; if (prize > s.maxWin) s.maxWin = prize; if (prize > best) best = prize; }
      }
      outcome = { payout, back, wins, capped, wanted, best, gross };
      return s;
    });
    if (!tr.committed || !outcome) { await refund(from, spent); return bail(500, { ok: false, error: "تعذر حساب النتيجة — تم رد الرصيد" }); }
    statsApplied = { total, payout: outcome.payout, qty };

    let wallet = spent.wallet;
    const credit = outcome.payout + outcome.back; /* الجايزة + سعر الهدية المردود عند الفوز */
    if (credit > 0) {
      try {
        const r = await db.ref("economy/wallets/" + from).transaction((w) => patchWallet(w, { balance: readWallet(w).balance + credit }));
        wallet = readWallet(r.snapshot.val());
      } catch (e) {
        await refund(from, spent);
        await db.ref("luckyStats/" + giftId).transaction((s) => { if (!s) return s; s.in -= total; s.out -= credit; s.plays -= qty; return s; }).catch(() => {});
        return bail(500, { ok: false, error: "تعذر إضافة الجائزة — تم رد الرصيد" });
      }
    }
    credited = true; /* من هنا الفلوس اتحركت — مفيش رد */
    /* الرصيد الحقيقي الحالي + ماس المستلم + اسم المرسل: بالتوازي بدل واحد ورا التاني (أسرع) */
    const [wSnap, hc, fromNameV] = await Promise.all([
      db.ref("economy/wallets/" + from).once("value").catch(() => null),
      /* هدايا الحظ: المستلم ياخد ماس = 10% من قيمة الهدية (تتغير من app_settings/luckyDiamondPct) */
      haCredit(to, total, "lucky", from).catch(() => ({ d: 0, pct: 0 })),
      db.ref("publicProfiles/" + from + "/name").once("value").then((x) => x.val() || "").catch(() => ""),
    ]);
    try { if (wSnap) wallet = readWallet(wSnap.val()); } catch (_) {}
    const wt = Date.now(); /* ترتيب زمني للرصيد: الكلاينت يتجاهل أي رد أقدم */
    const diamonds = hc.d, pct = hc.pct;
    const fromName = fromNameV;
    const mult = tiersMode ? evMult : (price > 0 ? Math.round(outcome.best / price * 100) / 100 : 0);
    /* ⚡ الإحصائيات (XP/جاذبية/يومي/الترتيب) في كتابة واحدة بـ increment بدل ~16 كتابة منفصلة */
    const SVinc = (n) => admin.database.ServerValue.increment(n);
    const upd = {};
    upd["luckyDaily/" + from + "/" + day + "/in"] = SVinc(total);
    upd["luckyDaily/" + from + "/" + day + "/out"] = SVinc(credit);
    upd["users/" + to + "/charm"] = SVinc(total);
    upd["publicProfiles/" + to + "/charm"] = SVinc(total);
    upd["users/" + from + "/xp"] = SVinc(Math.floor(total / 10));
    upd["publicProfiles/" + from + "/xp"] = SVinc(Math.floor(total / 10));
    { const rk = rankKeys(), add = (kind, id, amt, base) => { amt = Math.floor(Number(amt) || 0); if (!id || !(amt > 0)) return; for (const per of ["d", "w", "m"]) upd[(base || "rankings/" + kind) + "/" + rk[per] + "/" + id] = SVinc(amt); };
      const okRoom = /^[^.#$\[\]\/]+$/.test(roomId);
      if (okRoom) { add("room", roomId, total); add("rc", from, total, "rankings/rc/" + roomId); } add("wealth", from, Math.floor(total / 10)); add("charm", to, total); }
    const bookkeeping = Promise.allSettled([
      db.ref().update(upd),
      db.ref("users/" + to + "/receivedGifts/" + giftId).transaction((x) => ((x && typeof x === "object") ? Number(x.count || 0) : Number(x || 0)) + qty),
      db.ref("publicProfiles/" + to + "/receivedGifts/" + giftId).transaction((x) => ((x && typeof x === "object") ? Number(x.count || 0) : Number(x || 0)) + qty),
      db.ref("users/" + to + "/receivedGiftLog").push({ from, fromName: String(fromName), giftId, giftName: String(g.n || g.name || "هدية"), e: String(g.e || g.emoji || "🍀"), count: qty, price, t: admin.database.ServerValue.TIMESTAMP }),
      db.ref("economy/transactions").push({ type: "luckyGift", from, to, roomId, giftId, price, qty, payout: outcome.payout, best: outcome.best, tier: luckTierLabel(mult), stakeBack: outcome.back, wins: outcome.wins, capped: outcome.capped, diamonds, rtp, t: admin.database.ServerValue.TIMESTAMP }),
    ]);

    const bannerTask = (async () => { try {
      const minP = Math.max(0, Number(await getSetting("giftBannerMin", 0)) || 0);
      const bannerMinMult = Math.max(0, Number(await getSetting("luckyBannerMinMult", 5)) || 5);
      const showBanner = tiersMode ? (evMult >= bannerMinMult && outcome.best > 0) : (outcome.payout > total && price >= minP);
      if (showBanner) {
        const [fp, tp] = await Promise.all([db.ref("publicProfiles/" + from).once("value"), db.ref("publicProfiles/" + to).once("value"), cleanOldGiftBanners()]);
        const F = fp.val() || {}, T = tp.val() || {};
        const bref = db.ref("giftBanners").push();
        await bref.set({
          from, to, roomId, fromName: String(F.name || fromName || ""), fromSid: String(F.specialId || ""), fromPhoto: String(F.photo || ""),
          toName: String(T.name || ""), toSid: String(T.specialId || ""), giftId, n: String(g.n || g.name || "هدية"), e: String(g.e || g.emoji || "🍀"),
          img: String(g.gifUrl || g.image || ""), p: price, win: outcome.payout, best: outcome.best, tier: luckTierLabel(mult), mult, wins: outcome.wins, qty, uq: clamp(Math.floor(Number(b.uq)) || qty, 1, qty), t: admin.database.ServerValue.TIMESTAMP,
        });
        setTimeout(() => { bref.remove().catch(() => {}); }, 60000);
      }
    } catch (be) { console.error("[luckySend] banner", be); } })();
    const result = { ok: true, wt, balance: wallet.balance, senderBonusBalance: wallet.senderBonusBalance, payout: outcome.payout, best: outcome.best, tier: luckTierLabel(mult), gross: outcome.gross, stakeBack: outcome.back, mult, wins: outcome.wins, plays: qty, refunded: 0, capped: outcome.capped, wanted: outcome.wanted, diamonds, giftId, price };
    /* الرد بيستنى الكتابات كلها لكن بالتوازي (Vercel بيوقف أي شغل بعد الرد) */
    await Promise.all([bookkeeping, bannerTask, txRef.set({ status: "done", result, t: Date.now() }).catch(() => {})]);
    return res.json(result);
  } catch (e) {
    console.error("[luckySend]", e);
    if (spent && spent.ok && !credited) { try { await refund(from, spent); } catch (r) { console.error("[luckySend] فشل الرد!", from, spent, r); } }
    if (claimed && !credited) await txRef.remove().catch(() => {});
    return res.status(500).json({ ok: false, error: "تعذر إرسال هدية الحظ" });
  }
});

/* ---------- تحويل الماسات إلى عملات ---------- */
app.post("/convertDiamonds", auth, async (req, res) => {
  try {
    const amount = Math.floor(Number(req.body && req.body.amount));
    if (!(amount > 0)) return res.status(400).json({ ok: false, error: "اكتب عدد الماسات" });
    const rate = Number(await getSetting("diamondToCoin", 0.5));
    if (!(rate > 0)) return res.status(400).json({ ok: false, error: "التحويل متوقف حالياً" });
    const gained = Math.floor(amount * rate);
    let enough = true;
    const r = await db.ref("economy/wallets/" + req.uid).transaction((w) => {
      enough = true;
      if (w === null) return null;
      const cur = readWallet(w);
      if (cur.diamonds < amount) { enough = false; return; }
      return patchWallet(w, { diamonds: cur.diamonds - amount, balance: cur.balance + gained });
    });
    if (!r.committed || !enough || !r.snapshot.exists()) return res.status(402).json({ ok: false, code: "INSUFFICIENT", error: "رصيد الماسات غير كافٍ" });
    const w = readWallet(r.snapshot.val());
    db.ref("economy/transactions").push({ type: "convert", uid: req.uid, diamonds: amount, coins: gained, t: admin.database.ServerValue.TIMESTAMP }).catch(() => {});
    res.json({ ok: true, balance: w.balance, diamonds: w.diamonds, gained });
  } catch (e) { console.error("[convertDiamonds]", e); res.status(500).json({ ok: false, error: "تعذر التحويل" }); }
});


/* ---------- تحويل العملات إلى ماسات ---------- */
app.post("/exchangeCoinsToDiamonds", auth, async (req, res) => {
  try {
    const amount = Math.floor(Number(req.body && req.body.amount));
    if (!(amount > 0)) return res.status(400).json({ ok: false, error: "حدد عدد العملات" });
    const pctRaw = Number(await getSetting("diamondPct", 10));
    const pct = Math.max(0, Math.min(100, Number.isFinite(pctRaw) ? pctRaw : 50));
    if (!(pct > 0)) return res.status(400).json({ ok: false, error: "استبدال العملات متوقف حالياً" });
    const gained = Math.floor(amount * pct / 100);
    if (!(gained > 0)) return res.status(400).json({ ok: false, error: "المبلغ صغير جداً للاستبدال" });
    let enough = true;
    const r = await db.ref("economy/wallets/" + req.uid).transaction((w) => {
      enough = true;
      if (w === null) return null;
      const cur = readWallet(w);
      if (cur.balance + cur.senderBonusBalance < amount) { enough = false; return; }
      const usedMain = Math.min(cur.balance, amount);
      const usedBonus = amount - usedMain;
      return patchWallet(w, { balance: cur.balance - usedMain, senderBonusBalance: cur.senderBonusBalance - usedBonus, diamonds: cur.diamonds + gained });
    });
    if (!r.committed || !enough || !r.snapshot.exists())
      return res.status(402).json({ ok: false, code: "INSUFFICIENT", error: "رصيد العملات غير كافٍ" });
    const w = readWallet(r.snapshot.val());
    db.ref("economy/transactions").push({ type: "coin_to_diamond", uid: req.uid, coins: amount, diamonds: gained, t: admin.database.ServerValue.TIMESTAMP }).catch(() => {});
    res.json({ ok: true, balance: w.balance, diamonds: w.diamonds, gained });
  } catch (e) { console.error("[exchangeCoinsToDiamonds]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ الاستبدال" }); }
});

/* ---------- شراء إطار من المتجر ---------- */
app.post("/buyFrame", auth, async (req, res) => {
  let spent = null, done = false; const uid = req.uid;
  try {
    const frameId = String((req.body && req.body.frameId) || "");
    if (!frameId) return res.status(400).json({ ok: false, error: "الإطار غير محدد" });
    const f = (await db.ref("profileFrames/catalog/" + frameId).once("value")).val();
    if (!f || f.forSale !== true || f.active === false || !f.imageUrl) return res.status(404).json({ ok: false, error: "الإطار غير متاح للشراء" });
    const price = Math.floor(Number(f.price));
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ ok: false, error: "سعر الإطار غير صالح" });
    const owned = (await db.ref("users/" + uid + "/profileFrames/" + frameId).once("value")).val();
    if (owned && (!Number(owned.expiresAt) || Number(owned.expiresAt) > Date.now())) return res.status(409).json({ ok: false, error: "أنت تملك هذا الإطار بالفعل" });

    let wallet = null;
    if (price > 0) {
      spent = await spend(uid, price);
      if (!spent.ok) return res.status(402).json({ ok: false, code: "INSUFFICIENT", error: "رصيدك غير كافٍ لشراء هذا الإطار" });
      wallet = spent.wallet;
    }
    const days = Math.max(0, Number(f.days || 0));
    const grant = { id: frameId, name: String(f.name || "إطار"), imageUrl: String(f.imageUrl), expiresAt: days ? Date.now() + days * 86400000 : 0, grantedAt: Date.now(), source: "store", price };
    await db.ref("users/" + uid + "/profileFrames/" + frameId).set(grant);
    done = true;
    if (price > 0) { db.ref("users/" + uid + "/xp").transaction((c) => (Number(c) || 0) + price).catch(() => {}); db.ref("publicProfiles/" + uid + "/xp").transaction((c) => (Number(c) || 0) + price).catch(() => {}); }
    db.ref("economy/transactions").push({ type: "frame", uid, frameId, price, t: admin.database.ServerValue.TIMESTAMP }).catch(() => {});
    res.json({ ok: true, balance: wallet ? wallet.balance : undefined, frame: grant });
  } catch (e) {
    console.error("[buyFrame]", e);
    if (spent && spent.ok && !done) { try { await refund(uid, spent); } catch (r) { console.error("[buyFrame] فشل الرد!", uid, spent, r); } }
    res.status(500).json({ ok: false, error: "تعذر شراء الإطار" });
  }
});

/* ---------- شراء دخولية من المتجر ---------- */
app.post("/buyEntrance", auth, async (req, res) => {
  let spent = null, done = false; const uid = req.uid;
  try {
    const entranceId = String((req.body && req.body.entranceId) || "");
    if (!entranceId) return res.status(400).json({ ok: false, error: "الدخولية غير محددة" });
    const e = (await db.ref("app_settings/entrances/" + entranceId).once("value")).val();
    if (!e || e.forSale !== true || e.active === false || !e.imageUrl) return res.status(404).json({ ok: false, error: "الدخولية غير متاحة للشراء" });
    const price = Math.floor(Number(e.price));
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ ok: false, error: "سعر الدخولية غير صالح" });
    const owned = (await db.ref("users/" + uid + "/entrances/" + entranceId).once("value")).val();
    if (owned && (!Number(owned.expiresAt) || Number(owned.expiresAt) > Date.now())) return res.status(409).json({ ok: false, error: "أنت تملك هذه الدخولية بالفعل" });

    let wallet = null;
    if (price > 0) {
      spent = await spend(uid, price);
      if (!spent.ok) return res.status(402).json({ ok: false, code: "INSUFFICIENT", error: "رصيدك غير كافٍ لشراء هذه الدخولية" });
      wallet = spent.wallet;
    }
    const days = Math.max(0, Number(e.days || 0));
    const sec = Math.min(10, Math.max(3, Math.round(Number(e.durationSec) || 5)));
    const grant = { id: entranceId, name: String(e.name || "دخولية"), imageUrl: String(e.imageUrl), soundUrl: String(e.soundUrl || ""), durationSec: sec, expiresAt: days ? Date.now() + days * 86400000 : 0, grantedAt: Date.now(), source: "store", price };
    await db.ref("users/" + uid + "/entrances/" + entranceId).set(grant);
    done = true;
    if (price > 0) { db.ref("users/" + uid + "/xp").transaction((c) => (Number(c) || 0) + price).catch(() => {}); db.ref("publicProfiles/" + uid + "/xp").transaction((c) => (Number(c) || 0) + price).catch(() => {}); }
    db.ref("economy/transactions").push({ type: "entrance", uid, entranceId, price, t: admin.database.ServerValue.TIMESTAMP }).catch(() => {});
    res.json({ ok: true, balance: wallet ? wallet.balance : undefined, entrance: grant });
  } catch (err) {
    console.error("[buyEntrance]", err);
    if (spent && spent.ok && !done) { try { await refund(uid, spent); } catch (r) { console.error("[buyEntrance] فشل الرد!", uid, spent, r); } }
    res.status(500).json({ ok: false, error: "تعذر شراء الدخولية" });
  }
});

/* ---------- 📅 تسجيل الحضور اليومي (7 أيام) ----------
   - اليوم بيتحسب بتوقيت CHECKIN_TZ (الافتراضي Africa/Cairo) عشان الكل يبدأ يومه في نفس الوقت.
   - لو المستخدم فوّت يوم، السلسلة بترجع من اليوم الأول. بعد اليوم السابع الدورة بتبدأ من جديد.
   - المكافآت الافتراضية تحت، وتتعدل من app_settings/dailyCheckin/rewards (مصفوفة 7 عناصر) من غير تعديل كود.
   - الاستلام بيتم داخل transaction فمفيش طريقة يستلم نفس اليوم مرتين (حتى لو ضغط بسرعة/من جهازين). */
const CHECKIN_TZ = process.env.CHECKIN_TZ || "Africa/Cairo";
const DEFAULT_CHECKIN_REWARDS = [
  { day: 1, type: "frame",    id: "daily_frame_d1",    name: "إطار الحضور",        days: 5, imageUrl: "https://cdn.imagetourls.com/image/vF6LeFyw.png" },
  { day: 2, type: "entrance", id: "daily_entrance_d2", name: "دخولية عربية",       days: 4, imageUrl: "https://cdn.imagetourls.com/image/6M4KO1UL.gif" },
  { day: 3, type: "coins",    amount: 1000 },
  { day: 4, type: "entrance", id: "daily_entrance_d4", name: "دخولية عربية بنفسجي", days: 3, imageUrl: "https://cdn.imagetourls.com/image/nvrYcg6E.gif" },
  { day: 5, type: "coins",    amount: 2000 },
  { day: 6, type: "coins",    amount: 5000 },
  { day: 7, type: "entrance", id: "daily_entrance_d7", name: "دخولية عربية بنفسجي أحمر", days: 2, imageUrl: "https://cdn.imagetourls.com/image/dhDSReyk.gif" },
];
function dayKey(ms) { return new Date(ms).toLocaleDateString("en-CA", { timeZone: CHECKIN_TZ }); } /* YYYY-MM-DD */
function prevDayKey(todayKey) { const d = new Date(todayKey + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
function normReward(r, i) {
  const day = i + 1, type = String(r && r.type || "");
  if (type === "coins") return { day, type, amount: Math.max(1, Math.floor(Number(r.amount) || 0)) };
  if (type === "frame" || type === "entrance") {
    if (!r.imageUrl) return null;
    return { day, type, id: String(r.id || ("daily_" + type + "_d" + day)).replace(/[.#$\[\]\/]/g, "_"), name: String(r.name || (type === "frame" ? "إطار" : "دخولية")),
      days: Math.max(0, Math.floor(Number(r.days) || 0)), imageUrl: String(r.imageUrl), soundUrl: String(r.soundUrl || ""), durationSec: Number(r.durationSec) || 5 };
  }
  return null;
}
/* الأدمن يقدر يقفل تسجيل الحضور كله من لوحة التحكم: app_settings/dailyCheckin/enabled = false */
async function checkinEnabled() { return (await getSetting("dailyCheckin/enabled", true)) !== false; }
async function getCheckinRewards() {
  const v = await getSetting("dailyCheckin/rewards", null);
  const arr = Array.isArray(v) ? v : (v && typeof v === "object" ? Object.values(v) : []);
  if (arr.length === 7) { const list = arr.map(normReward); if (list.every(Boolean)) return list; }
  return DEFAULT_CHECKIN_REWARDS.map(normReward);
}
/* يحسب الحالة الفعلية اليوم من آخر سجل محفوظ */
function checkinState(st, today) {
  st = (st && typeof st === "object") ? st : {};
  const last = String(st.lastDay || ""), streak = clamp(Math.floor(Number(st.streak) || 0), 0, 7);
  if (last === today) return { claimedToday: true, streak };
  if (last === prevDayKey(today) && streak < 7) return { claimedToday: false, streak };
  return { claimedToday: false, streak: 0 };
}
/* Firebase بيرمي خطأ لو فيه حقل قيمته undefined — فنشيل الحقول الفاضية */
const publicReward = (r) => {
  const o = { day: r.day, type: r.type, amount: r.amount, name: r.name, days: r.days, imageUrl: r.imageUrl };
  Object.keys(o).forEach((k) => { if (o[k] === undefined) delete o[k]; });
  return o;
};

app.post("/dailyCheckinStatus", auth, async (req, res) => {
  try {
    const today = dayKey(Date.now());
    const enabled = await checkinEnabled();
    const [st, rewards, logSnap] = await Promise.all([
      db.ref("users/" + req.uid + "/dailyCheckin").once("value").then((s) => s.val()),
      getCheckinRewards(),
      db.ref("checkinLogs/" + req.uid).orderByKey().limitToLast(30).once("value").catch(() => null),
    ]);
    const c = checkinState(st, today);
    const history = [];
    if (logSnap) logSnap.forEach((ch) => { const v = ch.val(); if (v && typeof v === "object") history.push(v); });
    history.reverse(); /* الأحدث أولاً */
    res.json({ ok: true, enabled, today, streak: c.streak, claimedToday: c.claimedToday, nextDay: c.claimedToday ? null : c.streak + 1, total: Number(st && st.total) || 0, rewards: rewards.map(publicReward), history });
  } catch (e) { console.error("[dailyCheckinStatus]", e); res.status(500).json({ ok: false, error: "تعذر تحميل التسجيل اليومي" }); }
});

app.post("/dailyCheckin", auth, async (req, res) => {
  const uid = req.uid; let claimed = false, prev = null, day = 0, today = "";
  try {
    if (!(await checkinEnabled())) return res.status(403).json({ ok: false, code: "DISABLED", error: "تسجيل الحضور متوقف حالياً" });
    today = dayKey(Date.now());
    const rewards = await getCheckinRewards();
    const ref = db.ref("users/" + uid + "/dailyCheckin");
    const tx = await ref.transaction((cur) => {
      claimed = false; prev = cur; day = 0;
      const c = checkinState(cur, today);
      if (c.claimedToday) return; /* استلم النهارده — إلغاء */
      day = c.streak + 1; claimed = true;
      return { streak: day, lastDay: today, lastAt: Date.now(), total: (Number(cur && cur.total) || 0) + 1 };
    });
    if (!tx.committed || !claimed) return res.status(409).json({ ok: false, code: "ALREADY", error: "استلمت مكافأة النهارده بالفعل — ارجع بكرة 🌙" });

    const reward = rewards[day - 1] || DEFAULT_CHECKIN_REWARDS.map(normReward)[day - 1];
    try {
      if (!reward) throw new Error("لا توجد مكافأة لليوم " + day);
      let balance;
      if (reward.type === "coins") {
        const r = await db.ref("economy/wallets/" + uid).transaction((w) => {
          const cur = readWallet(w);
          return patchWallet(w, { balance: cur.balance + reward.amount });
        });
        if (!r.committed) throw new Error("تعذر تحديث المحفظة");
        balance = readWallet(r.snapshot.val()).balance;
      } else {
        const col = reward.type === "frame" ? "profileFrames" : "entrances";
        const gref = db.ref("users/" + uid + "/" + col + "/" + reward.id);
        const old = (await gref.once("value")).val();
        const now = Date.now(), add = reward.days * 86400000;
        let exp = 0; /* 0 = دائم */
        if (add) {
          const oldExp = old && Number(old.expiresAt) > now ? Number(old.expiresAt) : now;
          exp = oldExp + add; /* لو لسه عنده نفس العنصر، المدة بتتضاف عليه */
        }
        if (!Number.isFinite(exp)) exp = 0;
        const grant = { id: String(reward.id), name: String(reward.name || ""), imageUrl: String(reward.imageUrl || ""), expiresAt: exp, grantedAt: now, source: "daily_checkin", price: 0 };
        if (reward.type === "entrance") { grant.soundUrl = reward.soundUrl || ""; grant.durationSec = clamp(Math.round(reward.durationSec || 5), 3, 10); }
        await gref.set(grant);
      }
      try { db.ref("checkinLogs/" + uid).push(Object.assign({}, publicReward(reward), { day, t: Date.now() })).catch((le) => console.error("[dailyCheckin] checkinLog", le.message)); } catch (le) { console.error("[dailyCheckin] checkinLog", le.message); }
      try { db.ref("economy/transactions").push({ type: "daily_checkin", uid, day, reward: publicReward(reward), t: admin.database.ServerValue.TIMESTAMP }).catch(() => {}); } catch (le) { console.error("[dailyCheckin] log", le.message); }
      res.json({ ok: true, day, reward: publicReward(reward), balance, streak: day, claimedToday: true, nextDay: null });
    } catch (grantErr) {
      console.error("[dailyCheckin] فشل منح المكافأة — رجوع الحالة", uid, grantErr);
      try { await ref.set(prev == null ? null : prev); } catch (r) { console.error("[dailyCheckin] فشل الرجوع!", uid, prev, r); }
      res.status(500).json({ ok: false, error: "تعذر منح المكافأة، حاول مرة أخرى", detail: String((grantErr && (grantErr.code || grantErr.message)) || grantErr).slice(0, 200) });
    }
  } catch (e) { console.error("[dailyCheckin]", e); res.status(500).json({ ok: false, error: "تعذر تسجيل الحضور", detail: String((e && (e.code || e.message)) || e).slice(0, 200) }); }
});

/* ---------- 🖼️ خلفية الغرفة ----------
   - مالك الغرفة يرفع صورته (7000 عملة / 15 يوم) → بتروح «طلب مراجعة» والعملات بتتحجز.
     الأدمن يوافق → بتظهر لكل اللي في الغرفة 15 يوم من وقت الموافقة. لو رفض → العملات بترجع.
   - معرض الخلفيات (roomBackgroundCatalog) خلفيات جاهزة من الأدمن: الشراء منها فوري من غير مراجعة.
   - الأدمن يقدر يحط/يغيّر/يمسح خلفية أي غرفة بالـ ID مجاناً.
   - السعر والمدة: app_settings/roomBackground/price و/days. الصورة الفعلية في roomBackgrounds/{roomId}. */
const BG_DEFAULT_PRICE = 7000, BG_DEFAULT_DAYS = 15, BG_MAX_BYTES = 650 * 1024;
const cleanKey = (v) => String(v || "").replace(/[.#$\[\]\/]/g, "").slice(0, 120);
const IMG_DATA_RE = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+\/=]+)$/;
function validBgImage(img) {
  img = String(img || "");
  const m = IMG_DATA_RE.exec(img);
  if (m) return Buffer.byteLength(m[2], "base64") <= BG_MAX_BYTES ? img : null;
  return /^https:\/\/[^\s"'<>]{4,900}$/.test(img) ? img : null; /* رابط https مباشر */
}
async function bgSettings() {
  return {
    price: Math.max(0, Math.floor(Number(await getSetting("roomBackground/price", BG_DEFAULT_PRICE)) || 0)),
    days: Math.max(1, Math.floor(Number(await getSetting("roomBackground/days", BG_DEFAULT_DAYS)) || BG_DEFAULT_DAYS)),
  };
}
async function roomOwnedBy(roomId, uid) {
  const r = (await db.ref("rooms/" + roomId).once("value")).val();
  if (!r) return { err: [404, "الغرفة غير موجودة"] };
  if (r.owner !== uid) return { err: [403, "خلفية الغرفة لمالك الغرفة فقط"] };
  return { room: r };
}
const setLiveBg = (roomId, image, days, by, extra) => {
  const now = Date.now();
  return db.ref("roomBackgrounds/" + roomId).set(Object.assign({ image, by, boughtAt: now, expiresAt: now + days * 86400000 }, extra || {}));
};

/* (1) المالك يرفع صورة → طلب مراجعة */
app.post("/buyRoomBackground", auth, async (req, res) => {
  let spent = null, done = false; const uid = req.uid;
  try {
    const roomId = cleanKey(req.body && req.body.roomId);
    const image = String((req.body && req.body.image) || "");
    if (!roomId) return res.status(400).json({ ok: false, error: "الغرفة غير محددة" });
    if (!IMG_DATA_RE.test(image)) return res.status(400).json({ ok: false, error: "صيغة الصورة غير مدعومة" });
    if (!validBgImage(image)) return res.status(413).json({ ok: false, error: "حجم الصورة كبير — اختار صورة أصغر" });
    const o = await roomOwnedBy(roomId, uid); if (o.err) return res.status(o.err[0]).json({ ok: false, error: o.err[1] });
    const pend = (await db.ref("roomBgRequests").orderByChild("roomId").equalTo(roomId).once("value")).val() || {};
    if (Object.values(pend).some((x) => x && x.status === "pending")) return res.status(409).json({ ok: false, error: "عندك طلب خلفية قيد المراجعة بالفعل — استنى رد الإدارة" });
    const { price, days } = await bgSettings();
    let wallet = null;
    if (price > 0) {
      spent = await spend(uid, price);
      if (!spent.ok) return res.status(402).json({ ok: false, code: "INSUFFICIENT", error: "رصيدك غير كافٍ — خلفية الغرفة بـ " + price + " عملة" });
      wallet = spent.wallet;
    }
    const prof = (await db.ref("users/" + uid).once("value")).val() || {};
    const ref = db.ref("roomBgRequests").push();
    await db.ref("roomBgShots/" + ref.key).set(image);
    await ref.set({ roomId, roomName: String(o.room.name || ""), uid, name: String(prof.name || ""), specialId: String(prof.specialId || ""), price, days,
      heldMain: spent ? spent.main : 0, heldBonus: spent ? spent.bonus : 0, status: "pending", createdAt: Date.now() });
    done = true;
    res.json({ ok: true, pending: true, balance: wallet ? wallet.balance : undefined, price, days });
  } catch (e) {
    console.error("[buyRoomBackground]", e);
    if (spent && spent.ok && !done) { try { await refund(uid, spent); } catch (r) { console.error("[buyRoomBackground] فشل الرد!", uid, spent, r); } }
    res.status(500).json({ ok: false, error: "تعذر إرسال طلب الخلفية" });
  }
});

/* (2) معرض الخلفيات للمستخدمين + حالة طلبي */
app.post("/roomBackgroundGallery", auth, async (req, res) => {
  try {
    const roomId = cleanKey(req.body && req.body.roomId);
    const cat = (await db.ref("roomBackgroundCatalog").once("value")).val() || {};
    const items = Object.keys(cat).map((id) => Object.assign({ id }, cat[id])).filter((x) => x && x.active !== false && x.image)
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0) || (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0))
      .map((x) => ({ id: x.id, name: String(x.name || "خلفية"), image: x.image, price: Math.max(0, Number(x.price) || 0), days: Math.max(1, Number(x.days) || BG_DEFAULT_DAYS) }));
    let pending = null;
    if (roomId) {
      const reqs = (await db.ref("roomBgRequests").orderByChild("roomId").equalTo(roomId).once("value")).val() || {};
      const list = Object.keys(reqs).map((id) => Object.assign({ id }, reqs[id])).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      if (list[0]) pending = { status: list[0].status, reason: list[0].reason || "" };
    }
    const st = await bgSettings();
    res.json({ ok: true, items, pending, uploadPrice: st.price, uploadDays: st.days });
  } catch (e) { console.error("[roomBackgroundGallery]", e); res.status(500).json({ ok: false, error: "تعذر تحميل معرض الخلفيات" }); }
});

/* (3) شراء خلفية جاهزة من المعرض (فوري — الأدمن راجعها قبل كده) */
app.post("/buyRoomBackgroundCatalog", auth, async (req, res) => {
  let spent = null, done = false; const uid = req.uid;
  try {
    const roomId = cleanKey(req.body && req.body.roomId), bgId = cleanKey(req.body && req.body.bgId);
    const o = await roomOwnedBy(roomId, uid); if (o.err) return res.status(o.err[0]).json({ ok: false, error: o.err[1] });
    const it = (await db.ref("roomBackgroundCatalog/" + bgId).once("value")).val();
    if (!it || it.active === false || !it.image) return res.status(404).json({ ok: false, error: "الخلفية غير متاحة" });
    const price = Math.max(0, Math.floor(Number(it.price) || 0)), days = Math.max(1, Math.floor(Number(it.days) || BG_DEFAULT_DAYS));
    let wallet = null;
    if (price > 0) {
      spent = await spend(uid, price);
      if (!spent.ok) return res.status(402).json({ ok: false, code: "INSUFFICIENT", error: "رصيدك غير كافٍ — الخلفية بـ " + price + " عملة" });
      wallet = spent.wallet;
    }
    await setLiveBg(roomId, it.image, days, uid, { price, source: "catalog", bgId });
    done = true;
    db.ref("economy/transactions").push({ type: "room_background", uid, roomId, bgId, price, t: admin.database.ServerValue.TIMESTAMP }).catch(() => {});
    res.json({ ok: true, balance: wallet ? wallet.balance : undefined, days, price });
  } catch (e) {
    console.error("[buyRoomBackgroundCatalog]", e);
    if (spent && spent.ok && !done) { try { await refund(uid, spent); } catch (r) { console.error("[buyRoomBackgroundCatalog] فشل الرد!", uid, spent, r); } }
    res.status(500).json({ ok: false, error: "تعذر تغيير خلفية الغرفة" });
  }
});

/* (4) المالك يشيل الخلفية */
app.post("/removeRoomBackground", auth, async (req, res) => {
  try {
    const roomId = cleanKey(req.body && req.body.roomId);
    const o = await roomOwnedBy(roomId, req.uid); if (o.err) return res.status(o.err[0]).json({ ok: false, error: o.err[1] });
    await db.ref("roomBackgrounds/" + roomId).remove();
    res.json({ ok: true });
  } catch (e) { console.error("[removeRoomBackground]", e); res.status(500).json({ ok: false, error: "تعذر حذف الخلفية" }); }
});

/* ===== الأدمن ===== */
/* لوحة الأدمن: الطلبات (بدون الصور) + المعرض الكامل */
app.post("/admin/roomBgList", auth, adminOnly, async (_req, res) => {
  try {
    const [rq, cat] = await Promise.all([
      db.ref("roomBgRequests").orderByChild("createdAt").limitToLast(100).once("value").then((x) => x.val() || {}),
      db.ref("roomBackgroundCatalog").once("value").then((x) => x.val() || {}),
    ]);
    const requests = Object.keys(rq).map((id) => Object.assign({ id }, rq[id]))
      .sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1) || (b.createdAt || 0) - (a.createdAt || 0));
    const catalog = Object.keys(cat).map((id) => Object.assign({ id }, cat[id])).sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
    res.json({ ok: true, requests, catalog, settings: await bgSettings() });
  } catch (e) { console.error("[roomBgList]", e); res.status(500).json({ ok: false, error: "تعذر تحميل الطلبات" }); }
});
/* معاينة صورة طلب */
app.post("/admin/roomBgShot", auth, adminOnly, async (req, res) => {
  try { res.json({ ok: true, image: (await db.ref("roomBgShots/" + cleanKey(req.body && req.body.id)).once("value")).val() || "" }); }
  catch (e) { res.status(500).json({ ok: false, error: "تعذر تحميل الصورة" }); }
});
/* موافقة / رفض — بيتحسم مرة واحدة بس (transaction) */
async function decideRoomBg(req, res, approve) {
  const id = cleanKey(req.body && req.body.id); let rq = null;
  try {
    if (!id) return res.status(400).json({ ok: false, error: "الطلب غير محدد" });
    const reason = String((req.body && req.body.reason) || "").slice(0, 120);
    const tx = await db.ref("roomBgRequests/" + id).transaction((cur) => {
      if (cur === null) return null; /* أول استدعاء من الكاش — Firebase يعيد بالقيمة الحقيقية */
      if (cur.status !== "pending") { rq = null; return; }
      rq = cur;
      return Object.assign({}, cur, { status: approve ? "approved" : "rejected", decidedBy: req.uid, decidedAt: Date.now(), reason: approve ? "" : reason });
    });
    if (!tx.committed || !rq) return res.status(409).json({ ok: false, error: "الطلب اتحسم قبل كده أو غير موجود" });
    if (approve) {
      const image = (await db.ref("roomBgShots/" + id).once("value")).val();
      if (!validBgImage(image)) { await db.ref("roomBgRequests/" + id).update({ status: "pending", decidedBy: null, decidedAt: null }); return res.status(500).json({ ok: false, error: "صورة الطلب مفقودة" }); }
      try { await setLiveBg(rq.roomId, image, rq.days || BG_DEFAULT_DAYS, rq.uid, { price: rq.price || 0, source: "upload", approvedBy: req.uid }); }
      catch (e) { await db.ref("roomBgRequests/" + id).update({ status: "pending", decidedBy: null, decidedAt: null }); throw e; }
    } else {
      if ((rq.heldMain || 0) + (rq.heldBonus || 0) > 0) await refund(rq.uid, { main: rq.heldMain || 0, bonus: rq.heldBonus || 0 });
      db.ref("roomBgShots/" + id).remove().catch(() => {});
    }
    audit({ action: approve ? "approveRoomBg" : "rejectRoomBg", adminUid: req.uid, targetUid: rq.uid, note: rq.roomId });
    /* إشعار للمستخدم داخل التطبيق + إشعار خارجي */
    try {
      const rn = String(rq.roomName || "غرفتك"), dd = rq.days || BG_DEFAULT_DAYS;
      const title = approve ? "تمت الموافقة على خلفية غرفتك 🖼️✅" : "تم رفض خلفية غرفتك ❌";
      const body = approve
        ? "خلفية غرفة «" + rn + "» اتفعّلت وبتظهر لكل اللي في الغرفة لمدة " + dd + " يوم 🎉"
        : "تم رفض صورة خلفية غرفة «" + rn + "»" + (reason ? " — السبب: " + reason : "") + ((rq.heldMain || 0) + (rq.heldBonus || 0) > 0 ? " وتم رجوع العملات لرصيدك." : ".");
      db.ref("systemMessages/" + rq.uid).push({ type: approve ? "roomBgApproved" : "alert", title, body, roomId: rq.roomId, createdAt: Date.now() }).catch(() => {});
      pushToUser(rq.uid, title, body).catch(() => {});
    } catch (_) { /* الإشعار مش لازم يوقف الموافقة */ }
    res.json({ ok: true });
  } catch (e) { console.error("[decideRoomBg]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
}
app.post("/admin/roomBgApprove", auth, adminOnly, (req, res) => decideRoomBg(req, res, true));
app.post("/admin/roomBgReject", auth, adminOnly, (req, res) => decideRoomBg(req, res, false));

/* يلاقي الغرفة من ID الغرفة نفسه أو من ID مالكها (اللي ظاهر في الغرفة) */
async function findRoom(input) {
  input = String(input || "").trim(); if (!input) return null;
  const k = cleanKey(input);
  const direct = k ? (await db.ref("rooms/" + k).once("value")).val() : null;
  if (direct) return { id: k, name: direct.name || "" };
  for (const v of [input, Number(input)]) {
    if (v === "" || (typeof v === "number" && !Number.isFinite(v))) continue;
    const us = (await db.ref("users").orderByChild("specialId").equalTo(v).limitToFirst(1).once("value")).val();
    const uid = us && Object.keys(us)[0];
    if (uid) {
      const rs = (await db.ref("rooms").orderByChild("owner").equalTo(uid).limitToFirst(1).once("value")).val();
      const rid = rs && Object.keys(rs)[0];
      if (rid) return { id: rid, name: rs[rid].name || "" };
    }
  }
  return null;
}
/* الأدمن يحط خلفية لأي غرفة بالـ ID (مجاناً، من غير مراجعة) */
app.post("/admin/roomBgSet", auth, adminOnly, async (req, res) => {
  try {
    const room = await findRoom(req.body && req.body.room);
    if (!room) return res.status(404).json({ ok: false, error: "مفيش غرفة بالـ ID ده" });
    const image = validBgImage(req.body && req.body.image);
    if (!image) return res.status(400).json({ ok: false, error: "الصورة غير صالحة (رابط https أو صورة أقل من 650KB)" });
    const days = Math.max(0, Math.floor(Number(req.body && req.body.days) || 0)) || BG_DEFAULT_DAYS;
    await setLiveBg(room.id, image, days, req.uid, { source: "admin", price: 0 });
    audit({ action: "setRoomBg", adminUid: req.uid, note: room.id + " / " + days + "d" });
    res.json({ ok: true, roomId: room.id, roomName: room.name, days });
  } catch (e) { console.error("[roomBgSet]", e); res.status(500).json({ ok: false, error: "تعذر تغيير الخلفية" }); }
});
app.post("/admin/roomBgClear", auth, adminOnly, async (req, res) => {
  try {
    const room = await findRoom(req.body && req.body.room);
    if (!room) return res.status(404).json({ ok: false, error: "مفيش غرفة بالـ ID ده" });
    await db.ref("roomBackgrounds/" + room.id).remove();
    audit({ action: "clearRoomBg", adminUid: req.uid, note: room.id });
    res.json({ ok: true, roomName: room.name });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر المسح" }); }
});
/* معرض الخلفيات: إضافة / حذف / إيقاف */
app.post("/admin/roomBgCatalogAdd", auth, adminOnly, async (req, res) => {
  try {
    const b = req.body || {}, image = validBgImage(b.image);
    if (!image) return res.status(400).json({ ok: false, error: "الصورة غير صالحة (رابط https أو صورة أقل من 650KB)" });
    const item = { name: String(b.name || "خلفية جديدة").slice(0, 40), image, price: Math.max(0, Math.floor(Number(b.price) || 0)), days: Math.max(1, Math.floor(Number(b.days) || BG_DEFAULT_DAYS)), active: true, order: Math.floor(Number(b.order) || 0), createdAt: Date.now() };
    const ref = db.ref("roomBackgroundCatalog").push(); await ref.set(item);
    audit({ action: "addRoomBgCatalog", adminUid: req.uid, note: item.name });
    res.json({ ok: true, id: ref.key });
  } catch (e) { console.error("[roomBgCatalogAdd]", e); res.status(500).json({ ok: false, error: "تعذر الإضافة" }); }
});
app.post("/admin/roomBgCatalogUpdate", auth, adminOnly, async (req, res) => {
  try {
    const id = cleanKey(req.body && req.body.id), b = req.body || {}, patch = {};
    if (!id) return res.status(400).json({ ok: false, error: "غير محدد" });
    if (b.active != null) patch.active = !!b.active;
    if (b.price != null) patch.price = Math.max(0, Math.floor(Number(b.price) || 0));
    if (b.days != null) patch.days = Math.max(1, Math.floor(Number(b.days) || BG_DEFAULT_DAYS));
    if (b.name != null) patch.name = String(b.name).slice(0, 40);
    await db.ref("roomBackgroundCatalog/" + id).update(patch);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر التعديل" }); }
});
app.post("/admin/roomBgCatalogDelete", auth, adminOnly, async (req, res) => {
  try { await db.ref("roomBackgroundCatalog/" + cleanKey(req.body && req.body.id)).remove(); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ ok: false, error: "تعذر الحذف" }); }
});

/* ---------- شحن العملات: طلب من المستخدم ---------- */
app.post("/topupRequest", auth, async (req, res) => {
  try {
    const uid = req.uid;
    const packageId = String((req.body && req.body.packageId) || "");
    const shot = String((req.body && req.body.screenshot) || "");
    const pkg = (await getPackages()).find((p) => p.id === packageId);
    if (!pkg) return res.status(400).json({ ok: false, error: "الباقة غير موجودة" });
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(shot) || shot.length > 750000) return res.status(400).json({ ok: false, error: "ارفع صورة التحويل (واضحة وبحجم أصغر)" });
    const mine = (await db.ref("userTopups/" + uid).once("value")).val() || {};
    const pending = Object.values(mine).filter((x) => x && x.status === "pending").length;
    if (pending >= 3) return res.status(429).json({ ok: false, error: "عندك 3 طلبات قيد المراجعة — انتظر الرد عليها" });
    const name = (await db.ref("publicProfiles/" + uid + "/name").once("value")).val() || "";
    const ref = db.ref("topups").push();
    const meta = { uid, name: String(name), packageId: pkg.id, coins: pkg.coins, price: pkg.price, status: "pending", createdAt: Date.now() };
    await ref.set(meta);
    await db.ref("topupShots/" + ref.key).set(shot);
    await db.ref("userTopups/" + uid + "/" + ref.key).set({ coins: pkg.coins, price: pkg.price, status: "pending", createdAt: meta.createdAt });
    res.json({ ok: true, id: ref.key });
  } catch (e) { console.error("[topupRequest]", e); res.status(500).json({ ok: false, error: "تعذر إرسال الطلب" }); }
});

/* ---------- شحن العملات: موافقة/رفض الأدمن ---------- */
async function decideTopup(req, res, approve) {
  try {
    const id = String((req.body && req.body.id) || "");
    if (!id) return res.status(400).json({ ok: false, error: "رقم الطلب ناقص" });
    const tr = await db.ref("topups/" + id).transaction((t) => {
      if (t === null) return null;
      if (t.status !== "pending") return;
      return Object.assign({}, t, { status: approve ? "approved" : "rejected", decidedBy: req.uid, decidedAt: Date.now() });
    });
    if (!tr.committed) return res.status(409).json({ ok: false, error: "الطلب اتعالج قبل كده أو غير موجود" });
    const t = tr.snapshot.val();
    if (approve) {
      try {
        await db.ref("economy/wallets/" + t.uid).transaction((w) => patchWallet(w, { balance: readWallet(w).balance + Number(t.coins) }));
      } catch (e) {
        await db.ref("topups/" + id + "/status").set("pending").catch(() => {});
        throw e;
      }
    }
    await db.ref("userTopups/" + t.uid + "/" + id + "/status").set(approve ? "approved" : "rejected").catch(() => {});
    db.ref("systemMessages/" + t.uid).push(approve
      ? { type: "topup", title: "تم شحن رصيدك 💰", body: "تم إضافة " + Number(t.coins) + " عملة إلى حسابك بعد مراجعة طلب الشحن.", createdAt: Date.now() }
      : { type: "alert", title: "تم رفض طلب الشحن ❌", body: "تم رفض طلب شحن " + t.price + " جنيه. لو في مشكلة تواصل مع الإدارة.", createdAt: Date.now() }).catch(() => {});
    if (approve) await pushToUser(t.uid, "تم شحن رصيدك 💰", "تم شحن " + nf(t.coins) + " عملة في حسابك بعد مراجعة طلبك 🎉 استمتع بوقتك في REAL VOICE 💜");
    else await pushToUser(t.uid, "تم رفض طلب الشحن ❌", "لو في أي مشكلة تواصل مع الإدارة وهنساعدك 🙏");
    audit({ adminUid: req.uid, action: approve ? "approveTopup" : "rejectTopup", targetUid: t.uid, delta: approve ? Number(t.coins) : 0, note: "طلب شحن " + t.price + " جنيه" });
    res.json({ ok: true, status: approve ? "approved" : "rejected" });
  } catch (e) { console.error("[decideTopup]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
}
app.post("/admin/approveTopup", auth, adminOnly, (req, res) => decideTopup(req, res, true));
app.post("/admin/rejectTopup", auth, adminOnly, (req, res) => decideTopup(req, res, false));


/* ===================== وكلاء الشحن =====================
   agents/{uid} = { active, balance, totalIn, totalOut, createdAt }  (يكتبها السيرفر فقط)
   الأدمن بيدّي الوكيل رصيد وكيل، والوكيل مايقدرش يبعت لأي مستخدم أكتر من رصيده. */
const AGENT_MAX = 1e12;
const AGENT_BADGES = ["seller", "agent", "royal", "diamond", "legend"];
async function findUserByAny(input) {
  input = String(input == null ? "" : input).trim(); if (!input) return null;
  const k = cleanKey(input);
  if (k.length >= 20) { const u = (await db.ref("users/" + k).once("value")).val(); if (u) return { uid: k }; }
  for (const v of [input, Number(input)]) {
    if (v === "" || (typeof v === "number" && !Number.isFinite(v))) continue;
    const us = (await db.ref("users").orderByChild("specialId").equalTo(v).limitToFirst(1).once("value")).val();
    const uid = us && Object.keys(us)[0]; if (uid) return { uid };
  }
  return null;
}
async function userBrief(uid) {
  const p = (await db.ref("publicProfiles/" + uid).once("value")).val() || {};
  return { uid, name: String(p.name || ""), specialId: String(p.specialId || ""), photo: String(p.photo || "") };
}
const amountOf = (v) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 && n <= AGENT_MAX ? n : 0; };

app.post("/admin/agentSet", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const active = !(req.body && req.body.active === false);
    const old = (await db.ref("agents/" + u.uid + "/badge").once("value")).val();
    const badge = AGENT_BADGES.includes(req.body && req.body.badge) ? req.body.badge : (AGENT_BADGES.includes(old) ? old : "seller");
    await db.ref("agents/" + u.uid).transaction((a) => Object.assign({ balance: 0, totalIn: 0, totalOut: 0, createdAt: Date.now() }, a || {}, { active, badge }));
    await db.ref("users/" + u.uid + "/isAgent").set(active);
    await db.ref("agentBadges/" + u.uid).set(active ? badge : null);
    audit({ action: active ? "agentOn" : "agentOff", adminUid: req.uid, targetUid: u.uid });
    res.json({ ok: true, uid: u.uid, active });
  } catch (e) { console.error("[agentSet]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
/* amount موجب = إضافة رصيد للوكيل، سالب = سحب رصيد منه */
app.post("/admin/agentFund", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const raw = Math.floor(Number(req.body && req.body.amount));
    const n = amountOf(Math.abs(raw)); if (!n) return res.status(400).json({ ok: false, error: "اكتب كمية صحيحة" });
    const add = raw > 0; let enough = true, isAgent = true;
    const r = await db.ref("agents/" + u.uid).transaction((a) => {
      enough = true; isAgent = true;
      if (a === null) return null;
      if (!a.active) { isAgent = false; return; }
      const bal = Math.max(0, Number(a.balance) || 0);
      if (!add && bal < n) { enough = false; return; }
      return Object.assign({}, a, { balance: add ? bal + n : bal - n, totalIn: (Number(a.totalIn) || 0) + (add ? n : 0) });
    });
    if (!isAgent || !r.snapshot.exists()) return res.status(400).json({ ok: false, error: "المستخدم ده مش وكيل شحن مفعّل" });
    if (!enough) return res.status(400).json({ ok: false, error: "رصيد الوكيل أقل من الكمية" });
    if (!r.committed) return res.status(409).json({ ok: false, error: "حاول تاني" });
    db.ref("agentLogs/" + u.uid).push({ type: add ? "fund" : "take", amount: n, by: req.uid, t: Date.now() }).catch(() => {});
    audit({ action: add ? "agentFund" : "agentTake", adminUid: req.uid, targetUid: u.uid, delta: add ? n : -n });
    res.json({ ok: true, balance: Number(r.snapshot.val().balance) || 0 });
  } catch (e) { console.error("[agentFund]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
/* ---------- 🧹 تصفير عملات كل المستخدمين (أدمن فقط) ----------
   body: { dryRun?: bool, confirm: "تصفير", includeBonus?: bool (افتراضي true), includeDiamonds?: bool (افتراضي false) }
   dryRun=true بيرجّع بس عدد الحسابات وإجمالي العملات من غير ما يغيّر أي حاجة. */
app.post("/admin/resetAllCoins", auth, adminOnly, async (req, res) => {
  try {
    const b = req.body || {};
    const dry = b.dryRun === true, incBonus = b.includeBonus !== false, incDia = b.includeDiamonds === true;
    if (!dry && String(b.confirm || "") !== "تصفير") return res.status(400).json({ ok: false, error: "اكتب كلمة التأكيد: تصفير" });
    const all = (await db.ref("economy/wallets").once("value")).val() || {};
    const uids = Object.keys(all);
    let accounts = 0, totalCoins = 0, totalBonus = 0, totalDia = 0;
    const updates = {};
    for (const uid of uids) {
      const w = readWallet(all[uid]);
      const hit = w.balance > 0 || (incBonus && w.senderBonusBalance > 0) || (incDia && w.diamonds > 0);
      if (!hit) continue;
      accounts++; totalCoins += w.balance;
      updates["economy/wallets/" + uid + "/balance"] = 0;
      if (all[uid] && typeof all[uid] === "object" && all[uid].coins != null) updates["economy/wallets/" + uid + "/coins"] = null;
      if (incBonus) { totalBonus += w.senderBonusBalance; updates["economy/wallets/" + uid + "/senderBonusBalance"] = 0; }
      if (incDia) { totalDia += w.diamonds; updates["economy/wallets/" + uid + "/diamonds"] = 0; }
    }
    if (!dry) {
      const keys = Object.keys(updates);
      for (let i = 0; i < keys.length; i += 400) {
        const part = {}; keys.slice(i, i + 400).forEach((k) => { part[k] = updates[k]; });
        await db.ref().update(part);
      }
      audit({ action: "resetAllCoins", adminUid: req.uid, note: "accounts=" + accounts + " coins=" + totalCoins + " bonus=" + totalBonus + " diamonds=" + totalDia + " incBonus=" + incBonus + " incDia=" + incDia });
    }
    res.json({ ok: true, dryRun: dry, accounts, totalCoins, totalBonus, totalDiamonds: totalDia });
  } catch (e) { console.error("[resetAllCoins]", e); res.status(500).json({ ok: false, error: "تعذر تصفير العملات" }); }
});
/* ---------- 🏅 مستويات الثروة والجاذبية + تصفير تارجت الوكالات (أدمن فقط) ----------
   نفس معادلة التطبيق: الثروة 50,000 × level² والجاذبية 40,000 × level² (مستوى 1 = 0، الحد الأقصى 100).
   بنكتب users/{uid}/levelAdj (ختم وقت) عشان التطبيق يقبل القيمة الجديدة من السيرفر حتى لو أقل من القيمة المحفوظة على الجهاز. */
const LV_STEP = { wealth: 50000, charm: 40000 };
const lvThreshold = (kind, lvl) => (lvl <= 1 ? 0 : LV_STEP[kind] * lvl * lvl);
const lvFrom = (kind, v) => { v = Math.max(0, Number(v) || 0); let lo = 1, hi = 100; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (lvThreshold(kind, mid) <= v) lo = mid; else hi = mid - 1; } return lo; };
app.post("/admin/levelLookup", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const [pu, pp] = await Promise.all([db.ref("users/" + u.uid).once("value"), db.ref("publicProfiles/" + u.uid).once("value")]);
    const a = pu.val() || {}, b = pp.val() || {};
    const xp = Math.max(Number(a.xp) || 0, Number(b.xp) || 0), charm = Math.max(Number(a.charm) || 0, Number(b.charm) || 0);
    res.json({ ok: true, uid: u.uid, user: await userBrief(u.uid), xp, charm, wealthLevel: lvFrom("wealth", xp), charmLevel: lvFrom("charm", charm) });
  } catch (e) { console.error("[levelLookup]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/admin/levelSet", auth, adminOnly, async (req, res) => {
  try {
    const b = req.body || {};
    const u = await findUserByAny(b.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const pick = (v) => { if (v === undefined || v === null || v === "") return null; const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 1 && n <= 100 ? n : NaN; };
    const w = pick(b.wealth), c = pick(b.charm);
    if (Number.isNaN(w) || Number.isNaN(c)) return res.status(400).json({ ok: false, error: "المستوى لازم يكون رقم من 1 إلى 100" });
    if (w === null && c === null) return res.status(400).json({ ok: false, error: "حدد مستوى الثروة أو الجاذبية" });
    const up = {}, uid = u.uid, now = Date.now(), out = {};
    if (w !== null) { const x = lvThreshold("wealth", w); up["users/" + uid + "/xp"] = x; up["publicProfiles/" + uid + "/xp"] = x; up["publicProfiles/" + uid + "/level"] = w; out.wealthLevel = w; out.xp = x; }
    if (c !== null) { const x = lvThreshold("charm", c); up["users/" + uid + "/charm"] = x; up["publicProfiles/" + uid + "/charm"] = x; up["publicProfiles/" + uid + "/charmLevel"] = c; out.charmLevel = c; out.charm = x; }
    up["users/" + uid + "/levelAdj"] = now;
    await db.ref().update(up);
    audit({ action: "levelSet", adminUid: req.uid, targetUid: uid, note: (w !== null ? "wealth=" + w + " " : "") + (c !== null ? "charm=" + c : "") });
    res.json(Object.assign({ ok: true, uid }, out));
  } catch (e) { console.error("[levelSet]", e); res.status(500).json({ ok: false, error: "تعذر تعديل المستوى" }); }
});
/* body: { dryRun?: bool, confirm: "تصفير", kind?: "both"|"wealth"|"charm" } */
app.post("/admin/levelsResetAll", auth, adminOnly, async (req, res) => {
  try {
    const b = req.body || {}, dry = b.dryRun === true, kind = ["wealth", "charm"].includes(b.kind) ? b.kind : "both";
    if (!dry && String(b.confirm || "") !== "تصفير") return res.status(400).json({ ok: false, error: "اكتب كلمة التأكيد: تصفير" });
    const all = (await db.ref("publicProfiles").once("value")).val() || {};
    const now = Date.now(), up = {};
    let users = 0, wealthUsers = 0, charmUsers = 0;
    for (const uid of Object.keys(all)) {
      const p = all[uid] || {}; let hit = false;
      if (kind !== "charm" && ((Number(p.xp) || 0) > 0 || (Number(p.level) || 1) > 1)) { up["users/" + uid + "/xp"] = 0; up["publicProfiles/" + uid + "/xp"] = 0; up["publicProfiles/" + uid + "/level"] = 1; wealthUsers++; hit = true; }
      if (kind !== "wealth" && ((Number(p.charm) || 0) > 0 || (Number(p.charmLevel) || 1) > 1)) { up["users/" + uid + "/charm"] = 0; up["publicProfiles/" + uid + "/charm"] = 0; up["publicProfiles/" + uid + "/charmLevel"] = 1; charmUsers++; hit = true; }
      if (hit) { up["users/" + uid + "/levelAdj"] = now; users++; }
    }
    if (!dry) {
      const keys = Object.keys(up);
      for (let i = 0; i < keys.length; i += 400) { const part = {}; keys.slice(i, i + 400).forEach((k) => { part[k] = up[k]; }); await db.ref().update(part); }
      audit({ action: "levelsResetAll", adminUid: req.uid, note: "kind=" + kind + " users=" + users });
    }
    res.json({ ok: true, dryRun: dry, kind, users, wealthUsers, charmUsers });
  } catch (e) { console.error("[levelsResetAll]", e); res.status(500).json({ ok: false, error: "تعذر تصفير المستويات" }); }
});
/* تصفير الماسات اللي داخل تارجت الوكالات (hostTarget + عدّاد المضيف في hostAgencyHosts).
   body: { dryRun?: bool, confirm: "تصفير", scope?: "month"|"all" (افتراضي month = الشهر الحالي بس), includePaid?: bool (افتراضي false) } */
app.post("/admin/resetHostTargets", auth, adminOnly, async (req, res) => {
  try {
    const b = req.body || {}, dry = b.dryRun === true, scope = b.scope === "all" ? "all" : "month", incPaid = b.includePaid === true;
    if (!dry && String(b.confirm || "") !== "تصفير") return res.status(400).json({ ok: false, error: "اكتب كلمة التأكيد: تصفير" });
    const month = haMonth();
    const [tg, hh] = await Promise.all([db.ref("hostTarget").once("value"), db.ref("hostAgencyHosts").once("value")]);
    const tv = tg.val() || {}, hv = hh.val() || {}, up = {}, hosts = new Set();
    /* اختياري: user = ID مضيف أو وكالة → يتصفّر تارجته هو بس (ولو وكالة: كل مضيفيها كمان) */
    let only = null;
    if (b.user !== undefined && b.user !== null && String(b.user).trim() !== "") {
      const t = await findUserByAny(b.user);
      if (!t) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
      only = new Set([t.uid].concat(Object.keys(hv[t.uid] || {})));
      for (const k of Object.keys(tv)) if (!only.has(k)) delete tv[k];
      for (const ag of Object.keys(hv)) { if (ag === t.uid) continue; const keep = {}; if (hv[ag] && hv[ag][t.uid]) keep[t.uid] = hv[ag][t.uid]; hv[ag] = keep; }
    }
    let rows = 0, totalDiamonds = 0;
    for (const uid of Object.keys(tv)) for (const m of Object.keys(tv[uid] || {})) {
      if (scope === "month" && m !== month) continue;
      const v = tv[uid][m] || {}, d = Number(v.d) || 0, used = Number(v.used) || 0, paid = Number(v.paid) || 0;
      if (!(d > 0 || used > 0 || (incPaid && paid > 0))) continue;
      up["hostTarget/" + uid + "/" + m + "/d"] = 0; up["hostTarget/" + uid + "/" + m + "/used"] = 0;
      if (incPaid) up["hostTarget/" + uid + "/" + m + "/paid"] = 0;
      rows++; totalDiamonds += Math.max(0, d - used); hosts.add(uid);
    }
    for (const ag of Object.keys(hv)) for (const h of Object.keys(hv[ag] || {})) {
      const o = hv[ag][h]; if (!o || typeof o !== "object") continue; let hit = false;
      if ((Number(o.diamonds) || 0) > 0) { up["hostAgencyHosts/" + ag + "/" + h + "/diamonds"] = 0; hit = true; }
      for (const k of Object.keys(o)) if (/^m_\d{4}-\d{2}$/.test(k) && (Number(o[k]) || 0) > 0 && (scope === "all" || k === "m_" + month)) { up["hostAgencyHosts/" + ag + "/" + h + "/" + k] = 0; hit = true; }
      if (hit) hosts.add(h);
    }
    if (!dry) {
      /* مفاتيح فيها رموز ممنوعة في Firebase (. $ # [ ]) أو فاضية بتكسر الـ update كله — بنتخطاها بدل ما العملية تفشل */
      const keys = Object.keys(up).filter((k) => !k.split("/").some((seg) => !seg || /[.$#\[\]]/.test(seg)));
      const failed = [];
      for (let i = 0; i < keys.length; i += 200) {
        const part = {}; keys.slice(i, i + 200).forEach((k) => { part[k] = up[k]; });
        try { await db.ref().update(part); }
        catch (e1) {
          console.error("[resetHostTargets] chunk failed, retrying one by one:", e1 && e1.message);
          for (const k of Object.keys(part)) { try { await db.ref(k).set(part[k]); } catch (e2) { failed.push(k + " → " + (e2 && e2.message)); } }
        }
      }
      if (failed.length) { console.error("[resetHostTargets] failed paths:", failed.slice(0, 10)); if (failed.length >= keys.length) throw new Error(failed[0]); }
      audit({ action: "resetHostTargets", adminUid: req.uid, targetUid: only ? String(b.user) : undefined, note: "scope=" + scope + " hosts=" + hosts.size + " includePaid=" + incPaid });
    }
    res.json({ ok: true, dryRun: dry, scope, month, single: !!only, hosts: hosts.size, targetRows: rows, totalDiamonds });
  } catch (e) { console.error("[resetHostTargets]", e); res.status(500).json({ ok: false, error: "تعذر تصفير التارجت" + (e && e.message ? " — " + String(e.message).slice(0, 160) : "") }); }
});
/* 🏆 تصفير كاس الغرفة (الرقم اللي فوق صورة الغرفة + قائمة المساهمات) — أدمن بس.
   room = ID الغرفة أو ID صاحبها (فاضي = كل الغرف). scope: "day" = اليومي بس | "all" = كل الفترات + كاس الهدايا (giftTotal/giftSenders). dryRun=true للمعاينة */
async function allRoomIds() {
  try {
    const url = String((admin.app().options || {}).databaseURL || "").replace(/\/$/, "");
    const tok = (await admin.app().options.credential.getAccessToken()).access_token;
    const r = await fetch(url + "/rooms.json?shallow=true&access_token=" + encodeURIComponent(tok));
    const j = await r.json();
    if (j && typeof j === "object" && !j.error) return Object.keys(j);
  } catch (e) { console.error("[allRoomIds shallow]", e && e.message); }
  return Object.keys((await db.ref("rooms").once("value")).val() || {});
}
app.post("/admin/resetRoomCup", auth, adminOnly, async (req, res) => {
  try {
    const b = req.body || {}, dry = b.dryRun === true, scope = b.scope === "all" ? "all" : "day";
    if (!dry && String(b.confirm || "") !== "تصفير") return res.status(400).json({ ok: false, error: "اكتب كلمة التأكيد: تصفير" });
    let ids = null, ownerName = "";
    const q = String(b.room == null ? "" : b.room).trim();
    if (q) {
      if (/[.#$\[\]\/]/.test(q)) return res.status(400).json({ ok: false, error: "ID غير صالح" });
      if ((await db.ref("rooms/" + q + "/owner").once("value")).exists()) ids = [q];
      else {
        const u = await findUserByAny(q);
        if (!u) return res.status(404).json({ ok: false, error: "مفيش غرفة ولا مستخدم بالـ ID ده" });
        const rs = (await db.ref("rooms").orderByChild("owner").equalTo(u.uid).once("value")).val() || {};
        ids = Object.keys(rs);
        if (!ids.length) return res.status(404).json({ ok: false, error: "المستخدم ده معندوش غرفة" });
        ownerName = (await userBrief(u.uid)).name || "";
      }
    }
    const dKey = rankKeys().d, up = {};
    let total = 0;
    const roomIds = ids || await allRoomIds();
    const rankRoom = (await db.ref("rankings/room").once("value")).val() || {};
    if (scope === "all") {
      if (ids) { for (const k of Object.keys(rankRoom)) for (const id of ids) if (rankRoom[k] && rankRoom[k][id] != null) { up["rankings/room/" + k + "/" + id] = null; total += Number(rankRoom[k][id]) || 0; } }
      else { for (const k of Object.keys(rankRoom)) for (const id of Object.keys(rankRoom[k] || {})) total += Number(rankRoom[k][id]) || 0; up["rankings/room"] = null; }
      for (const id of roomIds) { up["rankings/rc/" + id] = null; up["rooms/" + id + "/giftTotal"] = null; up["rooms/" + id + "/giftSenders"] = null; }
    } else {
      const day = rankRoom[dKey] || {};
      if (ids) { for (const id of ids) if (day[id] != null) { up["rankings/room/" + dKey + "/" + id] = null; total += Number(day[id]) || 0; } }
      else { for (const id of Object.keys(day)) total += Number(day[id]) || 0; up["rankings/room/" + dKey] = null; }
      for (const id of roomIds) up["rankings/rc/" + id + "/" + dKey] = null;
    }
    const rooms = roomIds.length;
    if (!dry) {
      const keys = Object.keys(up);
      for (let i = 0; i < keys.length; i += 300) { const part = {}; keys.slice(i, i + 300).forEach((k) => { part[k] = up[k]; }); await db.ref().update(part); }
      rkCache.clear();
      audit({ action: "resetRoomCup", adminUid: req.uid, note: "scope=" + scope + " rooms=" + rooms + (q ? " target=" + q : "") });
    }
    res.json({ ok: true, dryRun: dry, scope, rooms, total, single: !!ids, ownerName });
  } catch (e) { console.error("[resetRoomCup]", e); res.status(500).json({ ok: false, error: "تعذر تصفير الكاس" + (e && e.message ? " — " + String(e.message).slice(0, 160) : "") }); }
});
app.post("/admin/agentList", auth, adminOnly, async (_req, res) => {
  try {
    const all = (await db.ref("agents").once("value")).val() || {};
    const list = await Promise.all(Object.keys(all).map(async (uid) => Object.assign({}, await userBrief(uid), {
      active: !!all[uid].active, badge: all[uid].badge || "seller", balance: Number(all[uid].balance) || 0, totalIn: Number(all[uid].totalIn) || 0, totalOut: Number(all[uid].totalOut) || 0 })));
    res.json({ ok: true, agents: list });
  } catch (e) { console.error("[agentList]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/agent/me", auth, async (req, res) => {
  try {
    const a = (await db.ref("agents/" + req.uid).once("value")).val();
    if (!a || !a.active) return res.status(403).json({ ok: false, error: "حسابك مش وكيل شحن" });
    const lg = (await db.ref("agentLogs/" + req.uid).orderByChild("t").limitToLast(30).once("value")).val() || {};
    res.json({ ok: true, balance: Number(a.balance) || 0, totalIn: Number(a.totalIn) || 0, totalOut: Number(a.totalOut) || 0,
      logs: Object.values(lg).sort((x, y) => y.t - x.t) });
  } catch (e) { console.error("[agentMe]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
/* تحقق من ID المستلم قبل الإرسال (يرجّع الاسم) */
app.post("/agent/lookup", auth, async (req, res) => {
  try {
    const a = (await db.ref("agents/" + req.uid).once("value")).val();
    if (!a || !a.active) return res.status(403).json({ ok: false, error: "حسابك مش وكيل شحن" });
    const u = await findUserByAny(req.body && req.body.to);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    res.json({ ok: true, user: await userBrief(u.uid) });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر البحث" }); }
});
app.post("/agent/send", auth, async (req, res) => {
  let deducted = 0;
  try {
    const n = amountOf(req.body && req.body.amount);
    if (!n) return res.status(400).json({ ok: false, error: "اكتب كمية صحيحة" });
    const u = await findUserByAny(req.body && req.body.to);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    if (u.uid === req.uid) return res.status(400).json({ ok: false, error: "مينفعش تبعت لنفسك" });
    let state = "ok";
    const r = await db.ref("agents/" + req.uid).transaction((a) => {
      state = "ok";
      if (a === null) return null;
      if (!a.active) { state = "off"; return; }
      const bal = Math.max(0, Number(a.balance) || 0);
      if (bal < n) { state = "low"; return; }
      return Object.assign({}, a, { balance: bal - n, totalOut: (Number(a.totalOut) || 0) + n });
    });
    if (state === "off" || !r.snapshot.exists()) return res.status(403).json({ ok: false, error: "حسابك مش وكيل شحن" });
    if (state === "low") return res.status(400).json({ ok: false, error: "رصيد الوكالة مش كفاية — اطلب شحن من الإدارة" });
    if (!r.committed) return res.status(409).json({ ok: false, error: "حاول تاني" });
    deducted = n;
    try {
      await db.ref("economy/wallets/" + u.uid).transaction((w) => patchWallet(w, { balance: readWallet(w).balance + n }));
    } catch (e) {
      await db.ref("agents/" + req.uid).transaction((a) => a ? Object.assign({}, a, { balance: (Number(a.balance) || 0) + n, totalOut: Math.max(0, (Number(a.totalOut) || 0) - n) }) : a).catch(() => {});
      deducted = 0; throw e;
    }
    const to = await userBrief(u.uid), t = Date.now();
    db.ref("agentLogs/" + req.uid).push({ type: "send", amount: n, to: u.uid, toName: to.name, toSid: to.specialId, t }).catch(() => {});
    db.ref("economy/transactions").push({ type: "agent_transfer", from: req.uid, to: u.uid, amount: n, t }).catch(() => {});
    db.ref("systemMessages/" + u.uid).push({ type: "topup", title: "تم شحن رصيدك 💰", body: "وصلك " + n + " عملة من وكيل الشحن.", createdAt: t }).catch(() => {});
    pushToUser(u.uid, "تم شحن رصيدك 💰", "وصلك " + nf(n) + " عملة من وكيل الشحن 🎉 استمتع بوقتك في REAL VOICE 💜");
    audit({ action: "agentSend", adminUid: req.uid, targetUid: u.uid, delta: n, note: "agent transfer" });
    res.json({ ok: true, balance: Number(r.snapshot.val().balance) || 0, to });
  } catch (e) { console.error("[agentSend]", e, deducted ? "(اترد الرصيد)" : ""); res.status(500).json({ ok: false, error: "تعذر الإرسال" }); }
});

/* ===================== 🏢 وكالات المضيفين =====================
   hostAgencies/{uid}      = { active, name, balance($), totalIn, totalOut, pending, payout:{method:{account,holder}}, createdAt }
   hostMembers/{hostUid}   = { agency, joinedAt }          (مضيف واحد = وكالة واحدة)
   hostAgencyHosts/{a}/{h} = { joinedAt, diamonds }        (diamonds = تارجت المضيف: بتزيد من الهدايا اللي بيستلمها بنسبة عادية/حظ، و m_YYYY-MM = نفس العدّاد شهرياً)
   hostInvites/{h}/{a}     = { t }                         (دعوة بانتظار موافقة المضيف)
   hostAgencyLogs/{a}/*    = { type: join|exit, host, state, t }
   hostAgencyLedger/{a}/*  = { type, amount, after, note, t }
   hostWithdrawals/*       = { agency, amount, method, account, holder, status, t }
   users/{uid}/hostRole    = owner | host | invited          (يكتبها السيرفر فقط)
   الإعدادات في app_settings/hostAgency (بتتعدل من لوحة التحكم). */
const HA_LUCKY_TARGET_PCT = 5;
const HA_DEFAULT = {
  rate: 100000, maxHosts: 50, minWithdraw: 1, giftPct: 100, luckyPct: 5,
  salary: [
    { level: 1, target: 1000000, usd: 10 }, { level: 2, target: 2000000, usd: 20 }, { level: 3, target: 3000000, usd: 30 },
    { level: 4, target: 4000000, usd: 40 }, { level: 5, target: 5000000, usd: 50 }, { level: 6, target: 6000000, usd: 60 },
  ],
  exchange: [10, 20, 30, 40, 50, 60],
  methods: [
    { id: "payoneer", name: "Payoneer", fee: "0.5% لكل معاملة" }, { id: "usdt", name: "USDT-TRC20", fee: "5% - 7% لكل معاملة" },
    { id: "pix", name: "PIX", fee: "1.5$ + 0.38% لكل معاملة" }, { id: "dana", name: "DANA", fee: "2.5% لكل معاملة" },
    { id: "bank", name: "Bank", fee: "1%~2.5% لكل معاملة" }, { id: "gcash", name: "GCash", fee: "3% لكل معاملة" },
    { id: "vodafone", name: "Vodafone", fee: "3% لكل معاملة" },
  ],
};
async function haConfig() {
  const v = (await getSetting("hostAgency", null)) || {};
  const arr = (x) => Array.isArray(x) ? x : (x && typeof x === "object" ? Object.values(x) : []);
  const salary = arr(v.salary).filter((s) => s && Number(s.target) > 0 && Number(s.usd) >= 0).map((s, i) => ({ level: Number(s.level) || i + 1, target: Math.floor(Number(s.target)), usd: Number(s.usd) })).sort((a, b) => a.target - b.target);
  const exchange = arr(v.exchange).map(Number).filter((n) => n > 0);
  const methods = arr(v.methods).filter((m) => m && m.id && m.name).map((m) => ({ id: cleanKey(m.id), name: String(m.name).slice(0, 40), fee: String(m.fee || "").slice(0, 60) }));
  return {
    rate: Number(v.rate) > 0 ? Math.floor(Number(v.rate)) : HA_DEFAULT.rate,
    maxHosts: Number(v.maxHosts) > 0 ? Math.floor(Number(v.maxHosts)) : HA_DEFAULT.maxHosts,
    minWithdraw: Number(v.minWithdraw) > 0 ? Number(v.minWithdraw) : HA_DEFAULT.minWithdraw,
    giftPct: v.giftPct != null && Number.isFinite(Number(v.giftPct)) ? clamp(Number(v.giftPct), 0, 1000) : HA_DEFAULT.giftPct,
    luckyPct: HA_LUCKY_TARGET_PCT, /* 🔒 ثابت: هدية الحظ بتدخل التارجت بـ 5% من قيمتها بس (300 → 15)، مهما كانت القيمة القديمة المخزنة في الإعدادات */
    salary: salary.length ? salary : HA_DEFAULT.salary,
    exchange: exchange.length ? exchange : HA_DEFAULT.exchange,
    methods: methods.length ? methods : HA_DEFAULT.methods,
  };
}
/* بيضيف للمضيف (لو عضو في وكالة) ماس في التارجت من هدية استلمها: total = قيمة الهدية بالعملات */
async function haCredit(to, total, kind, from) {
  /* هدية الحظ لنفسك مش بتتحسب: الجايزة بترجع لك والتارجت بيتصرف فلوس */
  if (kind === "lucky" && from === to) return { d: 0, pct: 0 };
  const m = (await db.ref("hostMembers/" + to).once("value")).val();
  if (!m || !m.agency) {
    /* الوكيل نفسه له تارجت زي المضيف */
    if ((await db.ref("hostAgencies/" + to + "/active").once("value")).val() === true) {
      const c = await haConfig(), own = Math.floor(total * (kind === "lucky" ? c.luckyPct : c.giftPct) / 100);
      if (own > 0) await haTargetAdd(to, own, 0);
    }
    return { d: 0, pct: 0 };
  }
  const cfg = await haConfig();
  const pct = kind === "lucky" ? cfg.luckyPct : cfg.giftPct;
  const d = Math.floor(total * pct / 100);
  if (d > 0) {
    const mk = "m_" + new Date().toISOString().slice(0, 7);
    const hr = await db.ref("hostAgencyHosts/" + m.agency + "/" + to).transaction((h) => h === null ? null : Object.assign({}, h, { diamonds: (Number(h.diamonds) || 0) + d, [mk]: (Number(h[mk]) || 0) + d }));
    await haTargetAdd(to, d, Number(((hr && hr.snapshot.val()) || {})[mk]) || 0);
  }
  return { d, pct };
}
const usd2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
/* ---- تارجت الشهر: hostTarget/{uid}/{YYYY-MM} = { d: إجمالي المتحقق, paid: الدولارات اللي اتحولت, used: التارجت اللي اتخصم بالتحويل } ----
   المتبقي = d - used. مبنقللش d نفسه علشان عدّاد الوكالة (m_YYYY-MM) ميرجّعش التارجت المخصوم تاني. */
const haMonth = (back) => { const x = new Date(); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() - (back || 0)); return x.toISOString().slice(0, 7); };
const haMaxUsd = (cfg) => cfg.salary.reduce((max, s) => Math.max(max, s.usd), 0); /* أقصى راتب في الشهر */
/* تحويلات اتعملت قبل التحديث (من غير used): بنخصم تارجت المستوى اللي اتدفع */
function haUsedOf(cfg, paid, used) {
  if (used != null) return Math.max(0, Number(used) || 0);
  if (!(paid > 0)) return 0;
  const t = cfg.salary.filter((s) => s.usd <= paid + 0.001).reduce((max, s) => Math.max(max, s.target), 0);
  return t || Math.floor(paid * cfg.rate);
}
/* أعلى مستوى متقفل من المتبقي (من غير ما نعدي أقصى راتب للشهر): بيرجّع المبلغ والتارجت اللي هيتخصم */
function haCalc(cfg, d, paid, used) {
  paid = usd2(paid);
  const u = haUsedOf(cfg, paid, used), left = Math.max(0, d - u), room = usd2(haMaxUsd(cfg) - paid);
  let due = 0, take = 0;
  for (const s of cfg.salary) if (left >= s.target && s.usd <= room && s.usd > due) { due = s.usd; take = s.target; }
  return { used: u, left, due: usd2(due), take, capped: room <= 0 };
}
const haTargetAdd = (uid, add, floor) => db.ref("hostTarget/" + uid + "/" + haMonth()).transaction((c) => Object.assign({}, c, { d: Math.max((Number(c && c.d) || 0) + add, floor), paid: Number(c && c.paid) || 0 }));
async function haTargetOf(uid, cfg) {
  const [tg, mem] = await Promise.all([db.ref("hostTarget/" + uid).once("value"), db.ref("hostMembers/" + uid).once("value")]);
  const all = tg.val() || {}, ag = (mem.val() || {}).agency;
  /* ماس الشهر الحالي المتسجل في الوكالة قبل التحديث */
  const floor = ag ? Number((await db.ref("hostAgencyHosts/" + ag + "/" + uid + "/m_" + haMonth()).once("value")).val()) || 0 : 0;
  const months = [haMonth(1), haMonth()].map((m, i) => {
    const v = all[m] || {}, d = Math.max(Number(v.d) || 0, i === 1 ? floor : 0);
    const c = haCalc(cfg, d, v.paid, v.used);
    return { month: m, d, floor: i === 1 ? floor : 0, due: c.due, paid: usd2(v.paid), left: c.left, used: c.used, capped: c.capped };
  });
  /* d اللي بيظهر للمستخدم = المتبقي بعد الخصم */
  return { d: months[1].left, total: months[1].d, used: months[1].used, capped: months[1].capped, paid: months[1].paid, lastDue: months[0].due, claimable: usd2(months[0].due + months[1].due), months };
}
const usdOf = (v) => { const n = usd2(v); return Number.isFinite(n) && n > 0 && n <= 1e7 ? n : 0; };
/* 🏅 شارات الأدوار (Super Admin / Agency / Host) + رسالة تهنئة تلقائية أول ما الشارة تتفعّل */
const ROLE_CONGRATS = {
  sa: { title: "🎉 مبروك! بقيت Super Admin 🛡️", body: "تم تعيينك سوبر أدمن، وظهرت شارة Super Admin على بروفايلك. بالتوفيق!" },
  ag: { title: "🎉 مبروك! بقيت Agency 🏢", body: "تم تفعيل وكالتك، وظهرت شارة Agency على بروفايلك. اقبل مضيفين وابدأ شغلك!" },
  host: { title: "🎉 مبروك! بقيت Host 🎙️", body: "تم قبولك مضيف في وكالة، وظهرت شارة Host على بروفايلك. بالتوفيق!" }
};
async function syncRoleBadges(uid) {
  try {
    const [sa, ag, hm, prev, man] = await Promise.all([db.ref("superAdmins/" + uid).once("value"), db.ref("hostAgencies/" + uid + "/active").once("value"), db.ref("hostMembers/" + uid).once("value"), db.ref("roleBadges/" + uid).once("value"), db.ref("roleBadgeGrants/" + uid).once("value")]);
    const g = man.val() || {}, now = { sa: sa.val() === true || g.sa === true, ag: ag.val() === true || g.ag === true, host: hm.exists() || g.host === true }, old = prev.val() || {};
    await db.ref("roleBadges/" + uid).set(now.sa || now.ag || now.host ? now : null);
    for (const k of Object.keys(ROLE_CONGRATS)) {
      if (!now[k] || old[k] === true) continue;
      const c = ROLE_CONGRATS[k];
      await db.ref("systemMessages/" + uid + "/rb_" + k + "_" + Date.now()).set({ type: "roleBadge", title: c.title, body: c.body, createdAt: Date.now() }).catch(() => {});
      pushToUser(uid, c.title, c.body);
    }
  } catch (e) { console.error("[syncRoleBadges]", e); }
}
async function haSyncRole(uid) {
  syncRoleBadges(uid);
  try {
    const [a, m, inv] = await Promise.all([db.ref("hostAgencies/" + uid + "/active").once("value"), db.ref("hostMembers/" + uid).once("value"), db.ref("hostInvites/" + uid).once("value")]);
    const role = a.val() === true ? "owner" : (m.exists() ? "host" : (inv.exists() ? "invited" : null));
    await db.ref("users/" + uid + "/hostRole").set(role);
  } catch (e) { console.error("[haSyncRole]", e); }
}
async function haNextId() {
  const r = await db.ref("hostAgencyCounter").transaction((c) => (Number(c) >= 100 ? Number(c) + 1 : 100));
  return Number(r.snapshot.val());
}
async function haCard(uid) {
  const a = (await db.ref("hostAgencies/" + uid).once("value")).val() || {};
  const n = Object.keys((await db.ref("hostAgencyHosts/" + uid).once("value")).val() || {}).length;
  return { uid, agencyId: Number(a.agencyId) || 0, name: a.name || "", photo: a.photo || "", country: a.country || "", countryName: a.countryName || "", hosts: n, ready: a.active === true && a.setupDone === true };
}
async function haOwner(req, res) {
  const a = (await db.ref("hostAgencies/" + req.uid).once("value")).val();
  if (!a || a.active !== true) { res.status(403).json({ ok: false, error: "حسابك مش وكالة مضيفين مفعّلة" }); return null; }
  return a;
}
const haLedger = (uid, type, amount, after, note) => db.ref("hostAgencyLedger/" + uid).push({ type, amount: usd2(amount), after: usd2(after), note: note || "", t: Date.now() }).catch(() => {});

app.post("/admin/hostAgencySet", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const active = !(req.body && req.body.active === false);
    const name = String((req.body && req.body.name) || "").trim().slice(0, 40);
    const brief = await userBrief(u.uid);
    await db.ref("hostAgencies/" + u.uid).transaction((a) => Object.assign({ balance: 0, totalIn: 0, totalOut: 0, pending: 0, createdAt: Date.now() }, a || {}, { active, name: name || (a && a.name) || brief.name || "وكالة" }, active && !(a && a.openedBy) ? { openedBy: req.uid, openedByRole: "admin", openedAt: Date.now() } : {}));
    let agencyId = Number(((await db.ref("hostAgencies/" + u.uid + "/agencyId").once("value")).val())) || 0;
    if (active && !agencyId) { agencyId = await haNextId(); await db.ref().update({ ["hostAgencies/" + u.uid + "/agencyId"]: agencyId, ["hostAgencyIdx/" + agencyId]: u.uid }); }
    await haSyncRole(u.uid);
    audit({ action: active ? "hostAgencyOn" : "hostAgencyOff", adminUid: req.uid, targetUid: u.uid, note: "agencyId=" + agencyId });
    if (active) pushToUser(u.uid, "تم تفعيل وكالتك 🏢", "افتح (وكالتي) في حسابك وكمّل بيانات الوكالة.");
    res.json({ ok: true, uid: u.uid, active, agencyId });
  } catch (e) { console.error("[hostAgencySet]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
/* amount بالدولار: موجب = إضافة لرصيد الوكالة، سالب = سحب منه */
app.post("/admin/hostAgencyFund", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const raw = Number(req.body && req.body.amount), n = usdOf(Math.abs(raw)); if (!n) return res.status(400).json({ ok: false, error: "اكتب مبلغ صحيح" });
    const add = raw > 0; let state = "ok";
    const r = await db.ref("hostAgencies/" + u.uid).transaction((a) => {
      state = "ok"; if (a === null) return null;
      if (!a.active) { state = "off"; return; }
      const bal = usd2(a.balance);
      if (!add && bal < n) { state = "low"; return; }
      return Object.assign({}, a, { balance: usd2(add ? bal + n : bal - n), totalIn: usd2((Number(a.totalIn) || 0) + (add ? n : 0)) });
    });
    if (state === "off" || !r.snapshot.exists()) return res.status(400).json({ ok: false, error: "المستخدم ده مش وكالة مضيفين مفعّلة" });
    if (state === "low") return res.status(400).json({ ok: false, error: "رصيد الوكالة أقل من المبلغ" });
    if (!r.committed) return res.status(409).json({ ok: false, error: "حاول تاني" });
    const after = r.snapshot.val().balance;
    haLedger(u.uid, add ? "income" : "deduct", add ? n : -n, after, add ? "إضافة من الإدارة" : "خصم من الإدارة");
    audit({ action: add ? "hostAgencyFund" : "hostAgencyTake", adminUid: req.uid, targetUid: u.uid, note: "usd=" + n });
    res.json({ ok: true, balance: after });
  } catch (e) { console.error("[hostAgencyFund]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
app.post("/admin/hostAgencyList", auth, adminOnly, async (_req, res) => {
  try {
    const all = (await db.ref("hostAgencies").once("value")).val() || {};
    const list = await Promise.all(Object.keys(all).map(async (uid) => {
      const hs = (await db.ref("hostAgencyHosts/" + uid).once("value")).val() || {};
      return Object.assign({}, await userBrief(uid), { active: !!all[uid].active, agencyId: Number(all[uid].agencyId) || 0, agencyName: all[uid].name || "", balance: usd2(all[uid].balance), totalIn: usd2(all[uid].totalIn), totalOut: usd2(all[uid].totalOut), pending: usd2(all[uid].pending), hosts: Object.keys(hs).length });
    }));
    const wd = (await db.ref("hostWithdrawals").orderByChild("t").limitToLast(100).once("value")).val() || {};
    const withdrawals = Object.keys(wd).map((id) => Object.assign({ id }, wd[id])).sort((a, b) => b.t - a.t);
    res.json({ ok: true, agencies: list, withdrawals });
  } catch (e) { console.error("[hostAgencyList]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/admin/hostWithdrawSet", auth, adminOnly, async (req, res) => {
  try {
    const id = cleanKey(req.body && req.body.id), status = req.body && req.body.status;
    if (!id || !["done", "rejected"].includes(status)) return res.status(400).json({ ok: false, error: "طلب غير صالح" });
    let w = null;
    const r = await db.ref("hostWithdrawals/" + id).transaction((x) => { if (x === null) return null; if (x.status !== "pending") return; w = x; return Object.assign({}, x, { status, doneAt: Date.now(), by: req.uid }); });
    if (!r.committed || !w) return res.status(409).json({ ok: false, error: "الطلب ده اتعالج قبل كده" });
    const amt = usd2(w.amount); let after = 0;
    const ar = await db.ref("hostAgencies/" + w.agency).transaction((a) => {
      if (!a) return a; const pend = Math.max(0, usd2((Number(a.pending) || 0) - amt));
      return status === "done" ? Object.assign({}, a, { pending: pend, totalOut: usd2((Number(a.totalOut) || 0) + amt) }) : Object.assign({}, a, { pending: pend, balance: usd2((Number(a.balance) || 0) + amt) });
    });
    after = ar.snapshot.exists() ? usd2(ar.snapshot.val().balance) : 0;
    if (status === "rejected") haLedger(w.agency, "refund", amt, after, "رفض طلب السحب — رجع الرصيد");
    db.ref("systemMessages/" + w.agency).push({ type: "hostWithdraw", title: status === "done" ? "تم تحويل سحبك ✅" : "تم رفض طلب السحب", body: status === "done" ? "تم تنفيذ سحب $" + amt + " على " + (w.method || "") + "." : "رجع $" + amt + " لرصيد وكالتك.", createdAt: Date.now() }).catch(() => {});
    audit({ action: "hostWithdraw_" + status, adminUid: req.uid, targetUid: w.agency, note: "usd=" + amt });
    res.json({ ok: true });
  } catch (e) { console.error("[hostWithdrawSet]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});

/* ---- جانب المستخدم ---- */
app.post("/hostAgency/me", auth, async (req, res) => {
  try {
    const uid = req.uid, cfg = await haConfig();
    const [ag, mem, invS] = await Promise.all([db.ref("hostAgencies/" + uid).once("value"), db.ref("hostMembers/" + uid).once("value"), db.ref("hostInvites/" + uid).once("value")]);
    const a = ag.val(), owner = !!(a && a.active);
    const out = { ok: true, config: cfg, role: owner ? "owner" : (mem.exists() ? "host" : (invS.exists() ? "invited" : "")) };
    if (owner) {
      const [hs, rq, lg, ld] = await Promise.all([db.ref("hostAgencyHosts/" + uid).once("value"), db.ref("hostAgencyReq/" + uid).once("value"), db.ref("hostAgencyLogs/" + uid).orderByChild("t").limitToLast(100).once("value"), db.ref("hostAgencyLedger/" + uid).orderByChild("t").limitToLast(60).once("value")]);
      const hv = hs.val() || {}, rv = rq.val() || {};
      const me = await userBrief(uid);
      out.agency = { agencyId: Number(a.agencyId) || 0, setupDone: a.setupDone === true, terms: a.terms || null, phone: a.phone || "", country: a.country || "", countryName: a.countryName || "", name: a.name || me.name, specialId: me.specialId, photo: a.photo || me.photo, balance: usd2(a.balance), totalIn: usd2(a.totalIn), totalOut: usd2(a.totalOut), pending: usd2(a.pending), payout: a.payout || {}, defaultMethod: a.defaultMethod || "" };
      out.hosts = await Promise.all(Object.keys(hv).map(async (h) => Object.assign({}, await userBrief(h), { joinedAt: hv[h].joinedAt || 0, diamonds: Number(hv[h].diamonds) || 0 })));
      out.requests = await Promise.all(Object.keys(rv).map(async (h) => Object.assign({}, await userBrief(h), { t: rv[h].t || 0, dir: rv[h].dir === "apply" ? "apply" : "invite" })));
      out.logs = await Promise.all(Object.values(lg.val() || {}).sort((x, y) => y.t - x.t).map(async (l) => Object.assign({}, l, { user: await userBrief(l.host) })));
      out.ledger = Object.values(ld.val() || {}).sort((x, y) => y.t - x.t);
      const month = new Date(); month.setUTCDate(1); month.setUTCHours(0, 0, 0, 0);
      out.agency.monthIn = usd2(out.ledger.filter((l) => l.type === "income" && l.t >= month.getTime()).reduce((s, l) => s + l.amount, 0));
      out.agency.monthOut = usd2(out.ledger.filter((l) => l.type === "withdraw" && l.t >= month.getTime()).reduce((s, l) => s + Math.abs(l.amount), 0));
    } else if (mem.exists()) {
      out.leaveReq = (await db.ref("hostLeaveReq/" + uid).once("value")).exists();
      const ag2 = mem.val().agency, [ab, hv] = await Promise.all([db.ref("hostAgencies/" + ag2).once("value"), db.ref("hostAgencyHosts/" + ag2 + "/" + uid).once("value")]);
      out.myAgency = Object.assign({}, await haCard(ag2));
      out.me = { joinedAt: (hv.val() || {}).joinedAt || 0, diamonds: Number((hv.val() || {}).diamonds) || 0 };
    } else if (invS.exists()) {
      const iv = invS.val();
      out.invites = await Promise.all(Object.keys(iv).map(async (a2) => Object.assign({}, await haCard(a2), { t: iv[a2].t || 0 })));
    }
    if (!owner && !mem.exists()) {
      const oi = (await db.ref("hostOwnerInvites/" + uid).once("value")).val() || {};
      out.ownerInvites = await Promise.all(Object.keys(oi).map(async (f) => Object.assign({}, await userBrief(f), { uid: f, t: Number(oi[f].t) || 0, roleLabel: OWNER_ROLE_LABEL[oi[f].role] || "BD" })));
      const ap = (await db.ref("hostApply/" + uid).once("value")).val() || {};
      out.applications = await Promise.all(Object.keys(ap).map(async (a2) => Object.assign({}, await haCard(a2), { t: ap[a2].t || 0 })));
    }
    if (owner || mem.exists()) out.target = await haTargetOf(uid, cfg);
    res.json(out);
  } catch (e) { console.error("[haMe]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/hostAgency/lookup", auth, async (req, res) => {
  try {
    if (!(await haOwner(req, res))) return;
    const u = await findUserByAny(req.body && req.body.to);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    res.json({ ok: true, user: await userBrief(u.uid) });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر البحث" }); }
});
app.post("/hostAgency/invite", auth, async (req, res) => {
  try {
    const a = await haOwner(req, res); if (!a) return;
    const cfg = await haConfig();
    const u = await findUserByAny(req.body && req.body.to);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    if (u.uid === req.uid) return res.status(400).json({ ok: false, error: "مينفعش تدعو نفسك" });
    if ((await db.ref("hostMembers/" + u.uid).once("value")).exists()) return res.status(400).json({ ok: false, error: "المضيف ده مرتبط بوكالة تانية بالفعل" });
    if ((await db.ref("hostAgencies/" + u.uid + "/active").once("value")).val() === true) return res.status(400).json({ ok: false, error: "المستخدم ده وكالة مضيفين" });
    const cnt = Object.keys((await db.ref("hostAgencyHosts/" + req.uid).once("value")).val() || {}).length + Object.keys((await db.ref("hostAgencyReq/" + req.uid).once("value")).val() || {}).length;
    if (cnt >= cfg.maxHosts) return res.status(400).json({ ok: false, error: "وصلت للحد الأقصى للمضيفين (" + cfg.maxHosts + ")" });
    const t = Date.now();
    await db.ref().update({ ["hostInvites/" + u.uid + "/" + req.uid]: { t }, ["hostAgencyReq/" + req.uid + "/" + u.uid]: { t, dir: "invite" } });
    await haSyncRole(u.uid);
    db.ref("systemMessages/" + u.uid + "/haInv_" + req.uid).set({ agency: req.uid, type: "hostInvite", title: "دعوة انضمام لوكالة 🏢", body: "وكالة \"" + (a.name || "") + "\" بتدعوك تنضم كمضيف. اقبل أو ارفض من هنا.", createdAt: t }).catch(() => {});
    pushToUser(u.uid, "دعوة انضمام لوكالة 🏢", "وكالة \"" + (a.name || "") + "\" بتدعوك تنضم كمضيف — افتح وكالتي في حسابك.");
    res.json({ ok: true, user: await userBrief(u.uid) });
  } catch (e) { console.error("[haInvite]", e); res.status(500).json({ ok: false, error: "تعذر إرسال الدعوة" }); }
});
/* يقفل أزرار (قبول/رفض) في إشعار الدعوة أو طلب الانضمام بعد ما يتحسم */
async function haMsgDone(uid, key, state) {
  const ref = db.ref("systemMessages/" + uid + "/" + key);
  if ((await ref.once("value")).exists()) await ref.update({ done: state });
}
async function haClean(ag, host, state) {
  await Promise.all([haMsgDone(host, "haInv_" + ag, state || "closed"), haMsgDone(ag, "haApp_" + host, state || "closed")]);
  await db.ref().update({ ["hostInvites/" + host + "/" + ag]: null, ["hostApply/" + host + "/" + ag]: null, ["hostAgencyReq/" + ag + "/" + host]: null });
  await haSyncRole(host);
}
app.post("/hostAgency/cancelInvite", auth, async (req, res) => {
  try {
    if (!(await haOwner(req, res))) return;
    const h = cleanKey(req.body && req.body.host);
    const wasApply = ((await db.ref("hostAgencyReq/" + req.uid + "/" + h + "/dir").once("value")).val()) === "apply";
    await haClean(req.uid, h, "rejected");
    if (wasApply) pushToUser(h, "طلب الانضمام", "الوكالة رفضت طلب انضمامك.");
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
/* انضمام مضيف لوكالة (مشترك بين قبول الدعوة وموافقة الوكيل على الطلب) */
async function haJoin(ag, host) {
  if ((await db.ref("hostAgencies/" + host + "/active").once("value")).val() === true) return "حساب المضيف ده وكالة مضيفين";
  const cfg = await haConfig();
  if (Object.keys((await db.ref("hostAgencyHosts/" + ag).once("value")).val() || {}).length >= cfg.maxHosts) return "الوكالة وصلت للحد الأقصى للمضيفين";
  let taken = false; const t = Date.now();
  const r = await db.ref("hostMembers/" + host).transaction((m) => { if (m !== null) { taken = true; return; } return { agency: ag, joinedAt: t }; });
  if (!r.committed || taken) return "المضيف مرتبط بوكالة بالفعل";
  const up = {};
  const [iv, ap] = await Promise.all([db.ref("hostInvites/" + host).once("value"), db.ref("hostApply/" + host).once("value")]);
  Object.keys(iv.val() || {}).concat(Object.keys(ap.val() || {})).forEach((a2) => { up["hostInvites/" + host + "/" + a2] = null; up["hostApply/" + host + "/" + a2] = null; up["hostAgencyReq/" + a2 + "/" + host] = null; });
  up["hostAgencyHosts/" + ag + "/" + host] = { joinedAt: t, diamonds: 0 };
  await db.ref().update(up);
  const others = Object.keys(iv.val() || {}).concat(Object.keys(ap.val() || {}), ag);
  await Promise.all([...new Set(others)].flatMap((a2) => [haMsgDone(host, "haInv_" + a2, a2 === ag ? "accepted" : "closed"), haMsgDone(a2, "haApp_" + host, a2 === ag ? "accepted" : "closed")])).catch((e) => console.error("[haMsgDone]", e));
  db.ref("hostAgencyLogs/" + ag).push({ type: "join", host, state: "طبيعي", t }).catch(() => {});
  await haSyncRole(host);
  return "";
}
app.post("/hostAgency/respond", auth, async (req, res) => {
  try {
    const ag = cleanKey(req.body && req.body.agency), accept = !!(req.body && req.body.accept);
    if (!(await db.ref("hostInvites/" + req.uid + "/" + ag).once("value")).exists()) return res.status(404).json({ ok: false, error: "الدعوة دي مش موجودة" });
    if (!accept) { await haClean(ag, req.uid, "rejected"); return res.json({ ok: true }); }
    const err = await haJoin(ag, req.uid);
    if (err) return res.status(400).json({ ok: false, error: err });
    pushToUser(ag, "مضيف جديد 🎉", "مضيف قبل دعوتك وانضم لوكالتك.");
    res.json({ ok: true });
  } catch (e) { console.error("[haRespond]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
/* الوكيل بيوافق على طلب انضمام من مضيف */
app.post("/hostAgency/approve", auth, async (req, res) => {
  try {
    if (!(await haOwner(req, res))) return;
    const h = cleanKey(req.body && req.body.host);
    if (!(await db.ref("hostAgencyReq/" + req.uid + "/" + h).once("value")).exists()) return res.status(404).json({ ok: false, error: "الطلب ده مش موجود" });
    const err = await haJoin(req.uid, h);
    if (err) return res.status(400).json({ ok: false, error: err });
    pushToUser(h, "تمت الموافقة 🎉", "الوكالة وافقت على طلب انضمامك كمضيف.");
    res.json({ ok: true });
  } catch (e) { console.error("[haApprove]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
/* إكمال بيانات الوكالة (أول ما صاحبها يفتح وكالتي) */
app.post("/hostAgency/setup", auth, async (req, res) => {
  try {
    const a = await haOwner(req, res); if (!a) return;
    const b = req.body || {}, name = String(b.name || "").trim().slice(0, 40), phone = String(b.phone || "").replace(/[\s\-()]/g, "");
    const country = String(b.country || "").toUpperCase(), countryName = String(b.countryName || "").trim().slice(0, 40);
    if (name.length < 2) return res.status(400).json({ ok: false, error: "اكتب اسم الوكالة" });
    if (!/^\+?\d{7,15}$/.test(phone)) return res.status(400).json({ ok: false, error: "رقم الهاتف غير صحيح" });
    if (!/^[A-Z]{2}$/.test(country) || country === "WW") return res.status(400).json({ ok: false, error: "اختر بلد الوكالة" });
    let photo = a.photo || "";
    if (b.photo) {
      const ph = String(b.photo);
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(ph) || ph.length > 300000) return res.status(400).json({ ok: false, error: "صورة الوكالة غير صالحة أو كبيرة" });
      photo = ph;
    }
    if (!photo) return res.status(400).json({ ok: false, error: "اختر صورة الوكالة" });
    await db.ref("hostAgencies/" + req.uid).update({ name, phone, country, countryName, photo, setupDone: true });
    res.json({ ok: true });
  } catch (e) { console.error("[haSetup]", e); res.status(500).json({ ok: false, error: "تعذر الحفظ" }); }
});
/* ===== 🏢 شروط الوكالة: صاحب الوكالة بيكتبها وبتظهر عند السوبر أدمن ===== */
app.post("/hostAgency/setTerms", auth, async (req, res) => {
  try {
    const a = await haOwner(req, res); if (!a) return;
    const b = req.body || {}, text = String(b.text || "").trim().slice(0, 600);
    const minTarget = Math.max(0, Math.min(1e9, Math.floor(Number(b.minTarget) || 0)));
    if (!text && !minTarget) return res.status(400).json({ ok: false, error: "اكتب الشروط أو حدد التارجت المطلوب" });
    await db.ref("hostAgencies/" + req.uid + "/terms").set({ text, minTarget, updatedAt: Date.now() });
    res.json({ ok: true });
  } catch (e) { console.error("[haSetTerms]", e); res.status(500).json({ ok: false, error: "تعذر الحفظ" }); }
});
/* ===== 🏢 فتح الوكالات: سوبر أدمن (مباشر) / BD (دعوة بموافقة المستخدم) + لوحة التحكم ===== */
async function haOpenOwner(uid, name, by, role) {
  const brief = await userBrief(uid), now = Date.now();
  await db.ref("hostAgencies/" + uid).transaction((a) => Object.assign({ balance: 0, totalIn: 0, totalOut: 0, pending: 0, createdAt: now }, a || {}, { active: true, name: name || (a && a.name) || brief.name || "وكالة", openedBy: by, openedByRole: role, openedAt: now }));
  let agencyId = Number((await db.ref("hostAgencies/" + uid + "/agencyId").once("value")).val()) || 0;
  if (!agencyId) { agencyId = await haNextId(); await db.ref().update({ ["hostAgencies/" + uid + "/agencyId"]: agencyId, ["hostAgencyIdx/" + agencyId]: uid }); }
  await haSyncRole(uid);
  return agencyId;
}
async function agRow(uid, a) {
  const mk = "m_" + haMonth(), hs = (await db.ref("hostAgencyHosts/" + uid).once("value")).val() || {}, ids = Object.keys(hs);
  let total = 0, month = 0; ids.forEach((h) => { total += Number(hs[h].diamonds) || 0; month += Number(hs[h][mk]) || 0; });
  const t = a.terms && typeof a.terms === "object" ? { text: String(a.terms.text || ""), minTarget: Number(a.terms.minTarget) || 0, updatedAt: Number(a.terms.updatedAt) || 0 } : null;
  const by = a.openedBy ? await userBrief(a.openedBy) : null;
  return Object.assign({}, await userBrief(uid), { uid, active: a.active === true, setupDone: a.setupDone === true, agencyId: Number(a.agencyId) || 0, agencyName: a.name || "", countryName: a.countryName || "", hosts: ids.length, targetTotal: total, targetMonth: month, totalIn: usd2(a.totalIn), totalOut: usd2(a.totalOut), balance: usd2(a.balance), pending: usd2(a.pending), terms: t, openedAt: Number(a.openedAt) || Number(a.createdAt) || 0, openedBy: a.openedBy || "", openedByRole: a.openedByRole || (a.openedBy ? "sa" : "admin"), openedByName: by ? by.name : "", openedBySid: by ? by.specialId : "" });
}
async function agDetail(uid) {
  const mk = "m_" + haMonth();
  const [hsS, ldS] = await Promise.all([db.ref("hostAgencyHosts/" + uid).once("value"), db.ref("hostAgencyLedger/" + uid).orderByChild("t").limitToLast(200).once("value")]);
  const hs = hsS.val() || {}, ld = Object.values(ldS.val() || {});
  const hosts = await Promise.all(Object.keys(hs).map(async (h) => Object.assign({}, await userBrief(h), { uid: h, joinedAt: Number(hs[h].joinedAt) || 0, diamonds: Number(hs[h].diamonds) || 0, month: Number(hs[h][mk]) || 0, leaveReq: (await db.ref("hostLeaveReq/" + h).once("value")).exists() })));
  hosts.sort((x, y) => y.month - x.month);
  const m0 = new Date(); m0.setUTCDate(1); m0.setUTCHours(0, 0, 0, 0);
  return { hosts, monthIn: usd2(ld.filter((l) => l.type === "income" && l.t >= m0.getTime()).reduce((n, l) => n + l.amount, 0)) };
}
const agSummary = (list) => { const act = list.filter((x) => x.active); return { agencies: act.length, hosts: act.reduce((n, x) => n + x.hosts, 0), income: usd2(act.reduce((n, x) => n + x.totalIn, 0)), targetMonth: act.reduce((n, x) => n + x.targetMonth, 0) }; };
async function agList(filter) {
  const all = (await db.ref("hostAgencies").once("value")).val() || {};
  const list = await Promise.all(Object.keys(all).filter((uid) => filter(all[uid] || {})).map((uid) => agRow(uid, all[uid] || {})));
  list.sort((x, y) => y.targetMonth - x.targetMonth);
  return list;
}
/* ===== عدّاد الوكالات: كل وكالة عليها openedBy (اللي فتحها). السوبر أدمن مسؤول عن اللي فتحها هو + فريق الـ BD بتاعه ===== */
const AG_Z = { active: 0, all: 0 };
async function agOpenedCounts() {
  const all = (await db.ref("hostAgencies").once("value")).val() || {}, c = {};
  Object.keys(all).forEach((u) => {
    const a = all[u] || {}; if (!a.openedBy) return;
    const o = c[a.openedBy] || (c[a.openedBy] = { active: 0, all: 0 });
    o.all++; if (a.active === true) o.active++;
  });
  return c;
}
/* فريق السوبر أدمن = كل BD تابع له (حتى لو شارة الـ BD خلصت، الوكالات اللي فتحها تفضل عليه) */
async function saTeamIds(sa) { return Object.keys((await db.ref("bdOwners").orderByChild("sa").equalTo(sa).once("value")).val() || {}); }
async function saStats(sa, counts) {
  counts = counts || await agOpenedCounts();
  const own = counts[sa] || AG_Z;
  const bds = await Promise.all((await saTeamIds(sa)).map(async (b) => { const k = counts[b] || AG_Z; return Object.assign(await userBrief(b), { uid: b, agencies: k.active, agenciesAll: k.all }); }));
  const tA = bds.reduce((n, x) => n + x.agencies, 0), tAll = bds.reduce((n, x) => n + x.agenciesAll, 0);
  return { own: own.active, ownAll: own.all, team: tA, teamAll: tAll, total: own.active + tA, totalAll: own.all + tAll, bds };
}
function bdOnly(req, res, next) {
  db.ref("bdBadges/" + req.uid).once("value").then((s) => bdActive(s.val()) ? next() : res.status(403).json({ ok: false, error: "لموظفي BD فقط" }))
    .catch(() => res.status(500).json({ ok: false, error: "تعذر التحقق من الصلاحية" }));
}
/* ---- دعوة فتح وكالة مضيفين (موحّدة): مدير عام / سوبر أدمن / BD ← المستخدم يقبل أو يرفض من رسائل النظام ---- */
const OWNER_ROLE_LABEL = { gm: "المدير العام", sa: "السوبر أدمن", bd: "موظف BD" };
async function haSendOwnerInvite(fromUid, role, toUid, opts) {
  opts = opts || {};
  const now = Date.now(), from = await userBrief(fromUid), label = OWNER_ROLE_LABEL[role] || "الإدارة";
  const rec = { t: now, role, name: String(opts.name || "").slice(0, 40) };
  if (opts.credit) { rec.credit = opts.credit; rec.creditRole = opts.creditRole || "bd"; }
  await db.ref().update({ ["hostOwnerInvites/" + toUid + "/" + fromUid]: rec, ["hostOwnerInvitesBy/" + fromUid + "/" + toUid]: now });
  await db.ref("systemMessages/" + toUid + "/haOwn_" + fromUid).set({ type: "agencyOwnerInvite", from: fromUid, role, title: "دعوة من " + label + " لفتح وكالة مضيفين 🏢",
    body: label + " " + (from.name || "") + (from.specialId ? " (ID: " + from.specialId + ")" : "") + " بعتلك دعوة لفتح وكالة مضيفين. تقبل الدعوة ولا ترفضها؟", createdAt: now }).catch(() => {});
  pushToUser(toUid, "دعوة من " + label + " لفتح وكالة مضيفين 🏢", "افتح رسائل النظام واقبل الدعوة أو ارفضها.");
}
async function haOwnerInviteExists(toUid, fromUid) { return (await db.ref("hostOwnerInvites/" + toUid + "/" + fromUid).once("value")).exists(); }
async function haOwnerInviteValid(from, role) {
  if (role === "gm") return isGmUid(from);
  if (role === "sa") return isSuperAdminUid(from);
  return bdActive((await db.ref("bdBadges/" + from).once("value")).val());
}
/* ---- سوبر أدمن ---- */
app.post("/superadmin/agencies", auth, superAdminOnly, async (req, res) => {
  try {
    const counts = await agOpenedCounts(), mine = new Set([req.uid].concat(await saTeamIds(req.uid)));
    const list = await agList((a) => mine.has(a.openedBy));
    res.json({ ok: true, agencies: list, summary: agSummary(list), month: haMonth(), stats: await saStats(req.uid, counts) });
  }
  catch (e) { console.error("[saAgencies]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/superadmin/agencyDetail", auth, superAdminOnly, async (req, res) => {
  try {
    const uid = cleanKey(req.body && req.body.uid);
    const ag = uid ? (await db.ref("hostAgencies/" + uid).once("value")).val() : null;
    if (!ag) return res.status(404).json({ ok: false, error: "الوكالة مش موجودة" });
    if (!(ag.openedBy === req.uid || (await saTeamIds(req.uid)).includes(ag.openedBy))) return res.status(403).json({ ok: false, error: "الوكالة دي مش من وكالاتك ولا من فريق الـ BD بتاعك" });
    res.json(Object.assign({ ok: true }, await agDetail(uid)));
  } catch (e) { console.error("[saAgencyDetail]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/superadmin/agencyOpen", auth, superAdminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const active = !(req.body && req.body.active === false), name = String((req.body && req.body.name) || "").trim().slice(0, 40);
    const was = (await db.ref("hostAgencies/" + u.uid + "/active").once("value")).val() === true;
    let agencyId = 0;
    const prev = (await db.ref("hostAgencies/" + u.uid).once("value")).val() || null, mine = new Set([req.uid].concat(await saTeamIds(req.uid)));
    if (!active && prev && !mine.has(prev.openedBy)) return res.status(403).json({ ok: false, error: "الوكالة دي مش من وكالاتك ولا من فريق الـ BD بتاعك" });
    if (active) {
      if (was) return res.status(400).json({ ok: false, error: "الوكالة مفعّلة بالفعل للمستخدم ده" });
      if ((await db.ref("hostMembers/" + u.uid).once("value")).exists()) return res.status(400).json({ ok: false, error: "المستخدم ده مضيف في وكالة تانية" });
      if (u.uid === req.uid) return res.status(400).json({ ok: false, error: "مينفعش تدعو نفسك" });
      if (await haOwnerInviteExists(u.uid, req.uid)) return res.status(400).json({ ok: false, error: "الدعوة اتبعتت للمستخدم ده قبل كده وبانتظار رده" });
      const keep = prev && prev.openedBy && prev.openedBy !== req.uid && mine.has(prev.openedBy); /* إعادة تفعيل وكالة BD في فريقه: النسبة تفضل للـ BD */
      await haSendOwnerInvite(req.uid, "sa", u.uid, { name, credit: keep ? prev.openedBy : "", creditRole: keep ? (prev.openedByRole || "bd") : "" });
      audit({ action: "saAgencyInvite", adminUid: req.uid, targetUid: u.uid });
      return res.json({ ok: true, uid: u.uid, active: true, invited: true, agencyId: 0 });
    } else {
      await db.ref("hostAgencies/" + u.uid + "/active").set(false); await haSyncRole(u.uid);
    }
    audit({ action: active ? "saAgencyOpen" : "saAgencyClose", adminUid: req.uid, targetUid: u.uid, note: "agencyId=" + agencyId });
    res.json({ ok: true, uid: u.uid, active, agencyId });
  } catch (e) { console.error("[saAgencyOpen]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
/* ---- BD: دعوة مستخدم لفتح وكالة + متابعة وكالاته ---- */
app.post("/bd/agencies", auth, bdOnly, async (req, res) => {
  try {
    const list = await agList((a) => a.openedBy === req.uid);
    const inv = (await db.ref("hostOwnerInvitesBy/" + req.uid).once("value")).val() || {};
    const pending = await Promise.all(Object.keys(inv).map(async (u) => Object.assign({}, await userBrief(u), { uid: u, t: Number(inv[u]) || 0 })));
    res.json({ ok: true, agencies: list, pending, summary: agSummary(list), month: haMonth(), stats: { opened: list.filter((x) => x.active).length, openedAll: list.length, pending: pending.length } });
  } catch (e) { console.error("[bdAgencies]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/bd/agencyDetail", auth, bdOnly, async (req, res) => {
  try {
    const uid = cleanKey(req.body && req.body.uid);
    if (!uid || (await db.ref("hostAgencies/" + uid + "/openedBy").once("value")).val() !== req.uid) return res.status(404).json({ ok: false, error: "الوكالة دي مش من وكالاتك" });
    res.json(Object.assign({ ok: true }, await agDetail(uid)));
  } catch (e) { console.error("[bdAgencyDetail]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/bd/agencyInvite", auth, bdOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    if (u.uid === req.uid) return res.status(400).json({ ok: false, error: "مينفعش تدعو نفسك" });
    if ((await db.ref("hostAgencies/" + u.uid + "/active").once("value")).val() === true) return res.status(400).json({ ok: false, error: "المستخدم ده عنده وكالة بالفعل" });
    if ((await db.ref("hostMembers/" + u.uid).once("value")).exists()) return res.status(400).json({ ok: false, error: "المستخدم ده مضيف في وكالة" });
    if (await haOwnerInviteExists(u.uid, req.uid)) return res.status(400).json({ ok: false, error: "الدعوة اتبعتت للمستخدم ده قبل كده وبانتظار رده" });
    await haSendOwnerInvite(req.uid, "bd", u.uid);
    audit({ action: "bdAgencyInvite", adminUid: req.uid, targetUid: u.uid });
    res.json({ ok: true, to: await userBrief(u.uid) });
  } catch (e) { console.error("[bdAgencyInvite]", e); res.status(500).json({ ok: false, error: "تعذر الإرسال" }); }
});
/* ---- المستخدم بيرد على دعوة فتح الوكالة ---- */
app.post("/hostAgency/respondOwner", auth, async (req, res) => {
  try {
    const from = cleanKey(req.body && req.body.from), accept = !!(req.body && req.body.accept);
    const inv = from ? (await db.ref("hostOwnerInvites/" + req.uid + "/" + from).once("value")).val() : null;
    if (!inv) return res.status(404).json({ ok: false, error: "الدعوة مش موجودة" });
    const role = OWNER_ROLE_LABEL[inv.role] ? inv.role : "bd";
    const closeMsg = (f, state) => db.ref("systemMessages/" + req.uid + "/haOwn_" + f).once("value").then((m) => m.exists() ? m.ref.update({ done: state }) : null).catch(() => {});
    const clear = async () => {
      const all = (await db.ref("hostOwnerInvites/" + req.uid).once("value")).val() || {}, up = { ["hostOwnerInvites/" + req.uid]: null };
      Object.keys(all).forEach((f) => { up["hostOwnerInvitesBy/" + f + "/" + req.uid] = null; });
      await db.ref().update(up);
      await Promise.all(Object.keys(all).filter((f) => f !== from).map((f) => closeMsg(f, "closed")));
    };
    if (!accept) {
      await db.ref().update({ ["hostOwnerInvites/" + req.uid + "/" + from]: null, ["hostOwnerInvitesBy/" + from + "/" + req.uid]: null });
      await closeMsg(from, "rejected");
      pushToUser(from, "تم رفض دعوتك", "المستخدم رفض دعوة فتح الوكالة.");
      return res.json({ ok: true });
    }
    if ((await db.ref("hostMembers/" + req.uid).once("value")).exists()) return res.status(400).json({ ok: false, error: "إنت مضيف في وكالة — اخرج منها الأول" });
    if (!(await haOwnerInviteValid(from, role))) { await clear(); await closeMsg(from, "closed"); return res.status(400).json({ ok: false, error: "الدعوة لم تعد صالحة" }); }
    if ((await db.ref("hostAgencies/" + req.uid + "/active").once("value")).val() !== true) await haOpenOwner(req.uid, inv.name || "", inv.credit || from, inv.credit ? (inv.creditRole || "bd") : role);
    await closeMsg(from, "accepted");
    await clear();
    pushToUser(from, "تم قبول دعوتك 🏢", "المستخدم قبل دعوة فتح الوكالة.");
    audit({ action: "hostOwnerAccept", adminUid: from, targetUid: req.uid, note: "role=" + role });
    res.json({ ok: true });
  } catch (e) { console.error("[respondOwner]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
/* ---- لوحة التحكم (الأدمن): كل الوكالات + طلبات الخروج + إخراج أي مضيف ---- */
app.post("/admin/hostAgencyOverview", auth, adminOnly, async (_req, res) => {
  try {
    const list = await agList(() => true);
    const lr = (await db.ref("hostLeaveReq").once("value")).val() || {};
    const leaves = await Promise.all(Object.keys(lr).map(async (h) => {
      const ag = (await db.ref("hostAgencies/" + lr[h].agency).once("value")).val() || {};
      return Object.assign({}, await userBrief(h), { uid: h, agency: lr[h].agency, agencyName: ag.name || "", t: Number(lr[h].t) || 0 });
    }));
    leaves.sort((x, y) => y.t - x.t);
    res.json({ ok: true, agencies: list, leaves, summary: agSummary(list), month: haMonth() });
  } catch (e) { console.error("[haOverview]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/admin/hostAgencyDetail", auth, adminOnly, async (req, res) => {
  try {
    const uid = cleanKey(req.body && req.body.uid);
    if (!uid || !(await db.ref("hostAgencies/" + uid).once("value")).exists()) return res.status(404).json({ ok: false, error: "الوكالة مش موجودة" });
    res.json(Object.assign({ ok: true }, await agDetail(uid)));
  } catch (e) { console.error("[haDetail]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/admin/hostLeaveSet", auth, adminOnly, async (req, res) => {
  try {
    const h = cleanKey(req.body && req.body.host), approve = !!(req.body && req.body.approve);
    if (!(await db.ref("hostLeaveReq/" + h).once("value")).exists()) return res.status(404).json({ ok: false, error: "مفيش طلب خروج للمضيف ده" });
    if (approve) {
      const m = (await db.ref("hostMembers/" + h).once("value")).val();
      if (m && m.agency) await haExit(m.agency, h, "خروج بموافقة الإدارة");
      await db.ref("hostLeaveReq/" + h).remove();
      pushToUser(h, "تمت الموافقة على خروجك", "تم خروجك من الوكالة بموافقة الإدارة.");
    } else {
      await db.ref("hostLeaveReq/" + h).remove();
      pushToUser(h, "تم رفض طلب الخروج", "الإدارة رفضت طلب خروجك من الوكالة.");
    }
    audit({ action: approve ? "hostLeaveApprove" : "hostLeaveReject", adminUid: req.uid, targetUid: h });
    res.json({ ok: true });
  } catch (e) { console.error("[hostLeaveSet]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
app.post("/admin/hostKick", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.host);
    if (!u) return res.status(404).json({ ok: false, error: "المضيف مش موجود" });
    const m = (await db.ref("hostMembers/" + u.uid).once("value")).val();
    if (!m || !m.agency) return res.status(400).json({ ok: false, error: "المستخدم ده مش مضيف في وكالة" });
    await haExit(m.agency, u.uid, "إزالة من الإدارة");
    pushToUser(u.uid, "تمت إزالتك من الوكالة", "الإدارة أزالتك من قائمة المضيفين.");
    audit({ action: "hostKick", adminUid: req.uid, targetUid: u.uid, note: "agency=" + m.agency });
    res.json({ ok: true });
  } catch (e) { console.error("[hostKick]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
/* كارت وكالة أي مستخدم (بيظهر في بروفايله جوه الغرفة) */
app.post("/hostAgency/card", auth, async (req, res) => {
  try {
    const target = cleanKey(req.body && req.body.user);
    if (!target) return res.json({ ok: true, agency: null });
    const isOwner = async (id) => (await db.ref("hostAgencies/" + id + "/active").once("value")).val() === true;
    const agencyOf = async (id) => (await db.ref("hostMembers/" + id + "/agency").once("value")).val();
    const ag = (await isOwner(target)) ? target : await agencyOf(target);
    const c = ag ? await haCard(ag) : null;
    if (!c || !c.ready) return res.json({ ok: true, agency: null });
    const canApply = !(await isOwner(req.uid)) && !(await agencyOf(req.uid));
    const applied = canApply && (await db.ref("hostApply/" + req.uid + "/" + ag).once("value")).exists();
    res.json({ ok: true, agency: { agencyId: c.agencyId, name: c.name, photo: c.photo, country: c.country }, canApply, applied });
  } catch (e) { console.error("[haCard]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
/* البحث عن وكالة بالـ ID (للمضيف) */
async function haByPublicId(v) {
  const id = Math.floor(Number(String(v || "").trim()));
  if (!(id >= 100)) return null;
  const uid = (await db.ref("hostAgencyIdx/" + id).once("value")).val();
  if (!uid) return null;
  const c = await haCard(uid); return c.ready ? c : null;
}
app.post("/hostAgency/find", auth, async (req, res) => {
  try {
    const c = await haByPublicId(req.body && req.body.id);
    if (!c) return res.status(404).json({ ok: false, error: "مفيش وكالة بالـ ID ده" });
    const pend = (await db.ref("hostApply/" + req.uid + "/" + c.uid).once("value")).exists();
    res.json({ ok: true, agency: c, applied: pend });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر البحث" }); }
});
app.post("/hostAgency/apply", auth, async (req, res) => {
  try {
    const c = await haByPublicId(req.body && req.body.id);
    if (!c) return res.status(404).json({ ok: false, error: "مفيش وكالة بالـ ID ده" });
    if (c.uid === req.uid) return res.status(400).json({ ok: false, error: "دي وكالتك" });
    if ((await db.ref("hostAgencies/" + req.uid + "/active").once("value")).val() === true) return res.status(400).json({ ok: false, error: "حسابك وكالة مضيفين" });
    if ((await db.ref("hostMembers/" + req.uid).once("value")).exists()) return res.status(400).json({ ok: false, error: "إنت مرتبط بوكالة بالفعل" });
    const cfg = await haConfig();
    if (c.hosts >= cfg.maxHosts) return res.status(400).json({ ok: false, error: "الوكالة وصلت للحد الأقصى للمضيفين" });
    const t = Date.now();
    const already = (await db.ref("hostApply/" + req.uid + "/" + c.uid).once("value")).exists();
    await db.ref().update({ ["hostApply/" + req.uid + "/" + c.uid]: { t }, ["hostAgencyReq/" + c.uid + "/" + req.uid]: { t, dir: "apply" } });
    if (!already) {
      const me = await userBrief(req.uid);
      await db.ref("systemMessages/" + c.uid + "/haApp_" + req.uid).set({ type: "hostApply", host: req.uid, title: "طلب انضمام لوكالتك 🏢", body: (me.name || "مستخدم") + " (ID: " + (me.specialId || "") + ") عايز ينضم لوكالتك.", createdAt: t });
    }
    if (!already) pushToUser(c.uid, "طلب انضمام جديد 🏢", "مضيف بيطلب الانضمام لوكالتك — راجع (مراجعة الطلبات).");
    res.json({ ok: true });
  } catch (e) { console.error("[haApply]", e); res.status(500).json({ ok: false, error: "تعذر إرسال الطلب" }); }
});
app.post("/hostAgency/cancelApply", auth, async (req, res) => {
  try { await haClean(cleanKey(req.body && req.body.agency), req.uid); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
async function haExit(ag, host, state) {
  await db.ref().update({ ["hostMembers/" + host]: null, ["hostAgencyHosts/" + ag + "/" + host]: null, ["hostLeaveReq/" + host]: null });
  await db.ref("hostAgencyLogs/" + ag).push({ type: "exit", host, state, t: Date.now() }).catch(() => {});
  await haSyncRole(host);
}
app.post("/hostAgency/removeHost", auth, async (req, res) => {
  try {
    if (!(await haOwner(req, res))) return;
    const h = cleanKey(req.body && req.body.host);
    if (!(await db.ref("hostAgencyHosts/" + req.uid + "/" + h).once("value")).exists()) return res.status(404).json({ ok: false, error: "المضيف ده مش في وكالتك" });
    await haExit(req.uid, h, "إزالة من الوكالة");
    pushToUser(h, "تمت إزالتك من الوكالة", "الوكالة أزالتك من قائمة المضيفين.");
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
app.post("/hostAgency/leave", auth, async (req, res) => {
  try {
    const m = (await db.ref("hostMembers/" + req.uid).once("value")).val();
    if (!m) return res.status(400).json({ ok: false, error: "مش مرتبط بوكالة" });
    await db.ref("hostLeaveReq/" + req.uid).set({ agency: m.agency, t: Date.now() });
    pushToUser(m.agency, "طلب خروج مضيف", "مضيف في وكالتك طلب الخروج، والطلب بانتظار موافقة الإدارة.");
    res.json({ ok: true, pending: true });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
app.post("/hostAgency/bind", auth, async (req, res) => {
  try {
    const a = await haOwner(req, res); if (!a) return;
    const cfg = await haConfig(), b = req.body || {}, mid = cleanKey(b.method);
    if (!cfg.methods.find((m) => m.id === mid)) return res.status(400).json({ ok: false, error: "طريقة سحب غير صالحة" });
    const account = String(b.account || "").trim().slice(0, 120), holder = String(b.holder || "").trim().slice(0, 80);
    const up = {};
    if (b.remove === true) up["hostAgencies/" + req.uid + "/payout/" + mid] = null;
    else { if (account.length < 4) return res.status(400).json({ ok: false, error: "اكتب بيانات الحساب صح" }); up["hostAgencies/" + req.uid + "/payout/" + mid] = { account, holder }; }
    if (b.makeDefault === true) up["hostAgencies/" + req.uid + "/defaultMethod"] = mid;
    await db.ref().update(up); res.json({ ok: true });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
async function haTake(uid, n) {
  let state = "ok";
  const r = await db.ref("hostAgencies/" + uid).transaction((a) => {
    state = "ok"; if (a === null) return null;
    if (!a.active) { state = "off"; return; }
    const bal = usd2(a.balance); if (bal < n) { state = "low"; return; }
    return Object.assign({}, a, { balance: usd2(bal - n) });
  });
  if (state === "off" || !r.snapshot.exists()) return { err: "حسابك مش وكالة مضيفين مفعّلة" };
  if (state === "low") return { err: "رصيد الوكالة مش كفاية" };
  if (!r.committed) return { err: "حاول تاني" };
  return { ok: true, after: usd2(r.snapshot.val().balance) };
}
const haGive = (uid, n) => db.ref("hostAgencies/" + uid).transaction((a) => a ? Object.assign({}, a, { balance: usd2((Number(a.balance) || 0) + n) }) : a).catch(() => {});
/* استبدال رصيد الوكالة ($) بعملات في محفظة صاحب الوكالة */
app.post("/hostAgency/exchange", auth, async (req, res) => {
  try {
    if (!(await haOwner(req, res))) return;
    const cfg = await haConfig(), n = usdOf(req.body && req.body.usd);
    if (!n) return res.status(400).json({ ok: false, error: "اكتب مبلغ صحيح" });
    const coins = Math.floor(n * cfg.rate); if (coins < 1) return res.status(400).json({ ok: false, error: "المبلغ صغير" });
    const t = await haTake(req.uid, n); if (!t.ok) return res.status(400).json({ ok: false, error: t.err });
    try { await db.ref("economy/wallets/" + req.uid).transaction((w) => patchWallet(w, { balance: readWallet(w).balance + coins })); }
    catch (e) { await haGive(req.uid, n); throw e; }
    haLedger(req.uid, "exchange", -n, t.after, "استبدال بـ " + nf(coins) + " عملة");
    db.ref("economy/transactions").push({ type: "host_agency_exchange", to: req.uid, amount: coins, usd: n, t: Date.now() }).catch(() => {});
    audit({ action: "hostAgencyExchange", adminUid: req.uid, targetUid: req.uid, delta: coins, note: "usd=" + n });
    res.json({ ok: true, coins, balance: t.after });
  } catch (e) { console.error("[haExchange]", e); res.status(500).json({ ok: false, error: "تعذر الاستبدال" }); }
});
/* المضيف أو الوكيل بيحوّل مستحقات التارجت لوكيل شحن (بالـ ID) */
/* قايمة وكلاء الشحن المفعّلين (يختار منها المضيف وكيل لتحويل التارجت) */
app.post("/hostAgency/agents", auth, async (_req, res) => {
  try {
    const all = (await db.ref("agents").once("value")).val() || {};
    const uids = Object.keys(all).filter((u) => all[u] && all[u].active === true);
    const list = await Promise.all(uids.map(async (uid) => Object.assign({}, await userBrief(uid), { badge: all[uid].badge || "seller" })));
    list.sort((a, b) => String(a.name).localeCompare(String(b.name), "ar"));
    res.json({ ok: true, agents: list.slice(0, 300) });
  } catch (e) { console.error("[haAgents]", e); res.status(500).json({ ok: false, error: "تعذر تحميل الوكلاء" }); }
});
app.post("/hostAgency/cashout", auth, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.agent);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const agRef = db.ref("agents/" + u.uid);
    if (((await agRef.once("value")).val() || {}).active !== true) return res.status(400).json({ ok: false, error: "المستخدم ده مش وكيل شحن مفعّل" });
    const cfg = await haConfig(), t = await haTargetOf(req.uid, cfg);
    const taken = [];
    for (const m of t.months) {
      if (!(m.due > 0)) continue;
      let amt = 0, take = 0;
      const ref = db.ref("hostTarget/" + req.uid + "/" + m.month);
      const r = await ref.transaction((c) => {
        const d = Math.max(Number(c && c.d) || 0, m.floor), paid = Number(c && c.paid) || 0;
        const x = haCalc(cfg, d, paid, c && c.used);
        amt = x.due; take = x.take;
        return { d, paid: usd2(paid + amt), used: x.used + take };
      });
      if (r.committed && amt > 0) taken.push({ ref, amt, take });
    }
    const usd = usd2(taken.reduce((s, x) => s + x.amt, 0)), coins = Math.floor(usd * cfg.rate);
    const undo = () => Promise.all(taken.map((x) => x.ref.transaction((c) => c ? Object.assign({}, c, { paid: usd2(Math.max(0, (Number(c.paid) || 0) - x.amt)), used: Math.max(0, (Number(c.used) || 0) - x.take) }) : c)));
    if (!(usd > 0) || coins < 1) { await undo(); return res.status(400).json({ ok: false, error: "لسه مفيش مبلغ متاح — اقفل التارجت الأول" }); }
    let credited = false;
    try {
      const r = await agRef.transaction((a) => a === null ? null : (a.active ? Object.assign({}, a, { balance: (Number(a.balance) || 0) + coins, totalIn: (Number(a.totalIn) || 0) + coins }) : undefined));
      credited = r.committed && r.snapshot.exists();
    } finally { if (!credited) await undo(); }
    if (!credited) return res.status(409).json({ ok: false, error: "تعذر التحويل، حاول تاني" });
    const me = await userBrief(req.uid), now = Date.now();
    const body = (me.name || "مستخدم") + " (ID: " + (me.specialId || "") + ") حوّلك $" + usd + " = " + nf(coins) + " عملة على رصيد وكالتك.";
    db.ref("agentLogs/" + u.uid).push({ type: "fund", amount: coins, by: "hostCashout", from: req.uid, fromName: me.name || "", fromSid: me.specialId || "", usd, t: now }).catch(() => {});
    db.ref("systemMessages/" + u.uid).push({ type: "topup", title: "استلمت تحويل تارجت 💵", body, createdAt: now }).catch(() => {});
    db.ref("economy/transactions").push({ type: "host_cashout", from: req.uid, to: u.uid, amount: coins, usd, t: now }).catch(() => {});
    pushToUser(u.uid, "استلمت تحويل تارجت 💵", body);
    audit({ action: "hostCashout", adminUid: req.uid, targetUid: u.uid, delta: coins, note: "usd=" + usd });
    res.json({ ok: true, usd, coins });
  } catch (e) { console.error("[haCashout]", e); res.status(500).json({ ok: false, error: "تعذر التحويل" }); }
});
/* سحب إلى حساب وكيل العملات: بيتحول لرصيد وكيل الشحن بنفس سعر الاستبدال */
app.post("/hostAgency/toAgent", auth, async (req, res) => {
  try {
    if (!(await haOwner(req, res))) return;
    const ag = (await db.ref("agents/" + req.uid).once("value")).val();
    if (!ag || !ag.active) return res.status(400).json({ ok: false, error: "حسابك مش وكيل شحن مفعّل" });
    const cfg = await haConfig(), n = usdOf(req.body && req.body.usd), coins = Math.floor(n * cfg.rate);
    if (!n || coins < 1) return res.status(400).json({ ok: false, error: "اكتب مبلغ صحيح" });
    const t = await haTake(req.uid, n); if (!t.ok) return res.status(400).json({ ok: false, error: t.err });
    try { await db.ref("agents/" + req.uid).transaction((a) => a ? Object.assign({}, a, { balance: (Number(a.balance) || 0) + coins, totalIn: (Number(a.totalIn) || 0) + coins }) : a); }
    catch (e) { await haGive(req.uid, n); throw e; }
    haLedger(req.uid, "toAgent", -n, t.after, "تحويل لحساب وكيل العملات (" + nf(coins) + ")");
    db.ref("agentLogs/" + req.uid).push({ type: "fund", amount: coins, by: "hostAgency", t: Date.now() }).catch(() => {});
    res.json({ ok: true, coins, balance: t.after });
  } catch (e) { console.error("[haToAgent]", e); res.status(500).json({ ok: false, error: "تعذر التحويل" }); }
});
app.post("/hostAgency/withdraw", auth, async (req, res) => {
  try {
    const a = await haOwner(req, res); if (!a) return;
    const cfg = await haConfig(), b = req.body || {}, n = usdOf(b.usd), mid = cleanKey(b.method || a.defaultMethod);
    const pay = a.payout && a.payout[mid], m = cfg.methods.find((x) => x.id === mid);
    if (!m || !pay) return res.status(400).json({ ok: false, error: "اربط طريقة السحب الأول" });
    if (!n || n < cfg.minWithdraw) return res.status(400).json({ ok: false, error: "أقل مبلغ سحب $" + cfg.minWithdraw });
    const t = await haTake(req.uid, n); if (!t.ok) return res.status(400).json({ ok: false, error: t.err });
    await db.ref("hostAgencies/" + req.uid + "/pending").transaction((p) => usd2((Number(p) || 0) + n));
    await db.ref("hostWithdrawals").push({ agency: req.uid, amount: n, method: m.name, account: pay.account, holder: pay.holder || "", status: "pending", t: Date.now() });
    haLedger(req.uid, "withdraw", -n, t.after, "طلب سحب على " + m.name);
    res.json({ ok: true, balance: t.after });
  } catch (e) { console.error("[haWithdraw]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ السحب" }); }
});

/* ===================== 🛡️ السوبر أدمن + فريق BD =====================
   superAdmins/{uid}=true + users/{uid}/isSuperAdmin      (الأدمن بيعيّنه)
   superAdminStock/{sa}/frames|entrances/{id} = عنصر + days  (الأدمن بيبعته لرصيد السوبر أدمن ويحدد مدة الصلاحية بالأيام، 0 = دائم)
   superAdminGrants/{id} = سجل كل إرسال من سوبر أدمن لمستخدم (عشان الأدمن يسحبه)
   bdBadges/{uid}=true + users/{uid}/isBD + bdOwners/{uid}={sa,t}   (BD تابع لسوبر أدمن واحد)
   كله بيكتبه السيرفر فقط. */
/* صاحب المتجر: سوبر أدمن أو BD شارته لسه شغالة */
async function canStore(uid) { return (await isSuperAdminUid(uid)) || bdActive((await db.ref("bdBadges/" + uid).once("value")).val()); }
function storeOnly(req, res, next) {
  canStore(req.uid).then((ok) => ok ? next() : res.status(403).json({ ok: false, error: "للسوبر أدمن و BD فقط" }))
    .catch(() => res.status(500).json({ ok: false, error: "تعذر التحقق من الصلاحية" }));
}
/* المتجر الموحد: superAdminStock/_shared — كل سوبر أدمن بيشوفه أول ما يتعيّن */
const SHARED = "_shared";
async function storeOf(uid) {
  const own = (await db.ref("superAdminStock/" + uid).once("value")).val() || {};
  if (!(await isSuperAdminUid(uid))) return own;
  const all = (await db.ref("superAdminStock/" + SHARED).once("value")).val() || {};
  const mark = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, Object.assign({}, v, { shared: true })]));
  return { frames: Object.assign({}, own.frames, mark(all.frames)), entrances: Object.assign({}, own.entrances, mark(all.entrances)) };
}
async function superAdminIds() {
  const sas = (await db.ref("superAdmins").once("value")).val() || {};
  return Object.keys(sas).filter((id) => sas[id] === true);
}
const saDays = (v) => Math.max(0, Math.min(36500, Number(v) || 0));
const saExpiry = (days) => (Number(days) > 0 ? Date.now() + Math.round(Number(days) * 86400000) : 0);
const SA_KIND = { frame: { stock: "frames", catalog: "profileFrames/catalog/", own: "/profileFrames/", active: "activeProfileFrame", label: "إطار" },
                  entrance: { stock: "entrances", catalog: "app_settings/entrances/", own: "/entrances/", active: "activeEntrance", label: "دخولية" } };
const stockList = (o) => Object.keys(o || {}).map((k) => o[k]).filter(Boolean).sort((x, y) => (y.addedAt || 0) - (x.addedAt || 0));
/* شارة + إطار BD: مدتهم 15 يوم من وقت التفعيل. القيمة true = شارة قديمة من غير مدة */
const BD_DAYS = 15;
const BD_FRAME = { id: "bdframe", name: "إطار BD", imageUrl: "https://res.cloudinary.com/plxoihz0/image/upload/v1797395709/file_000000000c988210878a8b1401d53ec0.gif" };
const bdActive = (v) => v === true || Number(v) > Date.now();
async function activeBdOwners(own) {
  const b = (await db.ref("bdBadges").once("value")).val() || {};
  return Object.fromEntries(Object.entries(own || {}).filter(([uid]) => bdActive(b[uid])));
}
async function revokeBdFrame(uid) {
  await revokeGrantFromUser({ to: uid, type: "frame", itemId: BD_FRAME.id });
  const ref = db.ref("superAdminGrants/bd_" + uid);
  if ((await ref.once("value")).exists()) await ref.update({ revoked: true, revokedAt: Date.now() });
}
async function isSuperAdminUid(uid) { return (await db.ref("superAdmins/" + uid).once("value")).val() === true; }
/* يسحب عنصر منحه سوبر أدمن من حساب المستخدم (فقط لو لسه مصدره السوبر أدمن) */
async function revokeGrantFromUser(g) {
  const k = SA_KIND[g.type]; if (!k) return false;
  const ref = db.ref("users/" + g.to + k.own + g.itemId);
  const cur = (await ref.once("value")).val();
  if (!cur || cur.source !== "superadmin") return false;
  await ref.remove();
  const a = (await db.ref("publicProfiles/" + g.to + "/" + k.active).once("value")).val();
  if (a && a.id === g.itemId) { await db.ref("publicProfiles/" + g.to + "/" + k.active).remove(); await db.ref("users/" + g.to + "/" + k.active).remove(); }
  return true;
}

app.post("/admin/superAdminSet", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const active = !(req.body && req.body.active === false);
    await db.ref("superAdmins/" + u.uid).set(active ? true : null);
    await db.ref("users/" + u.uid + "/isSuperAdmin").set(active);
    await syncRoleBadges(u.uid);
    audit({ action: active ? "superAdminOn" : "superAdminOff", adminUid: req.uid, targetUid: u.uid });
    res.json({ ok: true, uid: u.uid, active });
  } catch (e) { console.error("[superAdminSet]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
/* لوحة المدير: كل السوبر أدمن + أعداد الرصيد والفريق */
app.post("/admin/superAdminList", auth, adminOnly, async (_req, res) => {
  try {
    const all = (await db.ref("superAdmins").once("value")).val() || {};
    const owners = await activeBdOwners((await db.ref("bdOwners").once("value")).val());
    const rawOwners = (await db.ref("bdOwners").once("value")).val() || {}, cnt = await agOpenedCounts();
    const list = await Promise.all(Object.keys(all).filter((k) => all[k] === true).map(async (uid) => {
      const st = await storeOf(uid), tm = Object.keys(rawOwners).filter((b) => rawOwners[b] && rawOwners[b].sa === uid);
      const own = (cnt[uid] || AG_Z).active, tAg = tm.reduce((n, b) => n + (cnt[b] || AG_Z).active, 0);
      return Object.assign(await userBrief(uid), {
        frames: Object.keys(st.frames || {}).length, entrances: Object.keys(st.entrances || {}).length,
        bd: Object.keys(owners).filter((b) => owners[b] && owners[b].sa === uid).length, agencies: own, teamAgencies: tAg, agenciesTotal: own + tAg });
    }));
    res.json({ ok: true, superAdmins: list });
  } catch (e) { console.error("[superAdminList]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
/* تفاصيل سوبر أدمن واحد: الرصيد + فريق BD + سجل الإرسال */
app.post("/admin/superAdminDetail", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u || !(await canStore(u.uid))) return res.status(404).json({ ok: false, error: "ده مش سوبر أدمن ولا BD" });
    const st = await storeOf(u.uid);
    const own = await activeBdOwners((await db.ref("bdOwners").orderByChild("sa").equalTo(u.uid).once("value")).val());
    const cnt = await agOpenedCounts();
    const team = await Promise.all(Object.keys(own).map(async (b) => Object.assign(await userBrief(b), { t: own[b].t || 0, agencies: (cnt[b] || AG_Z).active })));
    const gs = (await db.ref("superAdminGrants").orderByChild("sa").equalTo(u.uid).limitToLast(150).once("value")).val() || {};
    const grants = Object.keys(gs).map((id) => Object.assign({ id }, gs[id])).sort((x, y) => (y.t || 0) - (x.t || 0));
    res.json({ ok: true, agStats: await saStats(u.uid, cnt), sa: await userBrief(u.uid), frames: stockList(st.frames).map((x) => x.shared ? Object.assign(x, { name: x.name + " 🌐" }) : x), entrances: stockList(st.entrances).map((x) => x.shared ? Object.assign(x, { name: x.name + " 🌐" }) : x), team, grants });
  } catch (e) { console.error("[superAdminDetail]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
/* الأدمن يبعت إطار/دخولية لرصيد السوبر أدمن ويحدد مدة الصلاحية (أيام، 0 = دائم) */
app.post("/admin/superAdminStockSet", auth, adminOnly, async (req, res) => {
  try {
    /* all = لكل السوبر أدمن المتعينين */
    const all = !!(req.body && req.body.all);
    let u = null, targets = [];
    if (all) {
      targets = [SHARED];
    } else {
      u = await findUserByAny(req.body && req.body.user);
      if (!u || !(await canStore(u.uid))) return res.status(404).json({ ok: false, error: "ده مش سوبر أدمن ولا BD" });
      targets = [u.uid];
    }
    const k = SA_KIND[String(req.body && req.body.type)]; if (!k) return res.status(400).json({ ok: false, error: "النوع غير صحيح" });
    const b = req.body || {}, link = String(b.imageUrl || "").trim(), soundUrl = String(b.soundUrl || "").trim();
    const badUrl = (x) => !/^https:\/\/\S+$/i.test(x) || x.length > 600;
    if (link && (badUrl(link) || (soundUrl && badUrl(soundUrl)))) return res.status(400).json({ ok: false, error: "الرابط لازم يبدأ بـ https" });
    /* من رابط مباشر: نفس الرابط = نفس العنصر */
    const itemId = link ? "lk_" + crypto.createHash("sha1").update(link).digest("hex").slice(0, 16) : cleanKey(String(b.itemId || ""));
    const c = link ? { name: String(b.name || "").trim().slice(0, 40), imageUrl: link, soundUrl } : (itemId ? (await db.ref(k.catalog + itemId).once("value")).val() : null);
    if (!c || !c.imageUrl) return res.status(404).json({ ok: false, error: "العنصر مش موجود في المكتبة" });
    const item = { id: itemId, name: String(c.name || k.label), imageUrl: String(c.imageUrl), days: saDays(req.body && req.body.days), addedAt: Date.now() };
    if (k.stock === "entrances") { item.soundUrl = String(c.soundUrl || ""); item.durationSec = Math.min(10, Math.max(3, Math.round(Number(c.durationSec) || 5))); }
    await Promise.all(targets.map((id) => db.ref("superAdminStock/" + id + "/" + k.stock + "/" + itemId).set(item)));
    if (all) await Promise.all((await superAdminIds()).map((id) => db.ref("superAdminStock/" + id + "/" + k.stock + "/" + itemId).remove()));
    audit({ action: "superAdminStockSet", adminUid: req.uid, targetUid: u ? u.uid : "all", note: k.label + " " + item.name + " — " + (item.days ? item.days + " يوم" : "دائم") });
    res.json({ ok: true });
  } catch (e) { console.error("[saStockSet]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
app.post("/admin/superAdminStockRemove", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const k = SA_KIND[String(req.body && req.body.type)]; if (!k) return res.status(400).json({ ok: false, error: "النوع غير صحيح" });
    const itemId = cleanKey(String((req.body && req.body.itemId) || ""));
    await db.ref("superAdminStock/" + u.uid + "/" + k.stock + "/" + itemId).remove();
    if (await isSuperAdminUid(u.uid)) await db.ref("superAdminStock/" + SHARED + "/" + k.stock + "/" + itemId).remove();
    audit({ action: "superAdminStockRemove", adminUid: req.uid, targetUid: u.uid, note: k.label + " " + itemId });
    res.json({ ok: true });
  } catch (e) { console.error("[saStockRemove]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
/* ينقل اللي في متاجر السوبر أدمن الحاليين للمتجر الموحد */
app.post("/admin/superAdminStockMerge", auth, adminOnly, async (req, res) => {
  try {
    let count = 0;
    for (const id of await superAdminIds()) {
      const st = (await db.ref("superAdminStock/" + id).once("value")).val() || {};
      for (const k of Object.values(SA_KIND)) {
        for (const [itemId, item] of Object.entries(st[k.stock] || {})) {
          const ref = db.ref("superAdminStock/" + SHARED + "/" + k.stock + "/" + itemId);
          const cur = (await ref.once("value")).val();
          if (!cur) count++;
          if (!cur || (item.addedAt || 0) > (cur.addedAt || 0)) await ref.set(item);
          await db.ref("superAdminStock/" + id + "/" + k.stock + "/" + itemId).remove();
        }
      }
    }
    audit({ action: "superAdminStockMerge", adminUid: req.uid, note: String(count) });
    res.json({ ok: true, count });
  } catch (e) { console.error("[saStockMerge]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
/* كل الإطارات/الدخوليات اللي اتبعتت من لوحة (gm مدير عام | sa سوبر أدمن | bd موظف BD) — الأدمن يسحبها من المستخدم */
app.post("/admin/staffGrants", auth, adminOnly, async (req, res) => {
  try {
    const role = ["gm", "sa", "bd"].includes(req.body && req.body.role) ? req.body.role : "sa";
    const all = (await db.ref("superAdminGrants").orderByChild("t").limitToLast(400).once("value")).val() || {};
    const roleOf = (id, g) => id.indexOf("bd_") === 0 ? "bd" : (g.gm === true ? "gm" : "sa");
    const ids = Object.keys(all).filter((id) => all[id] && roleOf(id, all[id]) === role).sort((x, y) => (all[y].t || 0) - (all[x].t || 0)).slice(0, 120);
    const grants = await Promise.all(ids.map(async (id) => { const g = all[id]; return Object.assign({ id }, g, { toUser: await userBrief(g.to), byUser: g.sa ? await userBrief(g.sa) : null }); }));
    res.json({ ok: true, role, grants });
  } catch (e) { console.error("[staffGrants]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
/* سحب إطار/دخولية أرسلها سوبر أدمن / مدير عام / BD من حساب المستخدم */
app.post("/admin/superAdminRevoke", auth, adminOnly, async (req, res) => {
  try {
    const id = cleanKey(String((req.body && req.body.grantId) || ""));
    const ref = db.ref("superAdminGrants/" + id), g = id ? (await ref.once("value")).val() : null;
    if (!g) return res.status(404).json({ ok: false, error: "السجل مش موجود" });
    if (g.revoked) return res.status(409).json({ ok: false, error: "اتسحب قبل كده" });
    const removed = await revokeGrantFromUser(g);
    await ref.update({ revoked: true, revokedAt: Date.now() });
    audit({ action: "superAdminRevoke", adminUid: req.uid, targetUid: g.to, note: g.name });
    res.json({ ok: true, removed });
  } catch (e) { console.error("[saRevoke]", e); res.status(500).json({ ok: false, error: "تعذر السحب" }); }
});
/* لوحة BD: كل الـ BD وتبع أنهي سوبر أدمن */
app.post("/admin/bdList", auth, adminOnly, async (_req, res) => {
  try {
    const own = await activeBdOwners((await db.ref("bdOwners").once("value")).val());
    const cnt = await agOpenedCounts();
    const list = await Promise.all(Object.keys(own).map(async (b) => Object.assign(await userBrief(b), { t: own[b].t || 0, sa: await userBrief(own[b].sa), agencies: (cnt[b] || AG_Z).active, agenciesAll: (cnt[b] || AG_Z).all })));
    res.json({ ok: true, bds: list });
  } catch (e) { console.error("[bdList]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/admin/bdRemove", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    await db.ref("bdBadges/" + u.uid).set(null); await db.ref("bdOwners/" + u.uid).set(null); await db.ref("users/" + u.uid + "/isBD").set(false);
    await revokeBdFrame(u.uid);
    audit({ action: "bdRemove", adminUid: req.uid, targetUid: u.uid });
    res.json({ ok: true });
  } catch (e) { console.error("[bdRemove]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});

/* ---- جانب السوبر أدمن: يبعت من رصيده بس ---- */
app.post("/superadmin/me", auth, storeOnly, async (req, res) => {
  try {
    const st = await storeOf(req.uid);
    const own = await activeBdOwners((await db.ref("bdOwners").orderByChild("sa").equalTo(req.uid).once("value")).val());
    const cnt = await agOpenedCounts();
    const team = await Promise.all(Object.keys(own).map(async (b) => Object.assign(await userBrief(b), { agencies: (cnt[b] || AG_Z).active })));
    res.json({ ok: true, frames: stockList(st.frames), entrances: stockList(st.entrances), team, bdFrame: BD_FRAME, bdDays: BD_DAYS, myAgencies: (cnt[req.uid] || AG_Z).active, agStats: await saStats(req.uid, cnt) });
  } catch (e) { console.error("[superadminMe]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/superadmin/lookup", auth, storeOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.to);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const bd = bdActive((await db.ref("bdBadges/" + u.uid).once("value")).val());
    res.json({ ok: true, user: Object.assign(await userBrief(u.uid), { bd }) });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر البحث" }); }
});
async function superSend(req, res, type) {
  try {
    const k = SA_KIND[type];
    const u = await findUserByAny(req.body && req.body.to);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const itemId = cleanKey(String((req.body && (req.body.itemId || req.body.frameId || req.body.entranceId)) || ""));
    const it = itemId ? ((await storeOf(req.uid))[k.stock] || {})[itemId] : null;
    if (!it || !it.imageUrl) return res.status(404).json({ ok: false, error: "العنصر ده مش في رصيدك" });
    const expiresAt = saExpiry(it.days), now = Date.now();
    const item = { id: itemId, name: String(it.name || k.label), imageUrl: String(it.imageUrl) };
    if (type === "entrance") { item.soundUrl = String(it.soundUrl || ""); item.durationSec = Number(it.durationSec) || 5; }
    await db.ref("users/" + u.uid + k.own + itemId).set(Object.assign({ grantedAt: now, expiresAt, source: "superadmin", by: req.uid }, item));
    const act = Object.assign({ expiresAt }, item);
    await db.ref("publicProfiles/" + u.uid + "/" + k.active).set(act);
    await db.ref("users/" + u.uid + "/" + k.active).set(act);
    await db.ref("superAdminGrants").push({ sa: req.uid, to: u.uid, type, itemId, name: item.name, expiresAt, t: now });
    audit({ action: type === "frame" ? "superAdminSendFrame" : "superAdminSendEntrance", adminUid: req.uid, targetUid: u.uid, note: item.name });
    res.json({ ok: true, to: await userBrief(u.uid), name: item.name });
  } catch (e) { console.error("[superSend]", type, e); res.status(500).json({ ok: false, error: "تعذر الإرسال" }); }
}
app.post("/superadmin/sendFrame", auth, storeOnly, (req, res) => superSend(req, res, "frame"));
app.post("/superadmin/sendEntrance", auth, storeOnly, (req, res) => superSend(req, res, "entrance"));
/* تفعيل / إلغاء BD — الـ BD بيتبع السوبر أدمن اللي فعّله (فريقه) */
app.post("/superadmin/setBD", auth, superAdminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.to);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const active = !(req.body && req.body.active === false);
    const owner = (await db.ref("bdOwners/" + u.uid).once("value")).val();
    if (owner && owner.sa !== req.uid && bdActive((await db.ref("bdBadges/" + u.uid).once("value")).val())) return res.status(403).json({ ok: false, error: "ده BD تابع لسوبر أدمن تاني" });
    if (active) {
      const now = Date.now(), expiresAt = saExpiry(BD_DAYS), k = SA_KIND.frame;
      await db.ref("bdOwners/" + u.uid).set({ sa: req.uid, t: now });
      await db.ref("bdBadges/" + u.uid).set(expiresAt);
      await db.ref("users/" + u.uid + k.own + BD_FRAME.id).set(Object.assign({ grantedAt: now, expiresAt, source: "superadmin", by: req.uid }, BD_FRAME));
      const act = Object.assign({ expiresAt }, BD_FRAME);
      await db.ref("publicProfiles/" + u.uid + "/" + k.active).set(act);
      await db.ref("users/" + u.uid + "/" + k.active).set(act);
      await db.ref("superAdminGrants/bd_" + u.uid).set({ sa: req.uid, to: u.uid, type: "frame", itemId: BD_FRAME.id, name: BD_FRAME.name, expiresAt, t: now });
    } else {
      await db.ref("bdOwners/" + u.uid).set(null); await db.ref("bdBadges/" + u.uid).set(null);
      await revokeBdFrame(u.uid);
    }
    await db.ref("users/" + u.uid + "/isBD").set(active);
    audit({ action: active ? "superAdminBdOn" : "superAdminBdOff", adminUid: req.uid, targetUid: u.uid });
    res.json({ ok: true, to: await userBrief(u.uid), active });
  } catch (e) { console.error("[superSetBD]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});

/* =====================================================================
   🏛️ المدير العام (General Manager) — مسؤول عن التطبيق
   generalManagers/{uid}=true + users/{uid}/isGM + gmBadges/{uid}=true   (المالك بيعيّنه من لوحة التحكم ← 🏛️ المدير العام)
   gmRequests/{id} = { kind: "agent"|"hostAgency", target, badge?, name?, by, status: pending|approved|rejected|cancelled, t, decidedAt?, decidedBy?, coins?, reason? }
   gmPending/{kind}_{target} = id   (يمنع طلبين معلّقين لنفس المستخدم)    gmUserRequests/{gm}/{id} = t
   - المدير العام: يبعت إطار/دخولية من مكتبة التطبيق بالـ ID (بمدة اختيارية)، ويطلب فتح وكالة مضيفين أو وكالة شحن.
   - الطلب مبيتنفذش إلا لما المالك يوافق عليه من لوحة التحكم، والمالك هو اللي بينزّل العملات للوكيل وقت الموافقة.
   - المالك كمان بيعيّن سوبر أدمن (admin/superAdminSet) وBD تحت أي سوبر أدمن (admin/bdSet).
   ===================================================================== */
async function isGmUid(uid) { return (await db.ref("generalManagers/" + uid).once("value")).val() === true; }
function gmOnly(req, res, next) {
  isGmUid(req.uid).then((ok) => ok ? next() : res.status(403).json({ ok: false, error: "للمدير العام فقط" }))
    .catch(() => res.status(500).json({ ok: false, error: "تعذر التحقق من الصلاحية" }));
}
const GM_KINDS = { agent: "وكالة شحن", hostAgency: "وكالة مضيفين" };
const gmClean = (s, n) => String(s == null ? "" : s).trim().slice(0, n);

app.post("/admin/gmSet", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const active = !(req.body && req.body.active === false);
    await db.ref().update({ ["generalManagers/" + u.uid]: active ? true : null, ["users/" + u.uid + "/isGM"]: active, ["gmBadges/" + u.uid]: active ? true : null });
    if (active) pushToUser(u.uid, "تم تعيينك مدير عام 🏛️", "افتح حسابك ← لوحة المدير العام.");
    audit({ action: active ? "gmOn" : "gmOff", adminUid: req.uid, targetUid: u.uid });
    res.json({ ok: true, uid: u.uid, active });
  } catch (e) { console.error("[gmSet]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
app.post("/admin/gmList", auth, adminOnly, async (_req, res) => {
  try {
    const all = (await db.ref("generalManagers").once("value")).val() || {};
    const rs = Object.values((await db.ref("gmRequests").orderByChild("t").limitToLast(500).once("value")).val() || {});
    const list = await Promise.all(Object.keys(all).filter((k) => all[k] === true).map(async (uid) => {
      const mine = rs.filter((r) => r && r.by === uid);
      return Object.assign(await userBrief(uid), { pending: mine.filter((r) => r.status === "pending").length, approved: mine.filter((r) => r.status === "approved").length, rejected: mine.filter((r) => r.status === "rejected").length });
    }));
    res.json({ ok: true, gms: list });
  } catch (e) { console.error("[gmList]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/admin/gmRequests", auth, adminOnly, async (_req, res) => {
  try {
    const all = (await db.ref("gmRequests").orderByChild("t").limitToLast(200).once("value")).val() || {};
    const rows = await Promise.all(Object.keys(all).map(async (id) => {
      const r = all[id] || {};
      return Object.assign({ id }, r, { target: await userBrief(r.target), gm: await userBrief(r.by) });
    }));
    rows.sort((a, b) => (b.t || 0) - (a.t || 0));
    res.json({ ok: true, pending: rows.filter((r) => r.status === "pending"), done: rows.filter((r) => r.status !== "pending" && r.status !== "processing").slice(0, 60), badges: AGENT_BADGES });
  } catch (e) { console.error("[gmRequests]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
/* موافقة / رفض طلب المدير العام — عند الموافقة على وكالة شحن بتقدر تنزّل ليها عملات (coins) */
app.post("/admin/gmDecide", auth, adminOnly, async (req, res) => {
  const id = cleanKey(req.body && req.body.id), approve = !!(req.body && req.body.approve), reason = gmClean(req.body && req.body.reason, 140);
  if (!id) return res.status(400).json({ ok: false, error: "الطلب غير صحيح" });
  const ref = db.ref("gmRequests/" + id);
  try {
    const tr = await ref.transaction((cur) => (!cur || cur.status !== "pending") ? undefined : Object.assign({}, cur, { status: "processing" }));
    if (!tr.committed) return res.status(409).json({ ok: false, error: "الطلب مش موجود أو اتراجع عليه قبل كده" });
    const r = tr.snapshot.val(), now = Date.now(), label = GM_KINDS[r.kind] || "وكالة";
    const release = () => db.ref("gmPending/" + r.kind + "_" + r.target).remove().catch(() => {});
    if (!approve) {
      await ref.update({ status: "rejected", decidedAt: now, decidedBy: req.uid, reason });
      await release();
      pushToUser(r.by, "تم رفض طلب " + label, reason || "المالك رفض الطلب.");
      audit({ action: "gmReject", adminUid: req.uid, targetUid: r.target, note: label + (reason ? " — " + reason : "") });
      return res.json({ ok: true, status: "rejected" });
    }
    let coins = 0, agencyId = 0;
    try {
      if (r.kind === "agent") {
        const badge = AGENT_BADGES.includes(r.badge) ? r.badge : "seller";
        await db.ref("agents/" + r.target).transaction((a) => Object.assign({ balance: 0, totalIn: 0, totalOut: 0, createdAt: now }, a || {}, { active: true, badge }));
        await db.ref("users/" + r.target + "/isAgent").set(true);
        await db.ref("agentBadges/" + r.target).set(badge);
        coins = amountOf(req.body && req.body.coins);
        if (coins) {
          await db.ref("agents/" + r.target).transaction((a) => a === null ? null : Object.assign({}, a, { balance: Math.max(0, Number(a.balance) || 0) + coins, totalIn: (Number(a.totalIn) || 0) + coins }));
          db.ref("agentLogs/" + r.target).push({ type: "fund", amount: coins, by: req.uid, via: "gm", t: now }).catch(() => {});
        }
        pushToUser(r.target, "تم تفعيلك وكيل شحن 💳", coins ? "اتضاف لرصيد الوكالة " + coins + " عملة." : "افتح حسابك ← وكيل الشحن.");
      } else if (r.kind === "hostAgency") {
        if ((await db.ref("hostMembers/" + r.target).once("value")).exists()) { await ref.update({ status: "pending" }); return res.status(400).json({ ok: false, error: "المستخدم ده مضيف في وكالة تانية" }); }
        if ((await db.ref("hostAgencies/" + r.target + "/active").once("value")).val() === true) { await ref.update({ status: "pending" }); return res.status(400).json({ ok: false, error: "المستخدم ده عنده وكالة مضيفين بالفعل" }); }
        /* بعد موافقة المالك: بتتبعت دعوة للمستخدم في رسائل النظام، والوكالة بتتفتح لما يقبلها */
        await haSendOwnerInvite(r.by, "gm", r.target, { name: r.name || "" });
      } else { await ref.update({ status: "pending" }); return res.status(400).json({ ok: false, error: "نوع الطلب غير معروف" }); }
    } catch (e) { await ref.update({ status: "pending" }).catch(() => {}); throw e; }
    await ref.update({ status: "approved", decidedAt: now, decidedBy: req.uid, coins, agencyId, reason });
    await release();
    pushToUser(r.by, "تمت الموافقة على طلب " + label + " ✅", coins ? "اتنزّل " + coins + " عملة." : (r.kind === "hostAgency" ? "اتبعتت دعوة للمستخدم — الوكالة بتتفتح أول ما يقبلها." : "الطلب اتنفذ."));
    audit({ action: "gmApprove", adminUid: req.uid, targetUid: r.target, note: label + (coins ? " + " + coins + " عملة" : "") });
    res.json({ ok: true, status: "approved", coins, agencyId });
  } catch (e) { console.error("[gmDecide]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
/* تعيين BD تحت سوبر أدمن معيّن (المالك) */
async function bdApply(uid, saUid, active) {
  const k = SA_KIND.frame;
  if (active) {
    const now = Date.now(), expiresAt = saExpiry(BD_DAYS);
    await db.ref("bdOwners/" + uid).set({ sa: saUid, t: now });
    await db.ref("bdBadges/" + uid).set(expiresAt);
    await db.ref("users/" + uid + k.own + BD_FRAME.id).set(Object.assign({ grantedAt: now, expiresAt, source: "superadmin", by: saUid }, BD_FRAME));
    const act = Object.assign({ expiresAt }, BD_FRAME);
    await db.ref("publicProfiles/" + uid + "/" + k.active).set(act);
    await db.ref("users/" + uid + "/" + k.active).set(act);
    await db.ref("superAdminGrants/bd_" + uid).set({ sa: saUid, to: uid, type: "frame", itemId: BD_FRAME.id, name: BD_FRAME.name, expiresAt, t: now });
  } else {
    await db.ref("bdOwners/" + uid).set(null); await db.ref("bdBadges/" + uid).set(null);
    await revokeBdFrame(uid);
  }
  await db.ref("users/" + uid + "/isBD").set(active);
}
app.post("/admin/bdSet", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const active = !(req.body && req.body.active === false);
    let sa = null;
    if (active) {
      sa = await findUserByAny(req.body && req.body.sa);
      if (!sa || !(await isSuperAdminUid(sa.uid))) return res.status(400).json({ ok: false, error: "اكتب ID سوبر أدمن معيّن عشان الـ BD يتبعه" });
      if (sa.uid === u.uid) return res.status(400).json({ ok: false, error: "السوبر أدمن مينفعش يكون BD لنفسه" });
    }
    await bdApply(u.uid, sa ? sa.uid : "", active);
    audit({ action: active ? "adminBdOn" : "adminBdOff", adminUid: req.uid, targetUid: u.uid, note: sa ? "sa=" + sa.uid : "" });
    res.json({ ok: true, uid: u.uid, active });
  } catch (e) { console.error("[adminBdSet]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
/* 📊 تقرير الهيكل: مدير عام ← سوبر أدمن ← BD ← وكالات (مفتوحة/مقفولة/مضيفين/المتبقي من التارجت الشهري) */
async function orgData() {
  const [agS, hhS, boS, gmS, sbS] = await Promise.all(["hostAgencies", "hostAgencyHosts", "bdOwners", "generalManagers", "superAdminBy"].map((p) => db.ref(p).once("value")));
  const all = agS.val() || {}, hh = hhS.val() || {}, mk = "m_" + haMonth(), by = {}, ag = {};
  Object.keys(all).forEach((u) => {
    const a = all[u] || {}, hs = hh[u] || {}, ids = Object.keys(hs), month = ids.reduce((n, h) => n + (Number(hs[h][mk]) || 0), 0), need = Number(a.terms && a.terms.minTarget) || 0;
    ag[u] = { uid: u, name: a.name || "", active: a.active === true, openedBy: a.openedBy || "", role: a.openedByRole || "", hosts: ids.length, month, need, left: need > 0 ? Math.max(0, need - month) : 0 };
    if (a.openedBy) (by[a.openedBy] = by[a.openedBy] || []).push(ag[u]);
  });
  const raw = boS.val() || {}, sas = await superAdminIds(), gms = Object.keys(gmS.val() || {}).filter((k) => (gmS.val() || {})[k] === true), sb = sbS.val() || {};
  const act = await activeBdOwners(raw);
  const stat = (l) => { const o = l.filter((x) => x.active); return { open: o.length, closed: l.length - o.length, hosts: o.reduce((n, x) => n + x.hosts, 0), month: o.reduce((n, x) => n + x.month, 0), need: o.reduce((n, x) => n + x.need, 0), left: o.reduce((n, x) => n + x.left, 0) }; };
  const teamIds = (sa) => Object.keys(raw).filter((b) => raw[b] && raw[b].sa === sa);
  return { ag, by, raw, sas, gms, sb, act, stat, teamIds };
}
app.post("/admin/orgReport", auth, adminOnly, async (_req, res) => {
  try {
    const d = await orgData(), L = (u) => d.by[u] || [];
    const bdRow = async (b) => Object.assign(await userBrief(b), { uid: b, stats: d.stat(L(b)) });
    const saRow = async (sa) => {
      const team = d.teamIds(sa), act = team.filter((b) => d.act[b]), teamList = [].concat(...team.map(L));
      return Object.assign(await userBrief(sa), { uid: sa, bdCount: act.length, own: d.stat(L(sa)), team: d.stat(teamList), total: d.stat(L(sa).concat(teamList)), bds: await Promise.all(act.map(bdRow)) });
    };
    const rows = await Promise.all(d.sas.map(saRow)), sum = (xs) => d.stat([].concat(...xs.map((x) => L(x.uid).concat([].concat(...d.teamIds(x.uid).map(L))))));
    const gms = await Promise.all(d.gms.map(async (g) => {
      const mine = rows.filter((r) => d.sb[r.uid] === g), list = L(g).concat([].concat(...mine.map((r) => L(r.uid).concat([].concat(...d.teamIds(r.uid).map(L))))));
      return Object.assign(await userBrief(g), { uid: g, saCount: mine.length, bdCount: mine.reduce((n, r) => n + r.bdCount, 0), own: d.stat(L(g)), total: d.stat(list), sas: mine });
    }));
    const linked = new Set(d.gms.length ? Object.keys(d.sb).filter((k) => d.gms.includes(d.sb[k])) : []);
    const free = rows.filter((r) => !linked.has(r.uid));
    const orphan = await Promise.all(Object.keys(d.act).filter((b) => !d.sas.includes(d.act[b] && d.act[b].sa)).map(bdRow));
    res.json({ ok: true, month: haMonth(), gms, freeSas: free, orphanBds: orphan, all: d.stat(Object.values(d.ag).filter((x) => x.openedBy)) });
  } catch (e) { console.error("[orgReport]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
/* 🔢 ID مميز: الأدمن يختار أرقام (3–10) لأي مستخدم (موظفين/سوبر أدمن…) وبيتغيّر في كل البروفايلات */
app.post("/admin/specialIdSet", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user), nid = String((req.body && req.body.newId) || "").trim();
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    if (!/^\d{3,10}$/.test(nid)) return res.status(400).json({ ok: false, error: "الـ ID لازم يكون أرقام بس (من 3 لـ 10 أرقام)" });
    for (const node of ["users", "publicProfiles"]) for (const v of [nid, Number(nid)]) {
      const hit = (await db.ref(node).orderByChild("specialId").equalTo(v).limitToFirst(3).once("value")).val() || {};
      const other = Object.keys(hit).find((k) => k !== u.uid);
      if (other) return res.status(400).json({ ok: false, error: "الـ ID ده مستخدم عند: " + ((hit[other] && hit[other].name) || other) });
    }
    const old = (await userBrief(u.uid)).specialId;
    await db.ref().update({ ["users/" + u.uid + "/specialId"]: nid, ["publicProfiles/" + u.uid + "/specialId"]: nid });
    audit({ action: "specialIdSet", adminUid: req.uid, targetUid: u.uid, oldValue: old, newValue: nid });
    res.json({ ok: true, uid: u.uid, old, id: nid });
  } catch (e) { console.error("[specialIdSet]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
/* 🛠 إصلاح الـ IDs المكررة: أقدم حساب (createdAt) يحتفظ بالـ ID، والباقي ياخد IDs جديدة من العداد. dryRun=true للمعاينة بس */
app.post("/admin/fixDuplicateIds", auth, adminOnly, async (req, res) => {
  try {
    const dry = !(req.body && req.body.dryRun === false);
    const all = (await db.ref("users").once("value")).val() || {};
    const pubs = (await db.ref("publicProfiles").once("value")).val() || {};
    const groups = {};
    const used = new Set();
    for (const uid of Object.keys(all)) {
      const sid = String((all[uid] && all[uid].specialId) || (pubs[uid] && pubs[uid].specialId) || "").trim();
      if (!sid) continue;
      used.add(sid);
      (groups[sid] = groups[sid] || []).push(uid);
    }
    const noId = Object.keys(all).filter((uid) => !String((all[uid] && all[uid].specialId) || (pubs[uid] && pubs[uid].specialId) || "").trim());
    const toFix = [];
    for (const sid of Object.keys(groups)) {
      const list = groups[sid];
      if (list.length < 2) continue;
      list.sort((a, b) => (Number(all[a].createdAt) || Infinity) - (Number(all[b].createdAt) || Infinity));
      list.slice(1).forEach((uid) => toFix.push({ uid, old: sid }));
    }
    noId.forEach((uid) => toFix.push({ uid, old: "" }));
    if (dry) return res.json({ ok: true, dryRun: true, duplicates: toFix.length, sample: toFix.slice(0, 50).map((x) => ({ uid: x.uid, name: (all[x.uid] || {}).name || "", old: x.old })) });
    const out = [];
    for (const f of toFix) {
      const nid = await allocNewId(f.uid, used);
      await db.ref().update({ ["users/" + f.uid + "/specialId"]: nid, ["publicProfiles/" + f.uid + "/specialId"]: nid });
      audit({ action: "fixDuplicateId", adminUid: req.uid, targetUid: f.uid, oldValue: f.old, newValue: nid });
      out.push({ uid: f.uid, old: f.old, id: nid });
    }
    res.json({ ok: true, fixed: out.length, items: out.slice(0, 100) });
  } catch (e) { console.error("[fixDuplicateIds]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
/* 🗑️ حذف الحساب نهائياً (من الإعدادات ← الحساب). بيمسح بيانات المستخدم وبيحذف حساب الدخول.
   بيسيب: الحظر (bans / الأجهزة) عشان محدش يهرب من حظر بحذف حسابه. */
app.post("/deleteAccount", auth, async (req, res) => {
  const uid = req.uid;
  try {
    if (String((req.body && req.body.confirm) || "").trim() !== "حذف") return res.status(400).json({ ok: false, error: "اكتب كلمة «حذف» للتأكيد" });
    const u = (await db.ref("users/" + uid).once("value")).val() || {};
    if (u.isAdmin === true || u.isSuperAdmin === true || u.isGM === true) return res.status(403).json({ ok: false, error: "حسابات الإدارة ما تتحذفش من هنا — تواصل مع المالك" });
    const ag = (await db.ref("agents/" + uid).once("value")).val();
    if (u.isAgent === true || (ag && ag.active === true)) return res.status(403).json({ ok: false, error: "حسابك وكيل شحن — اطلب من الإدارة إلغاء الوكالة الأول" });
    const up = {};
    /* الغرف اللي يملكها + خلفياتها */
    const rooms = (await db.ref("rooms").orderByChild("owner").equalTo(uid).once("value")).val() || {};
    Object.keys(rooms).forEach((rid) => { up["rooms/" + rid] = null; up["roomBackgrounds/" + rid] = null; });
    /* طلبات خلفية معلّقة */
    const bgs = (await db.ref("roomBgRequests").orderByChild("uid").equalTo(uid).once("value")).val() || {};
    Object.keys(bgs).forEach((id) => { up["roomBgRequests/" + id] = null; up["roomBgShots/" + id] = null; });
    /* بياناته */
    ["users", "publicProfiles", "userRoomIndex", "notifications", "systemMessages", "userDms", "checkinLog", "checkinLogs", "luckyTx", "userTopups",
      "userBadges", "userBadgeOwn", "userBadgeHide", "pushTokens", "economy/wallets"].forEach((n) => { up[n + "/" + uid] = null; });
    /* تنضيف الإشارات المتبادلة عند الناس التانية */
    const back = { friends: "friends", followers: "following", following: "followers", friendRequestsSent: "friendRequestsReceived", friendRequestsReceived: "friendRequestsSent", blockedUsers: "blockedBy", blockedBy: "blockedUsers" };
    Object.keys(back).forEach((k) => { const m = u[k]; if (m && typeof m === "object") Object.keys(m).forEach((o) => { if (o && o !== uid) up["users/" + o + "/" + back[k] + "/" + uid] = null; }); });
    await db.ref().update(up);
    try { await admin.auth().deleteUser(uid); } catch (e) { if (!e || e.code !== "auth/user-not-found") throw e; }
    audit({ action: "deleteAccount", adminUid: uid, targetUid: uid, note: String(u.name || "") });
    res.json({ ok: true });
  } catch (e) { console.error("[deleteAccount]", e); res.status(500).json({ ok: false, error: "تعذر حذف الحساب — حاول تاني" }); }
});
/* 🆔 تعبئة الـ IDs الناقصة: بيصلّح المستخدمين اللي ظاهرلهم «—» (ID مش موجود في publicProfiles أو مش متسجّل خالص).
   - عنده ID في users بس مش في publicProfiles → ينسخه
   - عنده ID في publicProfiles بس مش في users → ينسخه
   - مفيش ID خالص → ياخد رقم جديد من العداد
   dryRun=true (الافتراضي) للمعاينة بس */
app.post("/admin/fillMissingIds", auth, adminOnly, async (req, res) => {
  try {
    const dry = !(req.body && req.body.dryRun === false);
    const all = (await db.ref("users").once("value")).val() || {};
    const pubs = (await db.ref("publicProfiles").once("value")).val() || {};
    const okId = (v) => { v = String(v == null ? "" : v).trim(); return /^\d{3,10}$/.test(v) ? v : ""; };
    const used = new Set();
    Object.keys(all).forEach((u) => { const a = okId(all[u] && all[u].specialId), b = okId(pubs[u] && pubs[u].specialId); if (a) used.add(a); if (b) used.add(b); });
    Object.keys(pubs).forEach((u) => { const b = okId(pubs[u] && pubs[u].specialId); if (b) used.add(b); });
    const plan = [];
    for (const uid of Object.keys(all)) {
      if (!all[uid] || typeof all[uid] !== "object") continue;
      const own = okId(all[uid].specialId), pub = okId(pubs[uid] && pubs[uid].specialId);
      if (own && pub === own) continue;
      if (own) plan.push({ uid, kind: "copyToPublic", id: own, name: all[uid].name || "" });
      else if (pub) plan.push({ uid, kind: "copyToUser", id: pub, name: all[uid].name || "" });
      else plan.push({ uid, kind: "assign", id: "", name: all[uid].name || "" });
    }
    plan.sort((a, b) => (a.kind === "assign" ? 1 : 0) - (b.kind === "assign" ? 1 : 0) || (Number((all[a.uid] || {}).createdAt) || Infinity) - (Number((all[b.uid] || {}).createdAt) || Infinity));
    const summary = { copyToPublic: 0, copyToUser: 0, assign: 0 };
    plan.forEach((p) => { summary[p.kind]++; });
    if (dry) return res.json({ ok: true, dryRun: true, total: plan.length, summary, sample: plan.slice(0, 40) });
    const out = []; let batch = {}, n = 0;
    const flush = async () => { if (n) { await db.ref().update(batch); batch = {}; n = 0; } };
    for (const p of plan) {
      let id = p.id;
      if (p.kind === "assign") {
        id = await allocNewId(p.uid, used);
      }
      if (p.kind !== "copyToUser") batch["publicProfiles/" + p.uid + "/specialId"] = id;
      if (p.kind !== "copyToPublic") batch["users/" + p.uid + "/specialId"] = id;
      n++; out.push({ uid: p.uid, kind: p.kind, id });
      if (n >= 150) await flush();
    }
    await flush();
    audit({ action: "fillMissingIds", adminUid: req.uid, note: JSON.stringify(summary) });
    res.json({ ok: true, fixed: out.length, summary, items: out.slice(0, 60) });
  } catch (e) { console.error("[fillMissingIds]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
/* 🏅 الأدمن يبعت / يشيل شارة (Super Admin | Agency | Host) يدوي لأي مستخدم — بتفضل حتى لو الدور الفعلي اتغيّر */
app.post("/admin/roleBadgeSet", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user), k = String((req.body && req.body.key) || "");
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    if (!ROLE_CONGRATS[k]) return res.status(400).json({ ok: false, error: "نوع الشارة غلط" });
    const active = !(req.body && req.body.active === false);
    await db.ref("roleBadgeGrants/" + u.uid + "/" + k).set(active ? true : null);
    await syncRoleBadges(u.uid);
    audit({ action: active ? "roleBadgeGrant" : "roleBadgeRevoke", adminUid: req.uid, targetUid: u.uid, note: k });
    res.json({ ok: true, uid: u.uid, key: k, active, badges: (await db.ref("roleBadges/" + u.uid).once("value")).val() || {} });
  } catch (e) { console.error("[roleBadgeSet]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
/* مزامنة الشارات للي كانوا سوبر أدمن / وكلاء / مضيفين قبل التحديث (من غير رسائل تهنئة قديمة مكررة) */
app.post("/admin/syncRoleBadges", auth, adminOnly, async (_req, res) => {
  try {
    const [a, b, c, m] = await Promise.all(["superAdmins", "hostAgencies", "hostMembers", "roleBadgeGrants"].map((p) => db.ref(p).once("value")));
    const ids = new Set([].concat(Object.keys(a.val() || {}), Object.keys(b.val() || {}), Object.keys(c.val() || {}), Object.keys(m.val() || {})));
    const upd = {};
    for (const u of ids) { const g = (m.val() || {})[u] || {}, sa = (a.val() || {})[u] === true || g.sa === true, ag = ((b.val() || {})[u] || {}).active === true || g.ag === true, host = !!(c.val() || {})[u] || g.host === true; if (sa || ag || host) upd["roleBadges/" + u] = { sa, ag, host }; }
    await db.ref().update(upd);
    res.json({ ok: true, count: Object.keys(upd).length });
  } catch (e) { console.error("[syncRoleBadges]", e); res.status(500).json({ ok: false, error: "تعذر التنفيذ" }); }
});
/* وكالات اللي فتحها شخص معيّن (BD / سوبر أدمن / مدير عام) */
app.post("/admin/orgAgencies", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const d = await orgData(), list = (d.by[u.uid] || []).slice().sort((a, b) => Number(b.active) - Number(a.active) || b.month - a.month);
    const out = await Promise.all(list.map(async (a) => Object.assign({}, await userBrief(a.uid), a)));
    res.json({ ok: true, owner: await userBrief(u.uid), stats: d.stat(list), agencies: out });
  } catch (e) { console.error("[orgAgencies]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
/* الهيكل الإداري: مدير عام ← سوبر أدمن ← BD ← الوكالات اللي فتحها كل واحد */
app.post("/admin/staffTree", auth, adminOnly, async (_req, res) => {
  try {
    const gmAll = (await db.ref("generalManagers").once("value")).val() || {};
    const sas = await superAdminIds();
    const owners = await activeBdOwners((await db.ref("bdOwners").once("value")).val());
    const ags = (await db.ref("hostAgencies").once("value")).val() || {};
    const opened = {};
    Object.keys(ags).forEach((u) => { const a = ags[u] || {}; if (a.active === true && a.openedBy) opened[a.openedBy] = (opened[a.openedBy] || 0) + 1; });
    const gms = await Promise.all(Object.keys(gmAll).filter((k) => gmAll[k] === true).map(async (uid) => Object.assign(await userBrief(uid), { agencies: opened[uid] || 0 })));
    const bdBrief = async (b) => Object.assign(await userBrief(b), { agencies: opened[b] || 0 });
    const rawOwners = (await db.ref("bdOwners").once("value")).val() || {};
    const tree = await Promise.all(sas.map(async (sa) => {
      const teamAg = Object.keys(rawOwners).filter((b) => rawOwners[b] && rawOwners[b].sa === sa).reduce((n, b) => n + (opened[b] || 0), 0);
      return Object.assign(await userBrief(sa), {
        agencies: opened[sa] || 0, teamAgencies: teamAg, totalAgencies: (opened[sa] || 0) + teamAg,
        bds: await Promise.all(Object.keys(owners).filter((b) => owners[b] && owners[b].sa === sa).map(bdBrief)),
      });
    }));
    const orphan = await Promise.all(Object.keys(owners).filter((b) => !sas.includes(owners[b] && owners[b].sa)).map(bdBrief));
    res.json({ ok: true, gms, sas: tree, orphanBds: orphan });
  } catch (e) { console.error("[staffTree]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});

/* ---- جانب المدير العام ---- */
const gmCatalog = (o) => Object.keys(o || {}).map((id) => Object.assign({ id }, o[id])).filter((x) => x && x.imageUrl && x.active !== false).map((x) => ({ id: x.id, name: String(x.name || ""), imageUrl: String(x.imageUrl) }));
async function gmMyRequests(uid) {
  const idx = (await db.ref("gmUserRequests/" + uid).orderByValue().limitToLast(40).once("value")).val() || {};
  const rows = await Promise.all(Object.keys(idx).map(async (id) => {
    const r = (await db.ref("gmRequests/" + id).once("value")).val(); if (!r) return null;
    return Object.assign({ id }, r, { target: await userBrief(r.target) });
  }));
  return rows.filter(Boolean).sort((a, b) => (b.t || 0) - (a.t || 0));
}
app.post("/gm/me", auth, gmOnly, async (req, res) => {
  try {
    const [fr, en] = await Promise.all([db.ref("profileFrames/catalog").once("value"), db.ref("app_settings/entrances").once("value")]);
    res.json({ ok: true, frames: gmCatalog(fr.val()), entrances: gmCatalog(en.val()), requests: await gmMyRequests(req.uid), badges: AGENT_BADGES });
  } catch (e) { console.error("[gmMe]", e); res.status(500).json({ ok: false, error: "تعذر التحميل" }); }
});
app.post("/gm/lookup", auth, gmOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.to);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const [ag, ha, hm] = await Promise.all([db.ref("agents/" + u.uid + "/active").once("value"), db.ref("hostAgencies/" + u.uid + "/active").once("value"), db.ref("hostMembers/" + u.uid).once("value")]);
    res.json({ ok: true, user: Object.assign(await userBrief(u.uid), { isAgent: ag.val() === true, hasAgency: ha.val() === true, isHost: hm.exists(), isSuperAdmin: await isSuperAdminUid(u.uid), isBD: bdActive((await db.ref("bdBadges/" + u.uid).once("value")).val()) }) });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر البحث" }); }
});
async function gmSend(req, res, type) {
  try {
    const k = SA_KIND[type];
    const u = await findUserByAny(req.body && req.body.to);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const itemId = cleanKey(String((req.body && req.body.itemId) || ""));
    const c = itemId ? (await db.ref(k.catalog + itemId).once("value")).val() : null;
    if (!c || !c.imageUrl || c.active === false) return res.status(404).json({ ok: false, error: "العنصر مش موجود في المكتبة" });
    const days = Math.min(365, saDays(req.body && req.body.days)), expiresAt = saExpiry(days), now = Date.now();
    const item = { id: itemId, name: String(c.name || k.label), imageUrl: String(c.imageUrl) };
    if (type === "entrance") { item.soundUrl = String(c.soundUrl || ""); item.durationSec = Math.min(10, Math.max(3, Math.round(Number(c.durationSec) || 5))); }
    await db.ref("users/" + u.uid + k.own + itemId).set(Object.assign({ grantedAt: now, expiresAt, source: "superadmin", by: req.uid, gm: true }, item));
    const act = Object.assign({ expiresAt }, item);
    await db.ref("publicProfiles/" + u.uid + "/" + k.active).set(act);
    await db.ref("users/" + u.uid + "/" + k.active).set(act);
    await db.ref("superAdminGrants").push({ sa: req.uid, gm: true, to: u.uid, type, itemId, name: item.name, expiresAt, t: now });
    audit({ action: type === "frame" ? "gmSendFrame" : "gmSendEntrance", adminUid: req.uid, targetUid: u.uid, note: item.name + " — " + (days ? days + " يوم" : "دائم") });
    res.json({ ok: true, to: await userBrief(u.uid), name: item.name });
  } catch (e) { console.error("[gmSend]", type, e); res.status(500).json({ ok: false, error: "تعذر الإرسال" }); }
}
app.post("/gm/sendFrame", auth, gmOnly, (req, res) => gmSend(req, res, "frame"));
app.post("/gm/sendEntrance", auth, gmOnly, (req, res) => gmSend(req, res, "entrance"));
async function gmMakeRequest(req, res, kind, target, extra) {
  const id = db.ref("gmRequests").push().key, now = Date.now(), lockRef = db.ref("gmPending/" + kind + "_" + target);
  const lock = await lockRef.transaction((c) => c ? undefined : id);
  if (!lock.committed) return res.status(409).json({ ok: false, error: "فيه طلب معلّق بالفعل للمستخدم ده" });
  try {
    await db.ref("gmRequests/" + id).set(Object.assign({ kind, target, by: req.uid, status: "pending", t: now }, extra));
    await db.ref("gmUserRequests/" + req.uid + "/" + id).set(now);
  } catch (e) { await lockRef.remove().catch(() => {}); throw e; }
  audit({ action: "gmRequest", adminUid: req.uid, targetUid: target, note: GM_KINDS[kind] });
  res.json({ ok: true, id });
}
app.post("/gm/requestAgent", auth, gmOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    if ((await db.ref("agents/" + u.uid + "/active").once("value")).val() === true) return res.status(400).json({ ok: false, error: "المستخدم ده وكيل شحن بالفعل" });
    const badge = AGENT_BADGES.includes(req.body && req.body.badge) ? req.body.badge : "seller";
    await gmMakeRequest(req, res, "agent", u.uid, { badge });
  } catch (e) { console.error("[gmRequestAgent]", e); if (!res.headersSent) res.status(500).json({ ok: false, error: "تعذر إرسال الطلب" }); }
});
app.post("/gm/requestHostAgency", auth, gmOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    if ((await db.ref("hostAgencies/" + u.uid + "/active").once("value")).val() === true) return res.status(400).json({ ok: false, error: "المستخدم ده عنده وكالة مضيفين بالفعل" });
    if ((await db.ref("hostMembers/" + u.uid).once("value")).exists()) return res.status(400).json({ ok: false, error: "المستخدم ده مضيف في وكالة تانية" });
    await gmMakeRequest(req, res, "hostAgency", u.uid, { name: gmClean(req.body && req.body.name, 40) });
  } catch (e) { console.error("[gmRequestHost]", e); if (!res.headersSent) res.status(500).json({ ok: false, error: "تعذر إرسال الطلب" }); }
});
/* المدير العام يعيّن / يشيل سوبر أدمن، ويعيّن / يشيل موظف BD (تحت سوبر أدمن) */
app.post("/gm/setSuperAdmin", auth, gmOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    if (u.uid === req.uid) return res.status(400).json({ ok: false, error: "مينفعش تعيّن نفسك" });
    if (await isGmUid(u.uid)) return res.status(400).json({ ok: false, error: "المستخدم ده مدير عام" });
    const active = !(req.body && req.body.active === false);
    if (active && bdActive((await db.ref("bdBadges/" + u.uid).once("value")).val())) return res.status(400).json({ ok: false, error: "المستخدم ده موظف BD — شيل الـ BD الأول" });
    await db.ref("superAdmins/" + u.uid).set(active ? true : null);
    await db.ref("superAdminBy/" + u.uid).set(active ? req.uid : null); /* مين المدير العام اللي عيّنه — بيتستخدم في تقرير الهيكل */
    await db.ref("users/" + u.uid + "/isSuperAdmin").set(active);
    await syncRoleBadges(u.uid);
    if (active) pushToUser(u.uid, "تم تعيينك سوبر أدمن 🛡️", "افتح حسابك ← لوحة السوبر أدمن.");
    audit({ action: active ? "gmSuperAdminOn" : "gmSuperAdminOff", adminUid: req.uid, targetUid: u.uid });
    res.json({ ok: true, to: await userBrief(u.uid), active });
  } catch (e) { console.error("[gmSetSA]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
app.post("/gm/setBD", auth, gmOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    if (u.uid === req.uid) return res.status(400).json({ ok: false, error: "مينفعش تعيّن نفسك" });
    const active = !(req.body && req.body.active === false);
    let sa = null;
    if (active) {
      sa = await findUserByAny(req.body && req.body.sa);
      if (!sa || !(await isSuperAdminUid(sa.uid))) return res.status(400).json({ ok: false, error: "اكتب ID سوبر أدمن معيّن عشان الـ BD يتبعه" });
      if (sa.uid === u.uid) return res.status(400).json({ ok: false, error: "السوبر أدمن مينفعش يكون BD لنفسه" });
      if (await isSuperAdminUid(u.uid) || (await isGmUid(u.uid))) return res.status(400).json({ ok: false, error: "المستخدم ده سوبر أدمن أو مدير عام" });
    }
    await bdApply(u.uid, sa ? sa.uid : "", active);
    if (active) pushToUser(u.uid, "تم تعيينك موظف BD 👤", "افتح حسابك ← لوحة BD.");
    audit({ action: active ? "gmBdOn" : "gmBdOff", adminUid: req.uid, targetUid: u.uid, note: sa ? "sa=" + sa.uid : "" });
    res.json({ ok: true, to: await userBrief(u.uid), active });
  } catch (e) { console.error("[gmSetBD]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});
app.post("/gm/cancelRequest", auth, gmOnly, async (req, res) => {
  try {
    const id = cleanKey(req.body && req.body.id), ref = db.ref("gmRequests/" + id);
    const tr = await ref.transaction((r) => (!r || r.status !== "pending" || r.by !== req.uid) ? undefined : Object.assign({}, r, { status: "cancelled", decidedAt: Date.now() }));
    if (!tr.committed) return res.status(409).json({ ok: false, error: "الطلب مش معلّق أو مش بتاعك" });
    const r = tr.snapshot.val(); await db.ref("gmPending/" + r.kind + "_" + r.target).remove().catch(() => {});
    res.json({ ok: true });
  } catch (e) { console.error("[gmCancel]", e); res.status(500).json({ ok: false, error: "تعذر الإلغاء" }); }
});

/* ---------- 🐱 GREEDYLION — رهان من محفظة المستخدم وتسوية سيرفرية ---------- */
const GDL = { ROUND: 30000, BET: 20000, REVEAL: 27500 };
const GDL_FOODS = [
  { id: "strawberry", name: "الفراولة", emoji: "🍓", mult: 5 },
  { id: "chicken", name: "الدجاج", emoji: "🍗", mult: 45 },
  { id: "octopus", name: "الأخطبوط", emoji: "🐙", mult: 25 },
  { id: "fish", name: "السمك", emoji: "🐟", mult: 15 },
  { id: "meat", name: "اللحم", emoji: "🥩", mult: 10 },
  { id: "grapes", name: "العنب", emoji: "🍇", mult: 5 },
  { id: "salad", name: "السلطة", emoji: "🥗", mult: 5 },
  { id: "corn", name: "الذرة", emoji: "🌽", mult: 5 },
];
const GDL_BY_ID = Object.fromEntries(GDL_FOODS.map(x => [x.id, x]));
/* الافتراضي: احتمال كل طعام ∝ 1 ÷ المضاعف (RTP ≈ 97.2% لكل طعام) — بيتعدل من لوحة التحكم ← 🎮 الألعاب ← GREEDYLION */
const GDL_DEF = {
  name: "GREEDYLION",
  mult: { strawberry: 5, chicken: 45, octopus: 25, fish: 15, meat: 10, grapes: 5, salad: 5, corn: 5 },
  weights: { strawberry: 90, chicken: 10, octopus: 18, fish: 30, meat: 45, grapes: 90, salad: 90, corn: 90 },
  minBet: 1, maxBet: 1000000, maxRound: 2000000, chips: [10000, 50000, 100000, 1000000],
};
/* رهان بلا حدود: مفيش حد أقصى للرهان ولا للجولة — الرصيد هو الحد الوحيد (spend بيرفض لو الرصيد مش كفاية) */
const GDL_UNL = Number.MAX_SAFE_INTEGER;
const GDL_SECRET = process.env.GREEDYLION_SECRET || crypto.createHash("sha256").update("greedylion|" + String(process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIREBASE_PRIVATE_KEY || "rv")).digest("hex");
const gdlId = (t) => Math.floor(t / GDL.ROUND);
/* كاش في الذاكرة: بيقلل قراءات Firebase في كل طلب state فاللعبة تبقى أسرع وأخف */
const GDL_MEM = { cfg: null, cfgT: 0, rc: new Map(), settled: new Map(), hist: null, histT: 0, brief: new Map() };
async function gdlBrief(uid) {
  const c = GDL_MEM.brief.get(uid);
  if (c && Date.now() - c.t < 300000) return c.v;
  const v = await userBrief(uid).catch(() => ({ uid, name: "لاعب", photo: "" }));
  if (GDL_MEM.brief.size > 500) GDL_MEM.brief.clear();
  GDL_MEM.brief.set(uid, { v, t: Date.now() });
  return v;
}
const gdlPhoto = (p) => { p = String(p || ""); return p.startsWith("data:") || p.length > 600 ? "" : p; };
async function gdlCfg() {
  if (GDL_MEM.cfg && Date.now() - GDL_MEM.cfgT < 8000) return GDL_MEM.cfg;
  const c = await gdlCfgRaw(); GDL_MEM.cfg = c; GDL_MEM.cfgT = Date.now(); return c;
}
async function gdlCfgRaw() {
  const raw = (await getSetting("games/greedylion", null)) || {};
  const nz = (v, d, a, b) => { v = Number(v); return Number.isFinite(v) ? clamp(v, a, b) : d; };
  const mult = {}, weights = {};
  GDL_FOODS.forEach((f) => {
    mult[f.id] = nz(raw.mult && raw.mult[f.id], GDL_DEF.mult[f.id], 1, 1000);
    weights[f.id] = nz(raw.weights && raw.weights[f.id], GDL_DEF.weights[f.id], 0, 100000);
  });
  if (!(GDL_FOODS.reduce((a, f) => a + weights[f.id], 0) > 0)) Object.assign(weights, GDL_DEF.weights);
  const minBet = Math.floor(nz(raw.minBet, GDL_DEF.minBet, 1, 1000000000));
  const maxBet = Math.floor(nz(raw.maxBet, GDL_DEF.maxBet, minBet, 1000000000));
  const maxRound = Math.floor(nz(raw.maxRound, GDL_DEF.maxRound, maxBet, 10000000000));
  let chips = Array.isArray(raw.chips) ? raw.chips : (raw.chips && typeof raw.chips === "object" ? Object.values(raw.chips) : []);
  chips = Array.from(new Set(chips.map((c) => Math.floor(Number(c))).filter((c) => c >= 1 && c <= 1000000000))).sort((a, b) => a - b).slice(0, 5);
  if (!chips.length) chips = GDL_DEF.chips.slice();
  return { enabled: raw.enabled !== false, name: String(raw.name || GDL_DEF.name).slice(0, 40), mult, weights, minBet, maxBet, maxRound, chips };
}
/* إعدادات الجولة بتتثبّت مرة واحدة أول ما الجولة تتلمس — تعديل الأدمن بيتطبق من الجولة الجاية وما بيغيّرش جولة فيها رهانات */
async function gdlRoundCfg(id, live) {
  const hit = GDL_MEM.rc.get(id); if (hit) return hit;
  const ref = db.ref("greedylion/rounds/" + id + "/cfg");
  const cur = (await ref.once("value")).val();
  let out;
  if (cur && cur.mult && cur.weights) out = cur;
  else {
    live = live || await gdlCfg();
    const snap = { mult: live.mult, weights: live.weights, minBet: live.minBet, maxBet: live.maxBet, maxRound: live.maxRound };
    const tr = await ref.transaction((v) => (v ? undefined : snap));
    out = tr.committed ? snap : (tr.snapshot.val() || snap);
  }
  out = Object.assign({}, out, { maxBet: GDL_UNL, maxRound: GDL_UNL });
  if (GDL_MEM.rc.size > 40) GDL_MEM.rc.clear();
  GDL_MEM.rc.set(id, out); return out;
}
function gdlWinner(id, cfg) {
  const h = crypto.createHmac("sha256", GDL_SECRET).update("greedylion:" + id).digest();
  const weights = GDL_FOODS.map(f => Number(cfg.weights[f.id]) || 0), total = weights.reduce((a,b)=>a+b,0);
  let x = (h.readUInt32BE(0) / 4294967296) * total;
  for (let i=0;i<GDL_FOODS.length;i++) { if (weights[i] > 0 && x < weights[i]) return GDL_FOODS[i].id; x -= weights[i]; }
  for (let i=GDL_FOODS.length-1;i>=0;i--) if (weights[i] > 0) return GDL_FOODS[i].id;
  return GDL_FOODS[0].id;
}
/* ترتيب الكاس: مجموع أرباح اللاعب يومياً وأسبوعياً (بتوقيت CHECKIN_TZ) */
function gdlWeekKey(todayKey) { const d = new Date(todayKey + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return "w" + d.toISOString().slice(0, 10); }
function gdlLbKeys(ms) { const d = dayKey(ms || Date.now()); return { day: d, week: gdlWeekKey(d) }; }
async function gdlLbAdd(uid, win, brief) {
  const k = gdlLbKeys();
  const upd = (cur) => { cur = cur || {}; return { win: (Number(cur.win) || 0) + win, name: String(brief.name || cur.name || "لاعب").slice(0, 30), photo: gdlPhoto(brief.photo) || cur.photo || "", t: Date.now() }; };
  await Promise.all([
    db.ref("greedylion/lb/day/" + k.day + "/" + uid).transaction(upd),
    db.ref("greedylion/lb/week/" + k.week + "/" + uid).transaction(upd),
  ]);
}
async function gdlSettle(id) {
  const memHit = GDL_MEM.settled.get(id); if (memHit) return memHit;
  const sumRef = db.ref("greedylion/rounds/" + id + "/summary");
  const already = (await sumRef.once("value")).val();
  if (already) { if (GDL_MEM.settled.size > 20) GDL_MEM.settled.clear(); GDL_MEM.settled.set(id, already); return already; }
  const cfg = await gdlRoundCfg(id);
  const winner = gdlWinner(id, cfg), mult = Number(cfg.mult[winner]) || 1, base = "greedylion/rounds/" + id + "/bets";
  const snap = await db.ref(base).once("value"), winners = []; let pot = 0, paid = 0, failed = false;
  const players = []; snap.forEach(ch => players.push({ uid: ch.key, bets: ch.val() || {} }));
  await Promise.all(players.map(async ({uid,bets}) => {
    const stake = GDL_FOODS.reduce((n,f)=>n+(Number(bets[f.id])||0),0);
    const win = Math.floor((Number(bets[winner])||0) * mult);
    pot += stake; paid += win;
    try {
      const claim = await db.ref(base + "/" + uid + "/paid").transaction(v => v ? undefined : true);
      if (!claim.committed) return;
      if (win > 0) {
        try { await db.ref("economy/wallets/" + uid).transaction(w => patchWallet(w, { balance: readWallet(w).balance + win })); }
        catch (e) { await db.ref(base + "/" + uid + "/paid").set(false).catch(()=>{}); throw e; }
      }
      await db.ref(base + "/" + uid + "/win").set(win).catch(()=>{});
      db.ref("greedylion/userLog/" + uid + "/" + id).set({ winner, bet: stake, win, t: Date.now() }).catch(()=>{});
      if (win > 0) {
        const u = await gdlBrief(uid);
        winners.push({uid,name:u.name,photo:gdlPhoto(u.photo),win});
        gdlLbAdd(uid, win, u).catch((e) => console.error("[greedylion lb]", e.message));
      }
    } catch(e) { failed = true; console.error("[greedylion settle]",id,uid,e.message); }
  }));
  if (failed) return null;
  winners.sort((a,b)=>b.win-a.win);
  const summary = { id, winner, pot, paid, players: players.length, winners: winners.slice(0,8), wc: winners.length, t: Date.now() };
  await sumRef.set(summary);
  GDL_MEM.settled.set(id, summary); GDL_MEM.hist = null;
  await db.ref("greedylion/history/" + id).set({ winner, t: Date.now() }).catch(()=>{});
  { const o = gdlLbKeys(Date.now() - 3 * 86400000), w = gdlLbKeys(Date.now() - 21 * 86400000); db.ref("greedylion/lb/day/" + o.day).remove().catch(() => {}); db.ref("greedylion/lb/week/" + w.week).remove().catch(() => {}); }
  if (pot || paid) db.ref("greedylion/rounds/" + id + "/statsDone").transaction((v) => (v ? undefined : true)).then((sc) => { if (!sc.committed) return; return db.ref("greedylion/stats").transaction((st) => { st = st || {}; return { bets: (Number(st.bets) || 0) + pot, paid: (Number(st.paid) || 0) + paid, rounds: (Number(st.rounds) || 0) + 1 }; }); }).catch(() => {});
  db.ref("greedylion/rounds/" + (id - 200)).remove().catch(() => {});
  db.ref("greedylion/history/" + (id - 120)).remove().catch(() => {});
  return summary;
}

/* 📣 شريط فوز عام (TEEN PATTI / ROCKET CRASH) — بيتكتب في giftBanners ويظهر لكل المستخدمين في كل الشاشات */
async function pushGameWinBanner(kind, label, w, extra) {
  try {
    if (Math.random() < 0.15) await cleanOldGiftBanners();
    const bref = db.ref("giftBanners").push();
    await bref.set(Object.assign({ kind, from: w.uid, to: "", fromName: String(w.name || "").slice(0, 20), fromPhoto: String(w.photo || ""), win: Math.floor(w.win), n: label, t: admin.database.ServerValue.TIMESTAMP }, extra || {}));
    setTimeout(() => { bref.remove().catch(() => {}); }, 60000);
  } catch (e) { console.error("[winBanner " + kind + "]", e.message); }
}
/* ---------- 🚀 ROCKET CRASH ---------- */
const CR = { BET: 15000, AFTER: 6000, K: 0.08, RTP: 0.96, MAX: 1000 };
const crRef = (p) => db.ref("crash/" + p);
const crAt = (c, now) => Math.floor(Math.exp((c.k || CR.K) * Math.max(0, now - c.betEnd) / 1000) * 100) / 100;
const crEnd = (c) => c.betEnd + Math.log(c.point) / (c.k || CR.K) * 1000;
async function crCfg() {
  const v = (await db.ref("app_settings/games/crash").once("value")).val() || {};
  const n = (x, d, lo, hi) => Math.min(hi, Math.max(lo, Number(x) || d));
  const chips = Object.values(v.chips || {}).map(Number).filter((x) => x > 0).slice(0, 4);
  return { enabled: v.enabled !== false, bet: n(v.betSec, 15, 5, 60) * 1000, k: n(v.speed, 8, 3, 30) / 100,
    rtp: n(v.rtp, 96, 80, 99) / 100, max: n(v.maxMult, 1000, 2, 10000), min: n(v.minBet, 1000, 1, 1e12),
    maxBet: n(v.maxBet, 1e12, 1, 1e12), chips: chips.length === 4 ? chips : [50000, 300000, 1500000, 3000000] };
}
async function crPay(id, uid, slot, mult) {
  const t = await crRef("rounds/" + id + "/bets/" + uid + "/" + slot).transaction((b) => b === null ? null : b.out ? undefined : { ...b, out: mult });
  const b = t.snapshot.val(); if (!t.committed || !b) return 0;
  const win = Math.floor(b.amt * mult);
  await db.ref("economy/wallets/" + uid).transaction((w) => patchWallet(w, { balance: readWallet(w).balance + win }));
  const k = gdlLbKeys();
  for (const p of ["lb/day/" + k.day, "lb/week/" + k.week])
    await crRef(p + "/" + uid).transaction((v) => ({ name: b.name, photo: b.photo, win: ((v && v.win) || 0) + win }));
  /* 📣 شريط الفوز: بس لو المضاعف والمبلغ فوق الحد (قابل للتعديل من app_settings/crBannerMinMult و app_settings/crBannerMin) */
  try {
    const [mm, ma] = await Promise.all([getSetting("crBannerMinMult", 2), getSetting("crBannerMin", 0)]);
    if (mult >= Math.max(1, Number(mm) || 2) && win >= Math.max(0, Number(ma) || 0))
      pushGameWinBanner("crash", "ROCKET CRASH", { uid, name: b.name, photo: b.photo, win }, { mult: Math.floor(mult * 100) / 100, round: id }).catch(() => {});
  } catch (_) {}
  return win;
}
async function crAuto(c, mult) {
  const all = (await crRef("rounds/" + c.id + "/bets").once("value")).val() || {};
  for (const uid in all) for (const s in all[uid]) {
    const b = all[uid][s];
    if (!b.out && b.auto && b.auto <= mult && b.auto < c.point) await crPay(c.id, uid, s, b.auto);
  }
}
async function crRound() {
  const now = Date.now(); let c = (await crRef("cur").once("value")).val();
  if (c && now < crEnd(c) + CR.AFTER) return c;
  if (c) { await crAuto(c, c.point); await crRef("history/" + c.id).set(c.point); await crRef("history/" + (c.id - 100)).remove(); }
  const cfg = await crCfg();
  const r = require("crypto").randomInt(0, 1e9) / 1e9;
  const point = Math.min(cfg.max, Math.max(1, Math.floor(cfg.rtp / (1 - r) * 100) / 100));
  const next = { id: ((c && c.id) || 1000) + 1, betEnd: Date.now() + cfg.bet, point, k: cfg.k, rtp: cfg.rtp, max: cfg.max };
  const t = await crRef("cur").transaction((v) => v && v.id >= next.id ? undefined : next);
  return t.snapshot.val();
}
app.post("/crash/state", auth, async (req, res) => {
  try {
    const c = await crRound(), now = Date.now(), crashed = now >= crEnd(c);
    if (now > c.betEnd) await crAuto(c, crashed ? c.point : crAt(c, now));
    const all = (await crRef("rounds/" + c.id + "/bets").once("value")).val() || {};
    const players = [];
    for (const uid in all) for (const s in all[uid]) players.push({ ...all[uid][s], uid, me: uid === req.uid, slot: s });
    const h = (await crRef("history").orderByKey().limitToLast(100).once("value")).val() || {};
    const history = Object.keys(h).map(Number).sort((a, b) => b - a).map((i) => h[i]);
    if (crashed) history.unshift(c.point);
    const w = readWallet((await db.ref("economy/wallets/" + req.uid).once("value")).val());
    const cfg = await crCfg();
    res.json({ ok: true, k: c.k || CR.K, rtp: c.rtp || CR.RTP, max: c.max || CR.MAX, chips: cfg.chips, now: Date.now(), id: c.id, betEnd: c.betEnd, point: crashed ? c.point : null, players, history: history.slice(0, 100), balance: w.balance, senderBonusBalance: w.senderBonusBalance });
  } catch (e) { console.error("[crash/state]", e); res.status(500).json({ ok: false, error: "تعذر تحميل اللعبة" }); }
});
app.post("/crash/bet", auth, async (req, res) => {
  let parts = null;
  try {
    const amt = Math.floor(Number(req.body.amount)), slot = req.body.slot === 1 ? "b" : "a";
    const auto = Number(req.body.auto) >= 1.02 ? Math.floor(Number(req.body.auto) * 100) / 100 : 0;
    const c = await crRound();
    const cfg = await crCfg();
    if (!cfg.enabled) return res.json({ ok: false, error: "اللعبة متوقفة حالياً" });
    if (!Number.isSafeInteger(amt) || amt < cfg.min || amt > cfg.maxBet) return res.json({ ok: false, error: "قيمة الرهان خارج الحدود المسموحة" });
    if (Date.now() >= c.betEnd - 300) return res.json({ ok: false, error: "انتظر الجولة التالية" });
    const sp = await spend(req.uid, amt);
    if (!sp.ok) return res.json({ ok: false, error: "رصيدك غير كافٍ" });
    parts = { main: sp.main, bonus: sp.bonus };
    const u = await gdlBrief(req.uid);
    const bet = { amt, auto, name: String(u.name || "لاعب").slice(0, 14), photo: gdlPhoto(u.photo) || "" };
    const ref = crRef("rounds/" + c.id + "/bets/" + req.uid + "/" + slot);
    const t = await ref.transaction((v) => !v ? bet : v.out || v.amt + amt > cfg.maxBet ? undefined : { ...v, amt: v.amt + amt, auto });
    if (!t.committed || Date.now() >= c.betEnd) {
      if (t.committed) await ref.transaction((v) => v && v.amt > amt ? { ...v, amt: v.amt - amt } : null);
      await refund(req.uid, parts); return res.json({ ok: false, error: "الرهان لم يُسجل" });
    }
    parts = null; crRef("rounds/" + (c.id - 100)).remove().catch(() => {});
    res.json({ ok: true });
  } catch (e) { if (parts) await refund(req.uid, parts); console.error("[crash/bet]", e); res.status(500).json({ ok: false, error: "تعذر الرهان" }); }
});
app.post("/crash/cashout", auth, async (req, res) => {
  try {
    const now = Date.now(), c = (await crRef("cur").once("value")).val(), m = c && crAt(c, now);
    if (!c || c.id !== req.body.id || now <= c.betEnd || m >= c.point || m < 1.02) return res.json({ ok: false, error: "تعذر السحب" });
    const win = await crPay(c.id, req.uid, req.body.slot === 1 ? "b" : "a", m);
    res.json({ ok: win > 0, win, mult: m });
  } catch (e) { console.error("[crash/cashout]", e); res.status(500).json({ ok: false, error: "تعذر السحب" }); }
});
app.post("/crash/leaderboard", auth, async (req, res) => {
  try {
    const k = gdlLbKeys(), p = req.body.range === "week" ? "lb/week/" + k.week : "lb/day/" + k.day;
    const v = (await crRef(p).once("value")).val() || {};
    res.json({ ok: true, list: Object.entries(v).map(([uid, x]) => ({ ...x, uid })).sort((a, b) => b.win - a.win).slice(0, 20) });
  } catch (e) { res.status(500).json({ ok: false }); }
});
app.post("/greedylion/state", auth, async (req,res) => {
  try {
    const uid=req.uid, now=Date.now(), id=gdlId(now), elapsed=now-id*GDL.ROUND;
    const live=await gdlCfg();
    const prev=await gdlSettle(id-1);
    if (!live.enabled) return res.json({ok:false,code:"OFF",error:"اللعبة متوقفة حالياً"});
    const rc=await gdlRoundCfg(id,live);
    const current=elapsed>=GDL.REVEAL?await gdlSettle(id):null;
    const histP = (GDL_MEM.hist && Date.now()-GDL_MEM.histT<4000)
      ? Promise.resolve(GDL_MEM.hist)
      : db.ref("greedylion/history").orderByKey().limitToLast(10).once("value").then((h)=>{const a=[];h.forEach(c=>a.push({id:Number(c.key),winner:(c.val()||{}).winner}));a.reverse();GDL_MEM.hist=a;GDL_MEM.histT=Date.now();return a;});
    const [mine,lastMine,history,wallet,totSnap,feedSnap,pcSnap]=await Promise.all([
      db.ref("greedylion/rounds/"+id+"/bets/"+uid).once("value"),
      db.ref("greedylion/rounds/"+(current?id:id-1)+"/bets/"+uid).once("value"),
      histP,
      db.ref("economy/wallets/"+uid).once("value"),
      db.ref("greedylion/rounds/"+id+"/tot").once("value"),
      db.ref("greedylion/rounds/"+id+"/feed").limitToLast(14).once("value"),
      db.ref("greedylion/rounds/"+id+"/pc").once("value")
    ]);
    const tot=totSnap.val()||{}, feed=[]; feedSnap.forEach(c=>{const v=c.val()||{};feed.push({k:c.key,uid:v.uid,mine:v.uid===uid,name:String(v.name||"").slice(0,14),photo:gdlPhoto(v.photo),food:v.food,amount:Number(v.amount)||0});});
    const lm=lastMine.val()||{};
    res.json({ok:true,now,id,elapsed,betMs:GDL.BET,roundMs:GDL.ROUND,revealMs:GDL.REVEAL,chips:live.chips,name:live.name,
      foods:GDL_FOODS.map(f=>({...f,mult:Number(rc.mult[f.id])||f.mult})),
      limits:{min:rc.minBet,max:rc.maxBet,round:rc.maxRound},
      my:Object.fromEntries(GDL_FOODS.map(f=>[f.id,Number((mine.val()||{})[f.id])||0])),
      result:elapsed>=GDL.BET?gdlWinner(id,rc):null,
      last:current||prev?{...(current||prev),mine:{bet:GDL_FOODS.reduce((n,f)=>n+(Number(lm[f.id])||0),0),win:Number(lm.win)||0}}:null,
      tot:Object.fromEntries(GDL_FOODS.map(f=>[f.id,Number(tot[f.id])||0])),feed,players:Number(pcSnap.val())||0,
      history,balance:readWallet(wallet.val()).balance,senderBonusBalance:readWallet(wallet.val()).senderBonusBalance});
  } catch(e) { console.error("[greedylion/state]",e); res.status(500).json({ok:false,error:"تعذر تحميل GREEDYLION"}); }
});
app.post("/greedylion/bet", auth, async (req,res) => {
  let parts=null;
  try {
    const live=await gdlCfg();
    if (!live.enabled) return res.status(403).json({ok:false,code:"OFF",error:"اللعبة متوقفة حالياً"});
    const food=String(req.body&&req.body.food||""), amount=Math.floor(Number(req.body&&req.body.amount));
    if (!GDL_BY_ID[food]) return res.status(400).json({ok:false,error:"اختيار الطعام غير صالح"});
    const now=Date.now(),id=gdlId(now);
    const rc=await gdlRoundCfg(id,live);
    if (!Number.isSafeInteger(amount)||amount<rc.minBet||amount>rc.maxBet) return res.status(400).json({ok:false,error:"قيمة الرهان يجب ألا تقل عن "+rc.minBet.toLocaleString("en-US")+" عملة"});
    if(now-id*GDL.ROUND>=GDL.BET-500) return res.status(409).json({ok:false,code:"CLOSED",error:"انتهى وقت الرهان — انتظر الجولة التالية"});
    const sp=await spend(req.uid,amount);
    if(!sp.ok) return res.status(402).json({ok:false,code:"LOW",error:"رصيد محفظتك غير كافٍ"});
    parts={main:sp.main,bonus:sp.bonus};
    if(Date.now()-id*GDL.ROUND>=GDL.BET){await refund(req.uid,parts);parts=null;return res.status(409).json({ok:false,code:"CLOSED",error:"انتهى وقت الرهان"});}
    let over=false, first=false;
    const tr=await db.ref("greedylion/rounds/"+id+"/bets/"+req.uid).transaction(b=>{
      over=false;b=b||{};if(b.paid){over=true;return;}
      first=!GDL_FOODS.some(f=>Number(b[f.id])>0);
      const total=GDL_FOODS.reduce((n,f)=>n+(Number(b[f.id])||0),0);
      if(total+amount>rc.maxRound){over=true;return;}
      b[food]=(Number(b[food])||0)+amount;return b;
    });
    if(!tr.committed||over){await refund(req.uid,parts);parts=null;return res.status(409).json({ok:false,error:"وصلت للحد الأقصى للرهان في الجولة"});}
    parts=null;
    const bets=tr.snapshot.val()||{};
    try {
      const u=await gdlBrief(req.uid);
      await Promise.all([
        db.ref("greedylion/rounds/"+id+"/tot/"+food).transaction(v=>(Number(v)||0)+amount),
        first ? db.ref("greedylion/rounds/"+id+"/pc").transaction(v=>(Number(v)||0)+1) : null,
        db.ref("greedylion/rounds/"+id+"/feed").push({uid:req.uid,name:String(u.name||"لاعب").slice(0,20),photo:gdlPhoto(u.photo),food,amount,t:Date.now()}),
      ]);
    } catch(fe){console.error("[greedylion feed]",fe.message);}
    res.json({ok:true,id,food,amount,my:Object.fromEntries(GDL_FOODS.map(f=>[f.id,Number(bets[f.id])||0])),balance:sp.wallet.balance,senderBonusBalance:sp.wallet.senderBonusBalance});
  } catch(e){console.error("[greedylion/bet]",e);if(parts){try{await refund(req.uid,parts);}catch(e2){console.error("[greedylion refund]",e2.message);}}res.status(500).json({ok:false,error:"تعذر تسجيل الرهان — تمت محاولة رد المبلغ"});}
});
app.post("/admin/greedylionStats", auth, adminOnly, async (req, res) => {
  try { const s = (await db.ref("greedylion/stats").once("value")).val() || {}; res.json({ ok: true, bets: Number(s.bets) || 0, paid: Number(s.paid) || 0, rounds: Number(s.rounds) || 0 }); }
  catch (e) { res.status(500).json({ ok: false, error: "تعذر تحميل الإحصائيات" }); }
});
app.post("/greedylion/leaderboard", auth, async (req, res) => {
  try {
    const week = String(req.body && req.body.range) === "week", k = gdlLbKeys();
    const snap = await db.ref("greedylion/lb/" + (week ? "week/" + k.week : "day/" + k.day)).once("value");
    const all = []; snap.forEach((c) => { const v = c.val() || {}; if (Number(v.win) > 0) all.push({ uid: c.key, name: String(v.name || "لاعب"), photo: gdlPhoto(v.photo), win: Number(v.win) || 0 }); });
    all.sort((a, b) => b.win - a.win);
    const list = all.slice(0, 20).map((x, i) => ({ rank: i + 1, uid: x.uid, name: x.name, photo: x.photo, win: x.win, me: x.uid === req.uid }));
    const mi = all.findIndex((x) => x.uid === req.uid);
    res.json({ ok: true, range: week ? "week" : "day", list, me: mi >= 0 ? { rank: mi + 1, win: all[mi].win } : null, players: all.length });
  } catch (e) { console.error("[greedylion/leaderboard]", e); res.status(500).json({ ok: false, error: "تعذر تحميل الكاس" }); }
});
/* صورة اللاعب للعبة: بتتقدّم كملف صورة عادي (بكاش) بدل ما تتبعت base64 جوه JSON كل ثانية ونص */
const GDL_AV = new Map();
app.get("/greedylion/avatar/:uid", async (req, res) => {
  try {
    const uid = String(req.params.uid || "");
    if (!/^[A-Za-z0-9_-]{4,80}$/.test(uid)) return res.status(400).end();
    let hit = GDL_AV.get(uid);
    if (!hit || Date.now() - hit.t > 600000) {
      const p = String((await db.ref("publicProfiles/" + uid + "/photo").once("value")).val() || "");
      let v = null;
      const m = /^data:(image\/(?:png|jpe?g|webp|gif));base64,([A-Za-z0-9+\/=\s]+)$/i.exec(p);
      if (m) v = { type: m[1].toLowerCase(), buf: Buffer.from(m[2].replace(/\s/g, ""), "base64") };
      else if (/^https:\/\//i.test(p)) v = { url: p };
      hit = { t: Date.now(), v };
      if (GDL_AV.size > 300) GDL_AV.clear();
      GDL_AV.set(uid, hit);
    }
    if (!hit.v) return res.status(404).end();
    res.set("Cache-Control", "public, max-age=900");
    res.set("Cross-Origin-Resource-Policy", "cross-origin");
    if (hit.v.url) return res.redirect(302, hit.v.url);
    res.type(hit.v.type).send(hit.v.buf);
  } catch (e) { res.status(500).end(); }
});
app.post("/greedylion/myHistory", auth, async(req,res)=>{
  try { const s=await db.ref("greedylion/userLog/"+req.uid).orderByKey().limitToLast(30).once("value"),list=[];s.forEach(c=>list.push({id:Number(c.key),...c.val()}));list.reverse();res.json({ok:true,list}); }
  catch(e){res.status(500).json({ok:false,error:"تعذر تحميل سجل اللعبة"});}
});

/* ---------- 🎰 LUCKY 77 — لعبة عجلة الحظ (السيرفر هو المرجع الوحيد للنتيجة والرصيد) ----------
   - الجولة = 30 ثانية ثابتة: أول 20ث رهان، بعدها العجلة بتلف، والنتيجة بتتعلن عند الثانية 27.5.
   - النتيجة بتتحسب من HMAC سري + رقم الجولة (مفيش حد يقدر يتوقعها) وبتتخزن مرة واحدة في lucky77/rounds/{id}/res.
   - الرهان بيتخصم فوراً (نفس spend بتاعة الهدايا)، والجوائز بتتدفع مرة واحدة بس لكل لاعب (علامة paid بترانزاكشن).
   - الإعدادات من app_settings/games/lucky77 (بتتعدل من لوحة التحكم ← 🎮 الألعاب). */
const L77 = { ROUND: 30000, BET: 20000, REVEAL: 27500 };
const L77_BOX = ["cherry", "seven", "watermelon"];
const L77_SYMS = ["cherry", "watermelon", "seven"]; /* الجرس والنجمة اتشالوا نهائياً من العجلة */
const L77_OUTER = ["cherry", "watermelon", "cherry", "watermelon", "seven", "cherry", "watermelon", "cherry", "watermelon", "cherry", "seven", "watermelon"]; /* 12 قطاع × 30° */
const L77_INNER = [1, 1.2, 1, 1.5, 1, 2, 1, 1.2]; /* 8 قطاعات × 45° */
const L77_IKEY = { x1: 1, x12: 1.2, x15: 1.5, x2: 2 };
const L77_DEF = {
  name: "LUCKY 77",
  /* من غير الجرس: كرز/بطيخ 44.4% ، سبعة 11.1% — العجلة الداخلية اتظبطت عشان نسبة الرجوع للاعب ≈ 95% */
  weights: { cherry: 36, watermelon: 36, seven: 9 },
  mult: { cherry: 2, watermelon: 2, seven: 8 },
  inner: { x1: 84, x12: 9, x15: 4, x2: 3 },
  chips: [500, 1500, 3500, 10000],
  maxBox: 2000000,
};
const L77_SECRET = process.env.LUCKY77_SECRET || crypto.createHash("sha256").update("l77|" + String(process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIREBASE_PRIVATE_KEY || "rv")).digest("hex");
const l77Id = (t) => Math.floor(t / L77.ROUND);

async function l77Cfg() {
  const raw = (await getSetting("games/lucky77", null)) || {};
  const nz = (v, d, a, b) => { v = Number(v); return Number.isFinite(v) ? clamp(v, a, b) : d; };
  const weights = {}, mult = {}, inner = {};
  L77_SYMS.forEach((s) => { weights[s] = nz(raw.weights && raw.weights[s], L77_DEF.weights[s], 0, 1000); });
  if (!(L77_SYMS.reduce((a, s) => a + weights[s], 0) > 0)) Object.assign(weights, L77_DEF.weights);
  L77_BOX.forEach((s) => { mult[s] = nz(raw.mult && raw.mult[s], L77_DEF.mult[s], 1, 100); });
  /* أوزان العجلة الداخلية القديمة اتظبطت على وجود الجرس — بنتجاهلها لحد ما الأدمن يحفظ من اللوحة (v:2) */
  const useInner = raw.v === 2 && raw.inner;
  Object.keys(L77_IKEY).forEach((k) => { inner[k] = nz(useInner ? raw.inner[k] : undefined, L77_DEF.inner[k], 0, 1000); });
  if (!(Object.keys(inner).reduce((a, k) => a + inner[k], 0) > 0)) Object.assign(inner, L77_DEF.inner);
  let chips = Array.isArray(raw.chips) ? raw.chips : (raw.chips && typeof raw.chips === "object" ? Object.values(raw.chips) : []);
  chips = Array.from(new Set(chips.map((c) => Math.floor(Number(c))).filter((c) => c >= 1 && c <= 10000000))).sort((a, b) => a - b).slice(0, 6);
  if (!chips.length) chips = L77_DEF.chips.slice();
  return {
    enabled: raw.enabled !== false, name: String(raw.name || L77_DEF.name).slice(0, 40),
    weights, mult, inner, chips, maxBox: Math.floor(nz(raw.maxBox, L77_DEF.maxBox, 1000, 1000000000)),
  };
}
function l77Rolls(id) {
  const h = crypto.createHmac("sha256", L77_SECRET).update("l77:" + id).digest();
  return [0, 4, 8, 12].map((o) => h.readUInt32BE(o) / 4294967296);
}
function l77Weighted(keys, w, r) {
  const total = keys.reduce((a, k) => a + w[k], 0); let x = r * total;
  for (const k of keys) { if (x < w[k]) return k; x -= w[k]; }
  return keys[keys.length - 1];
}
function l77Compute(id, cfg) {
  const r = l77Rolls(id);
  const sym = l77Weighted(L77_SYMS, cfg.weights, r[0]);
  const segs = L77_OUTER.map((s, i) => (s === sym ? i : -1)).filter((i) => i >= 0);
  const seg = segs[Math.floor(r[1] * segs.length) % segs.length];
  const ik = l77Weighted(Object.keys(L77_IKEY), cfg.inner, r[2]), iv = L77_IKEY[ik];
  const isegs = L77_INNER.map((v, i) => (v === iv ? i : -1)).filter((i) => i >= 0);
  const innerSeg = isegs[Math.floor(r[3] * isegs.length) % isegs.length];
  return { sym, seg, inner: iv, innerSeg, m: { cherry: cfg.mult.cherry, seven: cfg.mult.seven, watermelon: cfg.mult.watermelon }, t: Date.now() };
}
async function l77Result(id, cfg) {
  const ref = db.ref("lucky77/rounds/" + id + "/res");
  const cur = (await ref.once("value")).val();
  if (cur) return cur;
  const res = l77Compute(id, cfg);
  const tx = await ref.transaction((c) => c || res);
  return tx.snapshot.val() || res;
}
const l77Pub = (r) => r ? { sym: r.sym, seg: r.seg, inner: r.inner, innerSeg: r.innerSeg, m: r.m } : null;
const l77Win = (b, res) => Math.floor((Number(b && b[res.sym]) || 0) * (Number(res.m && res.m[res.sym]) || 0) * res.inner);
const l77Stake = (b) => L77_BOX.reduce((a, k) => a + (Number(b && b[k]) || 0), 0);

/* تسوية جولة: آمنة لو اتنادت أكتر من مرة بالتوازي (كل لاعب بيتدفع مرة واحدة بس) */
async function l77Settle(id) {
  const sumRef = db.ref("lucky77/rounds/" + id + "/summary");
  const done = (await sumRef.once("value")).val();
  if (done) return done;
  const res = await l77Result(id, await l77Cfg());
  const base = "lucky77/rounds/" + id + "/bets";
  const snap = await db.ref(base).once("value");
  const list = []; snap.forEach((ch) => { list.push({ uid: ch.key, b: ch.val() || {} }); });
  let failed = false, pot = 0, paidSum = 0; const winners = [];
  await Promise.all(list.map(async ({ uid, b }) => {
    const stake = l77Stake(b), win = l77Win(b, res);
    pot += stake; paidSum += win;
    if (win > 0) winners.push({ uid, name: String(b.name || ""), photo: String(b.photo || ""), win });
    try {
      const claim = await db.ref(base + "/" + uid + "/paid").transaction((v) => (v ? undefined : true));
      if (!claim.committed) return;
      if (win > 0) {
        try { await db.ref("economy/wallets/" + uid).transaction((w) => patchWallet(w, { balance: readWallet(w).balance + win })); }
        catch (e) { await db.ref(base + "/" + uid + "/paid").set(false).catch(() => {}); throw e; }
      }
      await db.ref(base + "/" + uid + "/win").set(win).catch(() => {});
      db.ref("lucky77/userLog/" + uid + "/" + id).set({ sym: res.sym, inner: res.inner, bet: stake, win, t: Date.now() }).catch(() => {});
    } catch (e) { failed = true; console.error("[lucky77 settle]", id, uid, e.message); }
  }));
  if (failed) return null; /* هيتعاد في أول استدعاء جاي */
  winners.sort((a, b) => b.win - a.win);
  const summary = { id, sym: res.sym, inner: res.inner, m: res.m, pot, paid: paidSum, n: list.length, winners: winners.slice(0, 3), t: Date.now() };
  await sumRef.set(summary);
  /* 📣 شريط فوز عام لكل المستخدمين (أعلى 3 فايزين في الجولة) — مرة واحدة بس لكل جولة */
  try {
    const bc = await db.ref("lucky77/rounds/" + id + "/bannerDone").transaction((v) => (v ? undefined : true));
    if (bc.committed && winners.length) {
      const minW = Math.max(0, Number(await getSetting("l77BannerMin", 0)) || 0);
      const top = winners.filter((w) => w.win >= minW).slice(0, 3);
      if (top.length) {
        await cleanOldGiftBanners();
        for (const w of top) {
          const bref = db.ref("giftBanners").push();
          await bref.set({ kind: "l77", from: w.uid, to: "", fromName: w.name, fromPhoto: w.photo, win: w.win, sym: res.sym, inner: res.inner, round: id, n: "LUCKY 77", t: admin.database.ServerValue.TIMESTAMP });
          setTimeout(() => { bref.remove().catch(() => {}); }, 60000);
        }
      }
    }
  } catch (e) { console.error("[lucky77 banner]", e.message); }
  db.ref("lucky77/history/" + id).set({ sym: res.sym, inner: res.inner }).catch(() => {});
  if (pot || paidSum) db.ref("lucky77/rounds/" + id + "/statsDone").transaction((v) => (v ? undefined : true)).then((sc) => { if (!sc.committed) return; return db.ref("lucky77/stats").transaction((s) => { s = s || {}; return { bets: (Number(s.bets) || 0) + pot, paid: (Number(s.paid) || 0) + paidSum, rounds: (Number(s.rounds) || 0) + (list.length ? 1 : 0) }; }); }).catch(() => {});
  db.ref("lucky77/rounds/" + (id - 200)).remove().catch(() => {});
  db.ref("lucky77/history/" + (id - 120)).remove().catch(() => {});
  return summary;
}
const l77My = (b) => ({ cherry: Number(b && b.cherry) || 0, seven: Number(b && b.seven) || 0, watermelon: Number(b && b.watermelon) || 0 });
const l77PubCfg = (cfg) => ({ name: cfg.name, chips: cfg.chips, mult: cfg.mult, maxBox: cfg.maxBox, round: L77.ROUND, bet: L77.BET, reveal: L77.REVEAL });

app.post("/lucky77/state", auth, async (req, res) => {
  try {
    const uid = req.uid, now = Date.now(), id = l77Id(now), el = now - id * L77.ROUND;
    const cfg = await l77Cfg();
    if (!cfg.enabled) return res.json({ ok: false, code: "DISABLED", error: "اللعبة متوقفة حالياً" });
    db.ref("lucky77/presence/" + uid).set(now).catch(() => {});
    if (Math.random() < 0.05) db.ref("lucky77/presence").orderByValue().endAt(now - 3600000).once("value").then((s) => s.forEach((c) => { c.ref.remove().catch(() => {}); })).catch(() => {});
    const prevSum = await l77Settle(id - 1);
    const curSum = el >= L77.REVEAL ? await l77Settle(id) : null;
    const last = curSum || prevSum || null;
    const lastId = last ? last.id : id - 1;
    const [mySnap, lastMine, hist, pres, w] = await Promise.all([
      db.ref("lucky77/rounds/" + id + "/bets/" + uid).once("value"),
      db.ref("lucky77/rounds/" + lastId + "/bets/" + uid).once("value"),
      db.ref("lucky77/history").orderByKey().limitToLast(10).once("value"),
      db.ref("lucky77/presence").orderByValue().startAt(now - 20000).once("value"),
      db.ref("economy/wallets/" + uid).once("value"),
    ]);
    const result = el >= L77.BET ? l77Pub(await l77Result(id, cfg)) : null;
    const history = []; hist.forEach((c) => { const v = c.val() || {}; history.push({ id: Number(c.key), sym: v.sym, inner: v.inner }); }); history.reverse();
    const lm = lastMine.val();
    res.json({
      ok: true, now, id, el, cfg: l77PubCfg(cfg), my: l77My(mySnap.val()), result, history, players: Math.max(1, pres.numChildren()),
      balance: readWallet(w.val()).balance,
      last: last ? { id: last.id, sym: last.sym, inner: last.inner, winners: last.winners || [], pot: last.pot || 0, mine: lm ? { bet: l77Stake(lm), win: l77Win(lm, last) } : null } : null,
    });
  } catch (e) { console.error("[lucky77/state]", e); res.status(500).json({ ok: false, error: "تعذر تحميل اللعبة" }); }
});

app.post("/lucky77/bet", auth, async (req, res) => {
  const uid = req.uid; let parts = null;
  try {
    const cfg = await l77Cfg();
    if (!cfg.enabled) return res.status(403).json({ ok: false, code: "DISABLED", error: "اللعبة متوقفة حالياً" });
    const box = String((req.body && req.body.box) || ""), amount = Math.floor(Number(req.body && req.body.amount));
    const cnt = clamp(Math.floor(Number(req.body && req.body.n)) || 1, 1, 100), total = amount * cnt; /* n رقاقات من نفس القيمة في طلب واحد */
    if (L77_BOX.indexOf(box) < 0) return res.status(400).json({ ok: false, error: "اختيار غير صالح" });
    if (cfg.chips.indexOf(amount) < 0) return res.status(400).json({ ok: false, error: "قيمة الرهان غير صالحة" });
    const t0 = Date.now(), id = l77Id(t0);
    if (t0 - id * L77.ROUND >= L77.BET - 700) return res.status(409).json({ ok: false, code: "CLOSED", error: "انتهى وقت الرهان — استنى الجولة الجاية ⏳" });
    const sp = await spend(uid, total);
    if (!sp.ok) return res.status(402).json({ ok: false, code: "LOW", error: "رصيدك مش كفاية 🪙" });
    parts = { main: sp.main, bonus: sp.bonus };
    if (Date.now() - id * L77.ROUND >= L77.BET) { await refund(uid, parts); parts = null; return res.status(409).json({ ok: false, code: "CLOSED", error: "انتهى وقت الرهان — استنى الجولة الجاية ⏳" }); }
    const brief = await userBrief(uid).catch(() => ({ name: "", photo: "" }));
    let over = "";
    const r = await db.ref("lucky77/rounds/" + id + "/bets/" + uid).transaction((b) => {
      over = ""; b = b || { cherry: 0, seven: 0, watermelon: 0, paid: false };
      if (b.paid) { over = "MAX"; return; }
      const others = L77_BOX.filter((k) => k !== box && (Number(b[k]) || 0) > 0).length;
      if ((Number(b[box]) || 0) <= 0 && others >= 2) { over = "TWO"; return; } /* أقصى حاجة خانتين في الجولة */
      if ((Number(b[box]) || 0) + total > cfg.maxBox) { over = "MAX"; return; }
      b[box] = (Number(b[box]) || 0) + total; b.name = brief.name; b.photo = brief.photo; return b;
    });
    if (!r.committed || over) {
      await refund(uid, parts); parts = null;
      if (over === "TWO") return res.status(409).json({ ok: false, code: "TWO", error: "تقدر تراهن على خانتين بس في الجولة 🎯" });
      return res.status(409).json({ ok: false, code: "MAX", error: "وصلت للحد الأقصى للرهان على الخانة دي" });
    }
    parts = null;
    res.json({ ok: true, id, my: l77My(r.snapshot.val()), balance: sp.wallet.balance });
  } catch (e) {
    console.error("[lucky77/bet]", e);
    if (parts) { try { await refund(uid, parts); } catch (e2) { console.error("[lucky77/bet] refund failed", uid, parts, e2.message); } }
    res.status(500).json({ ok: false, error: "تعذر تسجيل الرهان — اترد رصيدك" });
  }
});

app.post("/lucky77/myHistory", auth, async (req, res) => {
  try {
    const s = await db.ref("lucky77/userLog/" + req.uid).orderByKey().limitToLast(30).once("value");
    const list = []; s.forEach((c) => { const v = c.val() || {}; list.push({ id: Number(c.key), sym: v.sym, inner: v.inner, bet: v.bet, win: v.win, t: v.t }); });
    list.reverse(); res.json({ ok: true, list });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر تحميل السجل" }); }
});

app.post("/admin/lucky77Stats", auth, adminOnly, async (req, res) => {
  try { const s = (await db.ref("lucky77/stats").once("value")).val() || {}; res.json({ ok: true, bets: Number(s.bets) || 0, paid: Number(s.paid) || 0, rounds: Number(s.rounds) || 0 }); }
  catch (e) { res.status(500).json({ ok: false, error: "تعذر تحميل الإحصائيات" }); }
});

/* ---------- 🃏 TEEN PATTI — 3 خانات، كل خانة ورقة واحدة (السيرفر هو المرجع الوحيد) ----------
   - الجولة 30ث: 20ث رهان، بعدها توزيع الأوراق، والنتيجة بتتعلن عند 27.5ث.
   - كل خانة بتاخد ورقة واحدة بس من كوتشينة 52 ورقة مخلوطة عشوائياً (HMAC سري + رقم الجولة).
   - الفايز: صاحب أكبر ورقة (A هي الأكبر ثم K Q J 10 … 2). لو نفس الرقم: الأقوى شكلاً ♠ > ♥ > ♦ > ♣. مفيش تعادل.
   - الجائزة = الرهان × 3 (رهان 10K يكسب 30K وتدخل المحفظة). */
const TP = { ROUND: 30000, BET: 20000, REVEAL: 27500 };
const TP_DEF = { name: "TEEN PATTI", mult: 3, chips: [50, 500, 2000, 10000], maxBox: 5000000 };
const tpId = (t) => Math.floor(t / TP.ROUND);
async function tpCfg() {
  const raw = (await getSetting("games/teenpatti", null)) || {};
  const nz = (v, d, a, b) => { v = Number(v); return Number.isFinite(v) ? clamp(v, a, b) : d; };
  let chips = Array.isArray(raw.chips) ? raw.chips : (raw.chips && typeof raw.chips === "object" ? Object.values(raw.chips) : []);
  chips = Array.from(new Set(chips.map((c) => Math.floor(Number(c))).filter((c) => c >= 1 && c <= 100000000))).sort((a, b) => a - b).slice(0, 6);
  if (!chips.length) chips = TP_DEF.chips.slice();
  return { enabled: raw.enabled !== false, name: String(raw.name || TP_DEF.name).slice(0, 40), mult: 3, chips, maxBox: Math.floor(nz(raw.maxBox, TP_DEF.maxBox, 1000, 1000000000)) };
}
function tpRoll(id, i) { return crypto.createHmac("sha256", L77_SECRET).update("tp:" + id + ":" + i).digest().readUInt32BE(0) / 4294967296; }
/* قوة الورقة: A=14 أعلى من K=13 … 2=2 — وبعدين الشكل (♠ أقوى ثم ♥ ♦ ♣) عشان مفيش تعادل */
const tpRank = (x) => { const r = x % 13; return r === 0 ? 14 : r + 1; };
const tpPower = (x) => tpRank(x) * 4 + (3 - Math.floor(x / 13));
function tpCompute(id, cfg) {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = Math.floor(tpRoll(id, 10 + i) * (i + 1)); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const cards = [[deck[0]], [deck[1]], [deck[2]]];
  const counts = [1, 1, 1];
  const sums = cards.map((cs) => tpRank(cs[0]));
  let win = 0;
  for (let s = 1; s < 3; s++) if (tpPower(cards[s][0]) > tpPower(cards[win][0])) win = s;
  return { cards, counts, sums, win, mult: 3, t: Date.now() };
}
async function tpResult(id, cfg) {
  const ref = db.ref("teenpatti/rounds/" + id + "/res");
  const cur = (await ref.once("value")).val(); if (cur) return cur;
  const res = tpCompute(id, cfg);
  const tx = await ref.transaction((c) => c || res);
  return tx.snapshot.val() || res;
}
const tpPub = (r) => r ? { cards: r.cards, counts: r.counts, sums: r.sums, win: r.win } : null;
const tpMine = (b) => [0, 1, 2].map((s) => Number(b && b["s" + s]) || 0);
const tpStake = (b) => tpMine(b).reduce((a, x) => a + x, 0);
const tpWin = (b, res) => Math.floor(tpMine(b)[res.win] * 3);

async function tpSettle(id) {
  const sumRef = db.ref("teenpatti/rounds/" + id + "/summary");
  const done = (await sumRef.once("value")).val(); if (done) return done;
  const res = await tpResult(id, await tpCfg());
  const base = "teenpatti/rounds/" + id + "/bets";
  const snap = await db.ref(base).once("value");
  const list = []; snap.forEach((ch) => { list.push({ uid: ch.key, b: ch.val() || {} }); });
  let failed = false, pot = 0, paidSum = 0; const winners = [];
  await Promise.all(list.map(async ({ uid, b }) => {
    const stake = tpStake(b), win = tpWin(b, res);
    pot += stake; paidSum += win;
    if (win > 0) winners.push({ uid, name: String(b.name || ""), photo: String(b.photo || ""), win });
    try {
      const claim = await db.ref(base + "/" + uid + "/paid").transaction((v) => (v ? undefined : true));
      if (!claim.committed) return;
      if (win > 0) {
        try { await db.ref("economy/wallets/" + uid).transaction((w) => patchWallet(w, { balance: readWallet(w).balance + win })); }
        catch (e) { await db.ref(base + "/" + uid + "/paid").set(false).catch(() => {}); throw e; }
      }
      await db.ref(base + "/" + uid + "/win").set(win).catch(() => {});
      db.ref("teenpatti/userLog/" + uid + "/" + id).set({ win: res.win, bets: tpMine(b), bet: stake, won: win, t: Date.now() }).catch(() => {});
    } catch (e) { failed = true; console.error("[teenpatti settle]", id, uid, e.message); }
  }));
  if (failed) return null;
  winners.sort((a, b) => b.win - a.win);
  const summary = { id, win: res.win, counts: res.counts, sums: res.sums, mult: res.mult, pot, paid: paidSum, n: list.length, winners: winners.slice(0, 3), t: Date.now() };
  await sumRef.set(summary);
  /* 📣 شريط فوز عام (أعلى 3 فايزين في الجولة) — مرة واحدة بس لكل جولة */
  try {
    const bc = await db.ref("teenpatti/rounds/" + id + "/bannerDone").transaction((v) => (v ? undefined : true));
    if (bc.committed && winners.length) {
      const minW = Math.max(0, Number(await getSetting("tptBannerMin", 0)) || 0);
      const top = winners.filter((w) => w.win >= minW).slice(0, 3);
      for (const w of top) await pushGameWinBanner("tpt", "TEEN PATTI", w, { round: id, slot: res.win });
    }
  } catch (e) { console.error("[teenpatti banner]", e.message); }
  db.ref("teenpatti/history/" + id).set({ win: res.win, counts: res.counts, sums: res.sums }).catch(() => {});
  if (pot || paidSum) db.ref("teenpatti/rounds/" + id + "/statsDone").transaction((v) => (v ? undefined : true)).then((sc) => { if (!sc.committed) return; return db.ref("teenpatti/stats").transaction((s) => { s = s || {}; return { bets: (Number(s.bets) || 0) + pot, paid: (Number(s.paid) || 0) + paidSum, rounds: (Number(s.rounds) || 0) + (list.length ? 1 : 0) }; }); }).catch(() => {});
  db.ref("teenpatti/rounds/" + (id - 200)).remove().catch(() => {});
  db.ref("teenpatti/history/" + (id - 120)).remove().catch(() => {});
  return summary;
}
const tpPubCfg = (cfg) => ({ name: cfg.name, chips: cfg.chips, mult: cfg.mult, maxBox: cfg.maxBox, round: TP.ROUND, bet: TP.BET, reveal: TP.REVEAL });

app.post("/teenpatti/state", auth, async (req, res) => {
  try {
    const uid = req.uid, now = Date.now(), id = tpId(now), el = now - id * TP.ROUND;
    const cfg = await tpCfg();
    if (!cfg.enabled) return res.json({ ok: false, code: "DISABLED", error: "اللعبة متوقفة حالياً" });
    db.ref("teenpatti/presence/" + uid).set(now).catch(() => {});
    if (Math.random() < 0.05) db.ref("teenpatti/presence").orderByValue().endAt(now - 3600000).once("value").then((s) => s.forEach((c) => { c.ref.remove().catch(() => {}); })).catch(() => {});
    const prevSum = await tpSettle(id - 1);
    const curSum = el >= TP.REVEAL ? await tpSettle(id) : null;
    const last = curSum || prevSum || null, lastId = last ? last.id : id - 1;
    const [mySnap, lastMine, hist, pres, w, pots, who, prevMine, feedSnap] = await Promise.all([
      db.ref("teenpatti/rounds/" + id + "/bets/" + uid).once("value"),
      db.ref("teenpatti/rounds/" + lastId + "/bets/" + uid).once("value"),
      db.ref("teenpatti/history").orderByKey().limitToLast(12).once("value"),
      db.ref("teenpatti/presence").orderByValue().startAt(now - 20000).once("value"),
      db.ref("economy/wallets/" + uid).once("value"),
      db.ref("teenpatti/rounds/" + id + "/pots").once("value"),
      db.ref("teenpatti/rounds/" + id + "/who").orderByKey().limitToFirst(8).once("value"),
      db.ref("teenpatti/rounds/" + (id - 1) + "/bets/" + uid).once("value"),
      db.ref("teenpatti/rounds/" + id + "/feed").orderByKey().limitToLast(60).once("value"),
    ]);
    const result = el >= TP.BET ? tpPub(await tpResult(id, cfg)) : null;
    const history = []; hist.forEach((c) => { const v = c.val() || {}; history.push({ id: Number(c.key), win: v.win, counts: v.counts, sums: v.sums }); }); history.reverse();
    const bettors = []; who.forEach((c) => { const v = c.val() || {}; bettors.push({ name: v.name || "", photo: v.photo || "" }); });
    const feed = []; feedSnap.forEach((c) => { const v = c.val() || {}; feed.push({ k: c.key, s: v.s, a: v.a, name: v.name || "", photo: v.photo || "", mine: v.u === uid }); });
    const pv = pots.val() || {};
    const lm = lastMine.val();
    res.json({
      ok: true, now, id, el, cfg: tpPubCfg(cfg), my: tpMine(mySnap.val()), prevMy: tpMine(prevMine.val()), pots: [0, 1, 2].map((s) => Number(pv["s" + s]) || 0), bettors,
      result, history, feed, players: Math.max(1, pres.numChildren()), balance: readWallet(w.val()).balance,
      last: last ? { id: last.id, win: last.win, counts: last.counts, sums: last.sums, mult: last.mult, winners: last.winners || [], pot: last.pot || 0, mine: lm ? { bet: tpStake(lm), win: tpWin(lm, { win: last.win, mult: last.mult }) } : null } : null,
    });
  } catch (e) { console.error("[teenpatti/state]", e); res.status(500).json({ ok: false, error: "تعذر تحميل اللعبة" }); }
});

app.post("/teenpatti/bet", auth, async (req, res) => {
  const uid = req.uid; let parts = null;
  try {
    const cfg = await tpCfg();
    if (!cfg.enabled) return res.status(403).json({ ok: false, code: "DISABLED", error: "اللعبة متوقفة حالياً" });
    const slot = Math.floor(Number(req.body && req.body.slot)), amount = Math.floor(Number(req.body && req.body.amount));
    if (!(slot >= 0 && slot <= 2)) return res.status(400).json({ ok: false, error: "اختيار غير صالح" });
    if (cfg.chips.indexOf(amount) < 0) return res.status(400).json({ ok: false, error: "قيمة الرهان غير صالحة" });
    const t0 = Date.now(), id = tpId(t0);
    if (t0 - id * TP.ROUND >= TP.BET - 700) return res.status(409).json({ ok: false, code: "CLOSED", error: "انتهى وقت الاختيار — استنى الجولة الجاية ⏳" });
    const sp = await spend(uid, amount);
    if (!sp.ok) return res.status(402).json({ ok: false, code: "LOW", error: "رصيدك مش كفاية 🪙" });
    parts = { main: sp.main, bonus: sp.bonus };
    if (Date.now() - id * TP.ROUND >= TP.BET) { await refund(uid, parts); parts = null; return res.status(409).json({ ok: false, code: "CLOSED", error: "انتهى وقت الاختيار — استنى الجولة الجاية ⏳" }); }
    const brief = await userBrief(uid).catch(() => ({ name: "", photo: "" }));
    let over = false; const key = "s" + slot;
    const r = await db.ref("teenpatti/rounds/" + id + "/bets/" + uid).transaction((b) => {
      over = false; b = b || { s0: 0, s1: 0, s2: 0, paid: false };
      if (b.paid || (Number(b[key]) || 0) + amount > cfg.maxBox) { over = true; return; }
      b[key] = (Number(b[key]) || 0) + amount; b.name = brief.name; b.photo = brief.photo; return b;
    });
    if (!r.committed || over) { await refund(uid, parts); parts = null; return res.status(409).json({ ok: false, code: "MAX", error: "وصلت للحد الأقصى للرهان على الخانة دي" }); }
    parts = null;
    db.ref("teenpatti/rounds/" + id + "/pots/" + key).transaction((v) => (Number(v) || 0) + amount).catch(() => {});
    db.ref("teenpatti/rounds/" + id + "/who/" + uid).set({ name: brief.name, photo: brief.photo }).catch(() => {});
    db.ref("teenpatti/rounds/" + id + "/feed").push({ s: slot, a: amount, u: uid, name: String(brief.name || "").slice(0, 20), photo: brief.photo || "", t: Date.now() }).catch(() => {});
    res.json({ ok: true, id, my: tpMine(r.snapshot.val()), balance: sp.wallet.balance });
  } catch (e) {
    console.error("[teenpatti/bet]", e);
    if (parts) { try { await refund(uid, parts); } catch (e2) { console.error("[teenpatti/bet] refund failed", uid, parts, e2.message); } }
    res.status(500).json({ ok: false, error: "تعذر تسجيل الرهان — اترد رصيدك" });
  }
});

app.post("/teenpatti/myHistory", auth, async (req, res) => {
  try {
    const s = await db.ref("teenpatti/userLog/" + req.uid).orderByKey().limitToLast(30).once("value");
    const list = []; s.forEach((c) => { const v = c.val() || {}; list.push({ id: Number(c.key), win: v.win, bets: v.bets, bet: v.bet, won: v.won, t: v.t }); });
    list.reverse(); res.json({ ok: true, list });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر تحميل السجل" }); }
});

app.post("/admin/teenpattiStats", auth, adminOnly, async (req, res) => {
  try { const s = (await db.ref("teenpatti/stats").once("value")).val() || {}; res.json({ ok: true, bets: Number(s.bets) || 0, paid: Number(s.paid) || 0, rounds: Number(s.rounds) || 0 }); }
  catch (e) { res.status(500).json({ ok: false, error: "تعذر تحميل الإحصائيات" }); }
});

/* ---------- 🔔 إشعارات الجوال (FCM) ---------- */
const pushKey = (tok) => require("crypto").createHash("sha1").update(String(tok)).digest("hex");
app.post("/registerPush", auth, async (req, res) => {
  try {
    const token = String((req.body || {}).token || "").trim();
    if (token.length < 20 || token.length > 4096) return res.status(400).json({ ok: false, error: "توكن غير صالح" });
    const k = pushKey(token);
    const ownerRef = db.ref("pushOwners/" + k);
    const old = (await ownerRef.once("value")).val();
    if (old && old !== req.uid) await db.ref("pushTokens/" + old + "/" + k).remove().catch(() => {});
    await db.ref("pushTokens/" + req.uid + "/" + k).set({ token, at: Date.now() });
    await ownerRef.set(req.uid);
    try { await admin.messaging().subscribeToTopic([token], "all"); } catch (e) { console.error("[push] subscribe", e.message); }
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ ok: false, error: "تعذر تسجيل الجهاز" }); }
});
function pushPayload(title, body) {
  return {
    notification: { title: String(title || "REAL VOICE").slice(0, 80), body: String(body || "").slice(0, 300) },
    android: { priority: "high", notification: { channelId: "rv_admin", sound: "default" } },
  };
}
/* إشعار رسالة خاصة: بيتأكد إن الرسالة موجودة فعلاً ومن نفس المرسل، ومرة واحدة لكل رسالة */
app.post("/notifyDm", auth, async (req, res) => {
  try {
    const to = String((req.body || {}).to || ""), key = String((req.body || {}).key || "");
    const bad = /[.#$\[\]\/]/;
    if (!to || !key || bad.test(to) || bad.test(key)) return res.status(400).json({ ok: false });
    const tid = [String(req.uid), to].sort().join("__");
    const m = (await db.ref("dms/" + tid + "/" + key).once("value")).val();
    if (!m || m.from !== req.uid || m.to !== to) return res.status(403).json({ ok: false });
    const once = await db.ref("dmPushed/" + key).transaction((v) => (v ? undefined : Date.now()));
    if (!once.committed) return res.json({ ok: true });
    const name = (await db.ref("users/" + req.uid + "/name").once("value")).val() || "مستخدم";
    await pushToUser(to, name + " بعتلك رسالة 💬", m.img ? "📷 صورة" : m.text);
    res.json({ ok: true });
  } catch (e) { console.error("[notifyDm]", e.message); res.status(500).json({ ok: false }); }
});
/* يبعت إشعار جوال لمستخدم واحد (لا يوقف العملية الأساسية لو فشل) */
async function pushToUser(uid, title, body) {
  try {
    const snap = await db.ref("pushTokens/" + uid).once("value");
    const rows = []; snap.forEach((c) => { const v = c.val(); if (v && v.token) rows.push({ k: c.key, t: v.token }); });
    if (!rows.length) return;
    const r = await admin.messaging().sendEachForMulticast(Object.assign({ tokens: rows.map((x) => x.t) }, pushPayload(title, body)));
    const dead = [];
    r.responses.forEach((x, i) => { if (!x.success && x.error && /registration-token-not-registered|invalid-argument|invalid-registration-token/.test(x.error.code || "")) dead.push(rows[i].k); });
    await Promise.all(dead.map((k) => db.ref("pushTokens/" + uid + "/" + k).remove().catch(() => {})));
  } catch (e) { console.error("[pushToUser]", e.message); }
}
const nf = (n) => Number(n).toLocaleString("en-US");
app.post("/admin/pushSend", auth, adminOnly, async (req, res) => {
  try {
    const b = req.body || {};
    const title = String(b.title || "").trim(), body = String(b.body || "").trim();
    if (!title && !body) return res.status(400).json({ ok: false, error: "اكتب عنوان أو نص" });
    if (b.all === true) {
      await admin.messaging().send(Object.assign({ topic: "all" }, pushPayload(title, body)));
      audit({ action: "pushAll", by: req.uid, note: title });
      return res.json({ ok: true, sent: "all" });
    }
    const uid = String(b.uid || "").trim();
    if (!uid) return res.status(400).json({ ok: false, error: "مفيش مستخدم" });
    const snap = await db.ref("pushTokens/" + uid).once("value");
    const rows = []; snap.forEach((c) => { const v = c.val(); if (v && v.token) rows.push({ k: c.key, t: v.token }); });
    if (!rows.length) return res.json({ ok: true, sent: 0, note: "المستخدم ما فتحش التطبيق بالنسخة الجديدة / مش مفعّل الإشعارات" });
    const r = await admin.messaging().sendEachForMulticast(Object.assign({ tokens: rows.map((x) => x.t) }, pushPayload(title, body)));
    const dead = [];
    r.responses.forEach((x, i) => { if (!x.success && x.error && /registration-token-not-registered|invalid-argument|invalid-registration-token/.test(x.error.code || "")) dead.push(rows[i].k); });
    await Promise.all(dead.map((k) => db.ref("pushTokens/" + uid + "/" + k).remove().catch(() => {})));
    res.json({ ok: true, sent: r.successCount, failed: r.failureCount });
  } catch (e) { console.error("[push]", e.message); res.status(500).json({ ok: false, error: "تعذر إرسال الإشعار: " + e.message }); }
});

/* أي مسار غير موجود يرجّع JSON بدل صفحة HTML */
/* ---------- 🎁 تذكير الحضور اليومي من السيرفر (FCM) — بيوصل حتى لو التطبيق مقفول ----------
   - Vercel Cron بينده GET /cron/checkinReminder كل يوم (vercel.json) ومعاه Authorization: Bearer CRON_SECRET.
   - لازم تضيف متغير CRON_SECRET (أي نص عشوائي طويل) في Vercel ← Settings ← Environment Variables.
   - بيبعت بس للي لسه ماسجّلش حضور النهارده وعنده توكن إشعارات. تجربة يدوية: افتح الرابط مع ?key=CRON_SECRET */
async function sendCheckinReminders() {
  if (!(await checkinEnabled())) return { ok: true, skipped: "disabled" };
  const today = dayKey(Date.now());
  const snap = await db.ref("pushTokens").once("value");
  const users = []; snap.forEach((c) => { const rows = []; c.forEach((t) => { const v = t.val(); if (v && v.token) rows.push({ k: t.key, t: v.token }); }); if (rows.length) users.push({ uid: c.key, rows }); });
  const targets = [];
  for (let i = 0; i < users.length; i += 40) {
    await Promise.all(users.slice(i, i + 40).map(async (u) => {
      const last = (await db.ref("users/" + u.uid + "/dailyCheckin/lastDay").once("value")).val();
      if (String(last || "") !== today) u.rows.forEach((r) => targets.push({ uid: u.uid, k: r.k, t: r.t }));
    }));
  }
  let sent = 0, failed = 0; const dead = [];
  for (let i = 0; i < targets.length; i += 500) {
    const part = targets.slice(i, i + 500);
    const r = await admin.messaging().sendEachForMulticast(Object.assign({ tokens: part.map((x) => x.t) }, pushPayload("🎁 مكافأتك اليومية جاهزة", "ادخل سجّل حضورك واستلم هديتك قبل ما تفوتك!")));
    sent += r.successCount; failed += r.failureCount;
    r.responses.forEach((x, j) => { if (!x.success && x.error && /registration-token-not-registered|invalid-argument|invalid-registration-token/.test(x.error.code || "")) dead.push(part[j]); });
  }
  await Promise.all(dead.map((d) => db.ref("pushTokens/" + d.uid + "/" + d.k).remove().catch(() => {})));
  return { ok: true, users: users.length, targets: targets.length, sent, failed };
}
app.get("/cron/checkinReminder", async (req, res) => {
  try {
    const secret = String(process.env.CRON_SECRET || "");
    if (!secret) return res.status(503).json({ ok: false, error: "CRON_SECRET مش متضاف في متغيرات Vercel" });
    const given = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "") || String(req.query.key || "");
    if (given !== secret) return res.status(401).json({ ok: false, error: "غير مصرح" });
    res.json(await sendCheckinReminders());
  } catch (e) { console.error("[cron/checkinReminder]", e); res.status(500).json({ ok: false, error: e.message }); }
});

/* ---------- 🏅 شارات مخصصة (5 أنواع بصور من لوحة التحكم) ----------
   - الأنواع بتتخزن في app_settings/badgeTypes/{1..5} = {name, url, size}  (الأدمن بيكتبها من اللوحة مباشرة)
   - تعيين الشارة لمستخدم: userBadges/{uid} = رقم النوع (1..5)، و0 = إزالة */
app.post("/admin/badgeSet", auth, adminOnly, async (req, res) => {
  try {
    const u = await findUserByAny(req.body && req.body.user);
    if (!u) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const t = Math.floor(Number(req.body && req.body.type));
    if (!(t >= 0 && t <= 5)) return res.status(400).json({ ok: false, error: "نوع الشارة لازم يكون 0 لـ 5" });
    /* الأدمن بيدّي الشارة: بتتضاف للحقيبة وتتركّب فوراً. 0 = بيشيل الشارة المركّبة ويمسح الحقيبة */
    if (t === 0) { await db.ref("userBadges/" + u.uid).set(null); await db.ref("userBadgeOwn/" + u.uid).set(null); }
    else { await db.ref("userBadgeOwn/" + u.uid + "/" + t).set(true); await db.ref("userBadges/" + u.uid).set(t); }
    audit({ action: t ? "badgeSet" : "badgeRemove", adminUid: req.uid, targetUid: u.uid, note: String(t) });
    res.json({ ok: true, uid: u.uid, type: t });
  } catch (e) { console.error("[badgeSet]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ العملية" }); }
});

/* ---------- 💞 نظام CB: ارتباط بين شخصين (لشخص واحد بس) ----------
   - المرسل بيدفع 5000 عملة قبل ما الطلب يتبعت. الرفض بيرجّع الـ 5000، والقبول بيربطهم.
   - الطلب بيتبعت كرسالة خاصة في dms (نفس مكان الرسايل)، وكل البيانات دي للسيرفر بس (الرولز مقفولة). */
const CB_PRICE = 5000;
async function cbPartner(uid) { return (await db.ref("cbPairs/" + uid).once("value")).val() || null; }
app.post("/cb/request", auth, async (req, res) => {
  let parts = null;
  try {
    const me = req.uid;
    const target = await findUserByAny(req.body && req.body.user);
    if (!target) return res.status(404).json({ ok: false, error: "مفيش مستخدم بالـ ID ده" });
    const to = target.uid;
    if (to === me) return res.status(400).json({ ok: false, error: "مينفعش ترتبط بنفسك" });
    if ((await cbPartner(me)) || (await cbPartner(to))) return res.status(409).json({ ok: false, error: "أحد الطرفين مرتبط بالفعل" });
    if ((await db.ref("cbOut/" + me).once("value")).exists()) return res.status(409).json({ ok: false, error: "عندك طلب مستني رد" });
    if ((await db.ref("cbIn/" + to).once("value")).exists()) return res.status(409).json({ ok: false, error: "الشخص ده عنده طلب مستني رد" });
    const sp = await spend(me, CB_PRICE);
    if (!sp.ok) return res.status(402).json({ ok: false, code: "LOW", error: "رصيدك مش كفاية (5000 عملة)" });
    parts = { main: sp.main, bonus: sp.bonus };
    const reqRef = db.ref("cbReq").push();
    const rid = reqRef.key;
    await reqRef.set({ from: me, to, status: "pending", t: Date.now(), paid: CB_PRICE, parts });
    await db.ref("cbOut/" + me).set(rid);
    await db.ref("cbIn/" + to).set(rid);
    const tid = [me, to].sort().join("__");
    const key = db.ref("dms/" + tid).push().key;
    await db.ref("dms/" + tid + "/" + key).set({ from: me, to, text: "💞 طلب ارتباط CB — افتح صفحة CB عشان توافق أو ترفض", cbReq: rid, t: Date.now() });
    const who = (await userBrief(me).catch(() => ({ name: "" }))).name || "حد";
    pushToUser(to, "💞 طلب ارتباط CB", who + " عايز يرتبط بيك").catch(() => {});
    res.json({ ok: true, reqId: rid, balance: sp.wallet.balance });
  } catch (e) {
    console.error("[cb/request]", e);
    if (parts) { try { await refund(req.uid, parts); } catch (e2) { console.error("[cb/request] refund", e2.message); } }
    res.status(500).json({ ok: false, error: "تعذر إرسال الطلب، اترد رصيدك" });
  }
});
app.post("/cb/respond", auth, async (req, res) => {
  try {
    const me = req.uid, rid = String((req.body && req.body.reqId) || ""), accept = !!(req.body && req.body.accept);
    if (!rid) return res.status(400).json({ ok: false, error: "طلب غير صالح" });
    const r = (await db.ref("cbReq/" + rid).once("value")).val();
    if (!r || r.status !== "pending" || r.to !== me) return res.status(404).json({ ok: false, error: "الطلب ده مش موجود أو اتعالج" });
    const brief = await userBrief(me).catch(() => ({ name: "" }));
    if (accept) {
      if ((await cbPartner(me)) || (await cbPartner(r.from))) return res.status(409).json({ ok: false, error: "أحد الطرفين مرتبط بالفعل" });
      await db.ref("cbPairs/" + me).set(r.from);
      await db.ref("cbPairs/" + r.from).set(me);
      await db.ref("cbReq/" + rid + "/status").set("accepted");
      await db.ref("cbStats/pairs").transaction((v) => (Number(v) || 0) + 1);
      pushToUser(r.from, "💞 اتقبل طلب الارتباط", (brief.name || "") + " وافق عليك").catch(() => {});
    } else {
      await db.ref("cbReq/" + rid + "/status").set("rejected");
      await refund(r.from, r.parts || { main: 0, bonus: 0 });
      pushToUser(r.from, "💔 الطلب اترفض", "اتردّلك الـ 5000 عملة").catch(() => {});
    }
    await db.ref("cbOut/" + r.from).remove();
    await db.ref("cbIn/" + me).remove();
    res.json({ ok: true, accepted: accept });
  } catch (e) { console.error("[cb/respond]", e); res.status(500).json({ ok: false, error: "تعذر تنفيذ الرد" }); }
});
app.post("/cb/cancel", auth, async (req, res) => {
  try {
    const me = req.uid;
    const rid = (await db.ref("cbOut/" + me).once("value")).val();
    if (!rid) return res.status(404).json({ ok: false, error: "مفيش طلب مستني" });
    const r = (await db.ref("cbReq/" + rid).once("value")).val();
    if (!r || r.status !== "pending") return res.status(409).json({ ok: false, error: "الطلب اتعالج بالفعل" });
    await db.ref("cbReq/" + rid + "/status").set("cancelled");
    await refund(me, r.parts || { main: 0, bonus: 0 });
    await db.ref("cbOut/" + me).remove();
    await db.ref("cbIn/" + r.to).remove();
    res.json({ ok: true });
  } catch (e) { console.error("[cb/cancel]", e); res.status(500).json({ ok: false, error: "تعذر إلغاء الطلب" }); }
});
app.post("/cb/unlink", auth, async (req, res) => {
  try {
    const me = req.uid, p = await cbPartner(me);
    if (!p) return res.status(404).json({ ok: false, error: "مش مرتبط بحد" });
    await db.ref("cbLive/" + me).remove(); await db.ref("cbLive/" + p).remove();
    await db.ref("cbPairs/" + me).remove();
    await db.ref("cbPairs/" + p).remove();
    await db.ref("cbStats/pairs").transaction((v) => Math.max(0, (Number(v) || 0) - 1));
    res.json({ ok: true });
  } catch (e) { console.error("[cb/unlink]", e); res.status(500).json({ ok: false, error: "تعذر فك الارتباط" }); }
});
app.post("/cb/state", auth, async (req, res) => {
  try {
    const me = req.uid;
    const pUid = await cbPartner(me);
    const partner = pUid ? { uid: pUid, ...(await userBrief(pUid).catch(() => ({ name: "", photo: "" }))) } : null;
    const outId = (await db.ref("cbOut/" + me).once("value")).val();
    const inId = (await db.ref("cbIn/" + me).once("value")).val();
    const incoming = inId ? { reqId: inId, ...(await userBrief((await db.ref("cbReq/" + inId + "/from").once("value")).val()).catch(() => ({ name: "", photo: "" }))) } : null;
    const total = Number((await db.ref("cbStats/pairs").once("value")).val()) || 0;
    const pk = pUid ? [me, pUid].sort().join("__") : "";
    const days = pk ? (Number((await db.ref("cbDays/" + pk).once("value")).val()) || 0) : 0;
    res.json({ ok: true, partner, outgoing: !!outId, incoming, total, price: CB_PRICE, days });
  } catch (e) { console.error("[cb/state]", e); res.status(500).json({ ok: false, error: "تعذر تحميل CB" }); }
});

app.use((req, res) => res.status(404).json({ ok: false, error: "المسار غير موجود: " + req.method + " " + req.path }));

/* Vercel: بيستورد الـ app كـ serverless function (مفيش listen). Railway/محلي: بيشتغل عادي. */
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, "0.0.0.0", () => console.log("REAL VOICE server on :" + PORT));
}

module.exports = app;
