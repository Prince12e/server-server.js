/* REAL VOICE — Railway server (Express + Firebase Admin + Agora)
 * Endpoints: /rtc-token  /initWallet /gifts /sendGift /luckySend /buyEntrance /buyFrame
 *            /convertDiamonds /dailyCheckinStatus /dailyCheckin /topupRequest
 *            /admin/approveTopup /admin/rejectTopup
 * ENV: FIREBASE_SERVICE_ACCOUNT (JSON كامل), AGORA_APP_ID, AGORA_APP_CERTIFICATE,
 *      FIREBASE_DATABASE_URL (اختياري), PORT (Railway بيحطه تلقائي)
 */
"use strict";
const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");
const { RtcTokenBuilder, RtcRole } = require("agora-token");

/* ---------- Firebase Admin ---------- */
let svc;
try { svc = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || ""); }
catch (e) { console.error("❌ FIREBASE_SERVICE_ACCOUNT مش موجود أو مش JSON صحيح"); process.exit(1); }
if (svc.private_key) svc.private_key = svc.private_key.replace(/\\n/g, "\n");
admin.initializeApp({
  credential: admin.credential.cert(svc),
  databaseURL: process.env.FIREBASE_DATABASE_URL || "https://real-voice-aec71-default-rtdb.firebaseio.com"
});
const db = admin.database();
const now = () => Date.now();

const app = express();
app.use(cors({ origin: true, methods: ["GET", "POST", "OPTIONS"], allowedHeaders: ["Content-Type", "Authorization"] }));
app.use(express.json({ limit: "3mb" }));

/* ---------- helpers ---------- */
class ApiError extends Error { constructor(msg, code, status) { super(msg); this.code = code; this.status = status || 400; } }
const wrap = (fn) => async (req, res) => {
  try { res.json(Object.assign({ ok: true }, await fn(req, req.uid)) ); }
  catch (e) {
    if (e instanceof ApiError) return res.status(e.status).json({ ok: false, code: e.code, error: e.message });
    console.error("[error]", req.path, e && e.stack || e);
    const detail = process.env.HIDE_ERRORS === "1" ? "" : " — " + String(e && e.message || e).slice(0, 160);
    res.status(500).json({ ok: false, code: "SERVER", error: "خطأ في السيرفر" + detail });
  }
};
async function auth(req, res, next) {
  const h = req.headers.authorization || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!t) return res.status(401).json({ ok: false, code: "AUTH", error: "غير مسجّل دخول" });
  try { req.uid = (await admin.auth().verifyIdToken(t)).uid; next(); }
  catch (e) { res.status(401).json({ ok: false, code: "AUTH", error: "جلسة منتهية — سجّل دخول من جديد" }); }
}
async function requireAdmin(uid) {
  const v = (await db.ref("users/" + uid + "/isAdmin").once("value")).val();
  if (v !== true) throw new ApiError("مش مسموح — الحساب ده مش أدمن", "FORBIDDEN", 403);
}
const num = (v, d) => { v = Number(v); return Number.isFinite(v) ? v : (d || 0); };
const val = async (p) => (await db.ref(p).once("value")).val();
function normWallet(w) {
  if (typeof w === "number" || typeof w === "string") w = { balance: num(w) }; /* محافظ قديمة كانت رقم بس */
  w = (w && typeof w === "object") ? w : {};
  return Object.assign({}, w, {
    balance: Math.max(0, num(w.balance != null ? w.balance : w.coins)),
    senderBonusBalance: Math.max(0, num(w.senderBonusBalance)),
    recipientRewardBalance: Math.max(0, num(w.recipientRewardBalance)),
    diamonds: Math.max(0, num(w.diamonds))
  });
}
/* معاملة آمنة على المحفظة. fn(w) بتعدّل w وترجع w، أو ترمي ApiError */
async function walletTx(uid, fn) {
  let err = null;
  const r = await db.ref("economy/wallets/" + uid).transaction((cur) => {
    err = null;
    const isNull = cur === null;
    const w = normWallet(cur);
    try { return fn(w) || w; }
    catch (e) { err = e; return isNull ? w : undefined; }
  });
  if (err) throw err;
  if (!r.committed) throw new ApiError("تعذر تنفيذ العملية، حاول تاني", "TX");
  return normWallet(r.snapshot.val());
}
async function audit(o) { try { await db.ref("adminAuditLogs").push(Object.assign({ createdAt: now() }, o)); } catch (e) { /* */ } }
/* يوم القاهرة YYYY-MM-DD */
const dayKey = (t) => new Date(t || now()).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });

/* ---------- health ---------- */
app.get("/", (q, r) => r.json({ ok: true, name: "realvoice-server", time: now() }));
app.get("/health", (q, r) => r.json({ ok: true }));

/* ---------- Agora token ---------- */
async function rtcToken(req, res) {
  try {
    const appId = process.env.AGORA_APP_ID, cert = process.env.AGORA_APP_CERTIFICATE;
    if (!appId || !cert) return res.status(500).json({ ok: false, error: "AGORA_APP_ID / AGORA_APP_CERTIFICATE مش متضبطين على Railway" });
    const src = Object.assign({}, req.query, req.body || {});
    const channelName = String(src.channelName || "").slice(0, 64);
    const uid = Math.floor(num(src.uid));
    if (!channelName || !(uid > 0)) return res.status(400).json({ ok: false, error: "channelName و uid مطلوبين" });
    const role = String(src.role || "publisher") === "audience" ? RtcRole.SUBSCRIBER : RtcRole.PUBLISHER;
    const ttl = 6 * 3600, exp = Math.floor(now() / 1000) + ttl;
    const token = RtcTokenBuilder.buildTokenWithUid(appId, cert, channelName, uid, role, exp, exp);
    res.json({ ok: true, token, appId, uid, channelName, expiresIn: ttl });
  } catch (e) { console.error(e); res.status(500).json({ ok: false, error: "فشل إنشاء التوكن" }); }
}
app.get("/rtc-token", auth, rtcToken);
app.post("/rtc-token", auth, rtcToken);

/* ---------- wallet ---------- */
app.post("/initWallet", auth, wrap(async (req, uid) => {
  const w = await walletTx(uid, (w) => w);
  return { balance: w.balance, diamonds: w.diamonds, senderBonusBalance: w.senderBonusBalance };
}));

app.post("/gifts", auth, wrap(async () => ({ gifts: (await val("gifts")) || {} })));

/* ---------- send gift (عادية) ---------- */
async function loadGift(giftId) {
  const g = await val("gifts/" + String(giftId).replace(/[.#$\[\]\/]/g, ""));
  if (!g || g.active === false) throw new ApiError("الهدية غير متاحة", "GIFT");
  return g;
}
async function diamondShare(g, price, qty) {
  const st = (await val("app_settings")) || {};
  let pct = g.recvPct != null ? num(g.recvPct, 100) : (st.diamondPct != null ? num(st.diamondPct, 100) : 100);
  pct = Math.min(100, Math.max(0, pct));
  return Math.floor(price * qty * pct / 100);
}
app.post("/sendGift", auth, wrap(async (req, uid) => {
  const { roomId, toUid, giftId } = req.body || {};
  if (!roomId || !toUid || !giftId) throw new ApiError("بيانات ناقصة");
  const g = await loadGift(giftId);
  const price = Math.max(0, Math.floor(num(g.price != null ? g.price : g.p)));
  if (g.type === "lucky" || (g.luck && g.luck.enabled)) { if (String(toUid) !== uid) throw new ApiError("هدايا الحظ بتتبعت من /luckySend", "LUCKY"); }
  if (!(await val("rooms/" + String(roomId).replace(/[.#$\[\]\/]/g, "")))) throw new ApiError("الغرفة غير متاحة", "ROOM");
  const gain = await diamondShare(g, price, 1);
  const w = await walletTx(uid, (w) => {
    if (w.senderBonusBalance + w.balance < price) throw new ApiError("رصيدك غير كافٍ", "INSUFFICIENT");
    const fromBonus = Math.min(w.senderBonusBalance, price);
    w.senderBonusBalance -= fromBonus; w.balance -= (price - fromBonus);
    if (String(toUid) === uid) w.diamonds += gain;
    return w;
  });
  if (String(toUid) !== uid && gain > 0) {
    try { await walletTx(String(toUid), (r) => { r.diamonds += gain; return r; }); }
    catch (e) { await walletTx(uid, (s) => { s.balance += price; return s; }); throw e; }
  }
  await db.ref("giftLog").push({ from: uid, to: String(toUid), roomId: String(roomId), giftId: String(giftId), price, diamonds: gain, t: now() }).catch(() => {});
  return { balance: w.balance, senderBonusBalance: w.senderBonusBalance, diamonds: gain };
}));

/* ---------- lucky gifts (بديل Cloud Function luckySend) ---------- */
app.post("/luckySend", auth, wrap(async (req, uid) => {
  const { txId, roomId, toUid, giftId } = req.body || {};
  const qty = Math.min(100, Math.max(1, Math.floor(num((req.body || {}).qty, 1))));
  if (!txId || !roomId || !toUid || !giftId) throw new ApiError("بيانات ناقصة");
  const ls = (await val("luckySettings")) || {};
  const st = (await val("app_settings")) || {};
  if (!(ls.enabled === true || st.luckyGiftsEnabled === true)) throw new ApiError("نظام هدايا الحظ متوقف مؤقتاً", "FEATURE_DISABLED");
  const g = await loadGift(giftId);
  const luck = g.luck || {};
  if (!luck.enabled || !Array.isArray(luck.odds) || !luck.odds.length) throw new ApiError("دي مش هدية حظ", "GIFT");
  if (String(toUid) === uid) throw new ApiError("مينفعش ترسل هدية حظ لنفسك", "RECIPIENT");
  if (!(await val("rooms/" + String(roomId).replace(/[.#$\[\]\/]/g, "")))) throw new ApiError("المستلم غير متواجد داخل الغرفة", "RECIPIENT");
  const key = String(txId).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 80);
  if (!key) throw new ApiError("txId غير صالح");
  const txRef = db.ref("luckyTx/" + uid + "/" + key);
  const claim = await txRef.transaction((c) => (c ? undefined : { status: "pending", t: now() }));
  if (!claim.committed) {
    const ex = (await txRef.once("value")).val() || {};
    if (ex.status === "done" && ex.result) return ex.result;
    throw new ApiError("العملية قيد المعالجة", "PENDING");
  }
  try {
    const price = Math.max(0, Math.floor(num(g.price != null ? g.price : g.p)));
    const cost = price * qty;
    const gain = await diamondShare(Object.assign({}, g, { recvPct: 100 }), price, qty);
    /* السحب */
    let w = await walletTx(uid, (w) => {
      if (w.senderBonusBalance + w.balance < cost) throw new ApiError("رصيدك غير كافٍ", "INSUFFICIENT");
      const fromBonus = Math.min(w.senderBonusBalance, cost);
      w.senderBonusBalance -= fromBonus; w.balance -= (cost - fromBonus);
      return w;
    });
    /* السحب العشوائي */
    const odds = luck.odds.map((o) => ({ mult: Math.max(0, num(o.mult)), pct: Math.max(0, num(o.pct)) })).filter((o) => o.pct > 0);
    const total = odds.reduce((s, o) => s + o.pct, 0) || 100;
    let wanted = 0, lastMult = 0;
    for (let i = 0; i < qty; i++) {
      let r = require("crypto").randomInt(0, 1000000) / 1000000 * total, pick = odds[odds.length - 1];
      for (const o of odds) { if (r < o.pct) { pick = o; break; } r -= o.pct; }
      wanted += Math.floor(price * pick.mult); lastMult = pick.mult;
    }
    let payout = wanted, capped = false;
    const cap = num((ls.general || {}).maxPayoutPerSend || (ls.general || {}).maxPayout, 0);
    if (cap > 0 && payout > cap) { payout = cap; capped = true; }
    if (payout > 0) w = await walletTx(uid, (s) => { s.balance += payout; return s; });
    if (gain > 0) await walletTx(String(toUid), (r) => { r.diamonds += gain; return r; });
    const result = { ok: true, balance: w.balance, senderBonusBalance: w.senderBonusBalance, payout, wanted, capped, refunded: 0, mult: qty === 1 ? lastMult : undefined, diamonds: gain };
    await txRef.set({ status: "done", result, t: now() });
    return result;
  } catch (e) { await txRef.remove().catch(() => {}); throw e; }
}));

/* ---------- convert diamonds ---------- */
app.post("/convertDiamonds", auth, wrap(async (req, uid) => {
  const amount = Math.floor(num((req.body || {}).amount));
  if (!(amount > 0)) throw new ApiError("اكتب عدد الماسات");
  let rate = num(await val("app_settings/diamondToCoin"), 0.5); if (!(rate > 0)) rate = 0.5;
  const gained = Math.floor(amount * rate);
  if (!(gained > 0)) throw new ApiError("المبلغ صغير جداً للتحويل");
  const w = await walletTx(uid, (w) => {
    if (w.diamonds < amount) throw new ApiError("رصيد الماسات غير كافٍ", "INSUFFICIENT");
    w.diamonds -= amount; w.balance += gained; return w;
  });
  return { diamonds: w.diamonds, balance: w.balance, gained };
}));

/* ---------- grants (frames / entrances) ---------- */
async function grantItem(uid, kind, id, item, days) {
  const base = kind === "frame" ? "users/" + uid + "/profileFrames/" : "users/" + uid + "/entrances/";
  const d = Math.floor(num(days));
  const rec = Object.assign({ id, name: item.name || "", imageUrl: item.imageUrl || "", grantedAt: now(), expiresAt: d > 0 ? now() + d * 86400000 : 0 },
    kind === "entrance" ? { soundUrl: item.soundUrl || "", durationSec: num(item.durationSec, 5) } : {});
  ["mode", "opacity", "bgDim"].forEach((k) => { if (item[k] != null) rec[k] = item[k]; });
  await db.ref(base + id).set(rec);
  return rec;
}
async function buyItem(uid, kind, id) {
  id = String(id || "").replace(/[.#$\[\]\/]/g, "");
  if (!id) throw new ApiError("العنصر غير موجود");
  const path = kind === "frame" ? "profileFrames/catalog/" : "app_settings/entrances/";
  const item = await val(path + id);
  if (!item || item.active === false || item.forSale !== true) throw new ApiError("العنصر غير متاح للشراء");
  const price = Math.max(0, Math.floor(num(item.price)));
  const own = await val("users/" + uid + (kind === "frame" ? "/profileFrames/" : "/entrances/") + id);
  if (own && (!num(own.expiresAt) || num(own.expiresAt) > now())) throw new ApiError("إنت مالك العنصر ده بالفعل", "OWNED");
  const w = await walletTx(uid, (w) => {
    if (w.balance < price) throw new ApiError("رصيدك غير كافٍ — اشحن رصيدك أولاً", "INSUFFICIENT");
    w.balance -= price; return w;
  });
  await grantItem(uid, kind, id, item, item.days);
  return { balance: w.balance };
}
app.post("/buyEntrance", auth, wrap((req, uid) => buyItem(uid, "entrance", (req.body || {}).entranceId)));
app.post("/buyFrame", auth, wrap((req, uid) => buyItem(uid, "frame", (req.body || {}).frameId)));

/* ---------- daily check-in (7 أيام) ---------- */
const DEFAULT_CK = [1000, 2000, 3000, 5000, 8000, 12000, 20000].map((a) => ({ type: "coins", amount: a }));
async function ckRewards() {
  const v = await val("app_settings/checkinRewards");
  const arr = Array.isArray(v) ? v : (v && typeof v === "object" ? Object.keys(v).sort().map((k) => v[k]) : []);
  const out = [];
  for (let i = 0; i < 7; i++) {
    const r = arr[i];
    if (!r || typeof r !== "object") { out.push(DEFAULT_CK[i]); continue; }
    if (r.type === "frame" || r.type === "entrance") {
      const it = await val((r.type === "frame" ? "profileFrames/catalog/" : "app_settings/entrances/") + String(r.id || "").replace(/[.#$\[\]\/]/g, ""));
      if (it) { out.push({ type: r.type, id: r.id, name: it.name || r.name || "", imageUrl: it.imageUrl || "", days: Math.floor(num(r.days)) }); continue; }
    }
    out.push({ type: "coins", amount: Math.max(0, Math.floor(num(r.amount, DEFAULT_CK[i].amount))) });
  }
  return out;
}
function ckState(c, today) {
  c = c || {};
  const yest = dayKey(now() - 86400000);
  let streak = Math.max(0, Math.floor(num(c.streak)));
  const claimedToday = c.lastDate === today;
  if (!claimedToday && c.lastDate !== yest) streak = 0;
  if (!claimedToday && streak >= 7) streak = 0;
  return { streak, claimedToday };
}
app.post("/dailyCheckinStatus", auth, wrap(async (req, uid) => {
  const today = dayKey();
  const [c, rewards, histSnap] = await Promise.all([val("users/" + uid + "/checkin"), ckRewards(), db.ref("checkinLog/" + uid).orderByChild("t").limitToLast(30).once("value")]);
  const st = ckState(c, today);
  const history = Object.values(histSnap.val() || {}).sort((a, b) => b.t - a.t);
  return { today, streak: st.streak, claimedToday: st.claimedToday, nextDay: st.claimedToday ? null : st.streak + 1, rewards, history };
}));
app.post("/dailyCheckin", auth, wrap(async (req, uid) => {
  const today = dayKey();
  let day = 0;
  const tx = await db.ref("users/" + uid + "/checkin").transaction((c) => {
    const st = ckState(c, today);
    if (st.claimedToday) return undefined;
    day = st.streak + 1;
    return { streak: day, lastDate: today, updatedAt: now() };
  });
  if (!tx.committed) throw new ApiError("استلمت مكافأة النهارده بالفعل", "CLAIMED");
  const reward = (await ckRewards())[day - 1];
  let balance;
  try {
    if (reward.type === "coins") balance = (await walletTx(uid, (w) => { w.balance += reward.amount; return w; })).balance;
    else {
      const it = await val((reward.type === "frame" ? "profileFrames/catalog/" : "app_settings/entrances/") + reward.id);
      await grantItem(uid, reward.type, String(reward.id), it || reward, reward.days);
      balance = (await walletTx(uid, (w) => w)).balance;
    }
  } catch (e) { await db.ref("users/" + uid + "/checkin").set({ streak: day - 1, lastDate: dayKey(now() - 86400000 * 2) }); throw e; }
  await db.ref("checkinLog/" + uid).push(Object.assign({}, reward, { day, t: now() }));
  return { day, reward, balance };
}));

/* ---------- topup ---------- */
const DEFAULT_PKGS = [50, 100, 250, 500, 1000, 2500].map((p) => ({ id: "p" + p, coins: p * 1000, price: p }));
async function findPackage(id) {
  const v = await val("app_settings/topupPackages");
  let arr = Array.isArray(v) ? v : (v && typeof v === "object" ? Object.values(v) : []);
  arr = arr.filter((p) => p && num(p.coins) > 0 && num(p.price) > 0).map((p, i) => ({ id: String(p.id || "p" + i), coins: Math.floor(num(p.coins)), price: num(p.price) }));
  if (!arr.length) arr = DEFAULT_PKGS;
  return arr.find((p) => p.id === String(id));
}
app.post("/topupRequest", auth, wrap(async (req, uid) => {
  const { packageId, screenshot } = req.body || {};
  const pkg = await findPackage(packageId);
  if (!pkg) throw new ApiError("الباقة غير موجودة");
  if (typeof screenshot !== "string" || !/^data:image\/(png|jpe?g|webp);base64,/i.test(screenshot) || screenshot.length > 2500000) throw new ApiError("صورة التحويل غير صالحة أو كبيرة جداً");
  const mine = Object.values((await val("userTopups/" + uid)) || {}).filter((t) => t && t.status === "pending");
  if (mine.length >= 3) throw new ApiError("عندك 3 طلبات قيد المراجعة — استنى لحد ما تتراجع", "LIMIT");
  const id = db.ref("topups").push().key;
  const name = (await val("publicProfiles/" + uid + "/name")) || (await val("users/" + uid + "/name")) || "مستخدم";
  const rec = { id, uid, name: String(name).slice(0, 60), packageId: pkg.id, coins: pkg.coins, price: pkg.price, status: "pending", createdAt: now() };
  await db.ref().update({ ["topups/" + id]: rec, ["userTopups/" + uid + "/" + id]: rec, ["topupShots/" + id]: screenshot });
  return { id };
}));
async function reviewTopup(req, uid, approve) {
  await requireAdmin(uid);
  const id = String((req.body || {}).id || "").replace(/[.#$\[\]\/]/g, "");
  if (!id) throw new ApiError("رقم الطلب مطلوب");
  const tx = await db.ref("topups/" + id).transaction((t) => (t && t.status === "pending" ? Object.assign(t, { status: approve ? "approved" : "rejected", reviewedBy: uid, reviewedAt: now() }) : undefined));
  if (!tx.committed) throw new ApiError("الطلب مش موجود أو اتراجع قبل كده", "STATE");
  const t = tx.snapshot.val();
  let newBalance = null;
  if (approve) {
    try { newBalance = (await walletTx(t.uid, (w) => { w.balance += Math.floor(num(t.coins)); return w; })).balance; }
    catch (e) { await db.ref("topups/" + id + "/status").set("pending"); throw e; }
  }
  await db.ref().update({ ["userTopups/" + t.uid + "/" + id + "/status"]: t.status, ["userTopups/" + t.uid + "/" + id + "/reviewedAt"]: now() });
  await audit({ action: approve ? "approveTopup" : "rejectTopup", targetUid: t.uid, by: uid, delta: approve ? t.coins : 0, newBalance, note: id });
  return { id, status: t.status, balance: newBalance };
}
app.post("/admin/approveTopup", auth, wrap((req, uid) => reviewTopup(req, uid, true)));
app.post("/admin/rejectTopup", auth, wrap((req, uid) => reviewTopup(req, uid, false)));

app.use((req, res) => res.status(404).json({ ok: false, error: "endpoint غير موجود: " + req.path }));
const PORT = process.env.PORT || 8080;
app.listen(PORT, "0.0.0.0", () => console.log("✅ realvoice-server on :" + PORT));
