/* ==========================================================
   REAL VOICE — admin-ui.js
   طبقة الواجهة: تجميع الأقسام، الأيقونات، الاختصارات السريعة،
   البحث السريع، الشريط السفلي، الأرقام التنبيهية.
   بتشتغل فوق admin.js من غير ما تغيّر منطقه.
   ========================================================== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var qs = function (s, r) { return (r || document).querySelector(s); };
  var qsa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- الأيقونات (SVG خطّي، 24×24) ---------- */
  var I = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.2.7 3.5 2.6 3.5 5.7"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    flag: '<path d="M5 21V4M5 4h11l-1.5 4L16 12H5"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M7.5 8a2.5 2.5 0 1 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 1 1 0 5"/>',
    volume: '<path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    frame: '<rect x="3" y="3" width="18" height="18" rx="3"/><rect x="7.5" y="7.5" width="9" height="9" rx="1.5"/>',
    car: '<path d="M5 16.5V12l1.8-4.6A2 2 0 0 1 8.7 6h6.6a2 2 0 0 1 1.9 1.4L19 12v4.5M3.5 16.5h17M7.5 16.5v2M16.5 16.5v2M8 13h.01M16 13h.01"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
    store: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
    medal: '<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="m21 16-5-5-8 8"/>',
    star: '<path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    coins: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
    card: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>',
    building: '<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 10h4a1 1 0 0 1 1 1v10M2.5 21h19M8 8h3M8 12h3M8 16h3"/>',
    reset: '<path d="M4 12a8 8 0 1 1 2.6 5.9M4 18v-5h5"/>',
    gamepad: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7.5 10.5v4M5.5 12.5h4M15.5 11h.01M18 13.5h.01"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>',
    trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5a2.5 2.5 0 0 0 3 3.5M16 6h3.5a2.5 2.5 0 0 1-3 3.5M12 14v4M8.5 20h7"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    shield: '<path d="M12 3 5 6v5.5c0 4.4 3 7.9 7 9.5 4-1.6 7-5.1 7-9.5V6z"/><path d="m9 12 2 2 4-4"/>',
    landmark: '<path d="M3 9.5 12 4l9 5.5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M8 9v11"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.3 17 3 12 3zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01"/>',
    bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15zM10 21h4"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    scroll: '<path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 8h6M9 12h6M9 16h4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    logout: '<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M16 8l4 4-4 4M20 12H9"/>',
    chev: '<path d="m9 6 6 6-6 6"/>'
  };
  function ic(n, c) { return '<svg class="ic ' + (c || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || "") + "</svg>"; }

  /* ---------- تعريف الأقسام والمجموعات (مصدر واحد لكل التنقل) ---------- */
  var SEC = {
    dash: ["نظرة عامة", "home", "احصائيات ملخص الرئيسية"],
    users: ["المستخدمون", "users", "حسابات عملات رصيد منح خصم id"],
    bans: ["المحظورون", "ban", "حظر فك حظر"],
    rooms: ["الغرف", "mic", "غرفة مقاعد صوت"],
    reports: ["البلاغات", "flag", "بلاغ شكوى"],
    store: ["إدارة المتجر", "store", "متجر شراء حقيبة"],
    gifts: ["الهدايا", "gift", "هدية اضافة سعر"],
    frames: ["الإطارات", "frame", "اطار صورة غرفة"],
    entrances: ["الدخوليات", "car", "دخولية عربية"],
    emotions: ["الموشن", "smile", "ايموجي حركة"],
    badges: ["الشارات", "medal", "شارة"],
    sounds: ["الأصوات", "volume", "صوت mp3"],
    roombg: ["خلفيات الغرف", "image", "خلفية"],
    grant: ["منح إطار / دخولية", "star", "منح اهداء"],
    topup: ["طلبات الشحن", "card", "شحن تحويل موافقة رفض باقات"],
    agents: ["وكلاء الشحن", "briefcase", "وكيل"],
    hostagency: ["وكالات المضيفين", "building", "وكالة مضيف"],
    levels: ["المستويات والتارجت", "trophy", "مستوى ثروة جاذبية تصفير تارجت ماس"],
    resetcoins: ["تصفير العملات", "reset", "تصفير"],
    games: ["الألعاب", "gamepad", "لعبة teen patti كراش"],
    lucky: ["هدايا الحظ", "dice", "حظ"],
    cup: ["الكاس", "trophy", "كأس بطولة"],
    checkin: ["الحضور اليومي", "calendar", "تسجيل حضور مكافأة"],
    superadmins: ["السوبر أدمن", "shield", "سوبر ادمن"],
    gm: ["المدير العام", "landmark", "مدير عام gm"],
    bd: ["فريق BD", "users", "bd"],
    banners: ["البنرات", "layout", "بنر اعلان"],
    theme: ["الألوان", "palette", "ثيم الوان"],
    notif: ["الإشعارات", "bell", "اشعار رسالة"],
    settings: ["الإعدادات", "sliders", "اعدادات"],
    audit: ["سجل الإدارة", "scroll", "سجل لوج"]
  };
  var GROUPS = [
    { id: "home", t: "الرئيسية", i: "home", h: "#a78bfa", s: ["dash"] },
    { id: "people", t: "المجتمع", i: "users", h: "#60a5fa", s: ["users", "levels", "bans", "rooms", "reports"] },
    { id: "store", t: "المتجر والمحتوى", i: "store", h: "#fbbf24", s: ["store", "gifts", "frames", "entrances", "emotions", "badges", "sounds", "roombg", "grant"] },
    { id: "money", t: "المالية", i: "coins", h: "#34d399", s: ["topup", "agents", "hostagency", "resetcoins"] },
    { id: "play", t: "الألعاب والفعاليات", i: "gamepad", h: "#f472b6", s: ["games", "lucky", "cup", "checkin"] },
    { id: "team", t: "الفريق", i: "shield", h: "#c084fc", s: ["superadmins", "gm", "bd"] },
    { id: "app", t: "التطبيق", i: "sliders", h: "#22d3ee", s: ["banners", "theme", "notif", "settings", "audit"] }
  ];
  var groupOf = {};
  GROUPS.forEach(function (g) { g.s.forEach(function (k) { groupOf[k] = g; }); });

  /* أول حقل يتفتح عليه المؤشر عند الاختصار */
  var FOCUS = { users: "#u-q", gifts: "#g-name", banners: "#b-url", grant: "#gr-user", notif: "#nf-u", agents: "#ag-user" };

  /* مربعات الرئيسية */
  var TILES = ["topup", "reports", "users", "rooms", "gifts", "banners", "grant", "notif", "agents", "games", "theme", "settings"];

  var cur = "dash", lastIn = {}, store;
  try { store = window.localStorage; } catch (e) { store = null; }
  function sget(k, d) { try { return JSON.parse(store.getItem(k)) || d; } catch (e) { return d; } }
  function sset(k, v) { try { store.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- بناء الواجهة ---------- */
  function slBtn(k) {
    var s = SEC[k];
    return '<button class="sl" type="button" data-go="' + k + '">' + ic(s[1], "sm") + "<span>" + s[0] + '</span><span class="bdg inl" data-badge="' + k + '" data-n="0"></span></button>';
  }
  function build() {
    /* القائمة الجانبية */
    $("side-nav").innerHTML = GROUPS.map(function (g) {
      if (g.s.length === 1) {
        return '<div class="sg" style="--g:' + g.h + '"><button class="sg-head sl" type="button" data-go="' + g.s[0] + '" style="padding:9px 10px">' + ic(g.i) + "<span>" + g.t + "</span></button></div>";
      }
      return '<div class="sg" data-g="' + g.id + '" style="--g:' + g.h + '"><button class="sg-head" type="button" data-toggle="' + g.id + '">' + ic(g.i) + "<span>" + g.t + '</span><span class="bdg inl" data-gbadge="' + g.id + '" data-n="0"></span>' + ic("chev", "chev") + '</button><div class="sg-list">' + g.s.map(slBtn).join("") + "</div></div>";
    }).join("");

    /* الشريط السفلي */
    var dockG = ["home", "people", "store", "money"].map(function (id) { return GROUPS.filter(function (g) { return g.id === id; })[0]; });
    $("dock").innerHTML = dockG.map(function (g) {
      return '<button class="dk" type="button" data-group="' + g.id + '">' + ic(g.i) + "<span>" + g.t.split(" ")[0] + '</span><span class="bdg" data-gbadge="' + g.id + '" data-n="0"></span></button>';
    }).join("") + '<button class="dk" type="button" id="dock-more">' + ic("grid") + "<span>المزيد</span></button>";

    /* ورقة المزيد */
    $("sheet-body").innerHTML = GROUPS.map(function (g) {
      return '<h4 style="--g:' + g.h + '">' + ic(g.i, "sm") + g.t + '</h4><div class="sheet-grid" style="--g:' + g.h + '">' + g.s.map(function (k) {
        return '<button class="sl" type="button" data-go="' + k + '">' + ic(SEC[k][1]) + "<span>" + SEC[k][0] + "</span></button>";
      }).join("") + "</div>";
    }).join("");

    /* أيقونات ثابتة + أيقونات القائمة الجاهزة في HTML */
    qsa("[data-ic]").forEach(function (el) { el.outerHTML = ic(el.dataset.ic); });
    $("ic-search").innerHTML = ic("search");
    $("ic-search2").innerHTML = ic("search", "sm");
    $("ic-plus").innerHTML = ic("plus");
    $("ic-out").innerHTML = ic("logout", "sm");
    $("ic-brand").innerHTML = ic("mic");
    $("ic-login").innerHTML = ic("mic", "");
    $("ic-cmd").innerHTML = ic("search");

    /* الرئيسية: الاختصارات */
    var dash = qs('[data-sec="dash"]');
    var box = document.createElement("div");
    box.innerHTML =
      '<div class="sec-h"><b>اختصارات سريعة</b></div><div class="quick" id="quick">' +
      TILES.map(function (k) {
        var g = groupOf[k];
        return '<button class="tile" type="button" data-go="' + k + '" data-focus="1" style="--g:' + g.h + '"><span class="chip">' + ic(SEC[k][1]) + "</span><span>" + SEC[k][0] + '</span><span class="bdg" data-badge="' + k + '" data-n="0"></span></button>';
      }).join("") + '</div><div id="recent-wrap" class="hidden"><div class="sec-h"><b>آخر ما فتحته</b></div><div class="recent" id="recent"></div></div><div class="sec-h"><b>الأرقام</b></div>';
    dash.insertBefore(box, dash.firstChild);
  }

  /* ---------- التنقل ---------- */
  function renderSubtabs(g) {
    var el = $("subtabs");
    el.innerHTML = g.s.length > 1 ? g.s.map(function (k) {
      return '<button class="stb" type="button" data-go="' + k + '">' + ic(SEC[k][1], "sm") + "<span>" + SEC[k][0] + '</span><span class="bdg inl" data-badge="' + k + '" data-n="0"></span></button>';
    }).join("") : "";
    el.dataset.g = g.id;
    refreshBadges();
  }
  function markDupTitles(k) {
    var sec = qs('[data-sec="' + k + '"]');
    if (!sec || sec.dataset.dupDone) return;
    sec.dataset.dupDone = "1";
    var h = qs(".card h2", sec);
    if (!h || h.id) return;
    var norm = function (s) { return s.replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, ""); };
    var a = norm(h.textContent), b = norm(SEC[k][0]);
    if (a && b && (a.indexOf(b) > -1 || b.indexOf(a) > -1)) h.classList.add("dup");
  }
  function afterGo(k) {
    var g = groupOf[k] || GROUPS[0];
    cur = k; lastIn[g.id] = k;
    $("top-ic").style.setProperty("--g", g.h);
    $("top-ic").innerHTML = ic(SEC[k][1]);
    $("top-crumb").textContent = g.s.length > 1 ? g.t : "REAL VOICE";
    $("top-title").textContent = SEC[k][0];
    document.title = SEC[k][0] + " — لوحة REAL VOICE";
    if ($("subtabs").dataset.g !== g.id) renderSubtabs(g);
    qsa(".dk[data-group]").forEach(function (b) { b.classList.toggle("on", b.dataset.group === g.id); });
    qsa(".sg").forEach(function (d) { if (d.dataset.g === g.id) d.classList.add("open"); });
    var on = qs(".stb.on", $("subtabs")); if (on && on.scrollIntoView) on.scrollIntoView({ inline: "center", block: "nearest" });
    markDupTitles(k);
    closeAll();
    window.scrollTo(0, 0);
    if (k !== "dash") {
      var r = sget("rv_recent", []).filter(function (x) { return x !== k; }); r.unshift(k); sset("rv_recent", r.slice(0, 6));
    }
    sset("rv_last", k);
    try { history.replaceState(null, "", "#" + k); } catch (e) {}
    renderRecent();
  }
  function renderRecent() {
    var r = sget("rv_recent", []).filter(function (k) { return SEC[k]; }).slice(0, 5);
    var w = $("recent-wrap"); if (!w) return;
    w.classList.toggle("hidden", !r.length);
    $("recent").innerHTML = r.map(function (k) { return '<button class="stb" type="button" data-go="' + k + '">' + ic(SEC[k][1], "sm") + "<span>" + SEC[k][0] + "</span></button>"; }).join("");
  }

  /* ---------- أرقام التنبيه ---------- */
  function refreshBadges() {
    var n = { topup: 0, reports: 0 };
    try { n.topup = Object.keys(TP || {}).filter(function (k) { return TP[k] && TP[k].status === "pending"; }).length; } catch (e) {}
    try { n.reports = Object.keys(RP || {}).filter(function (k) { return RP[k] && RP[k].status !== "resolved"; }).length; } catch (e) {}
    var gb = { money: n.topup, people: n.reports };
    qsa("[data-badge]").forEach(function (b) { var v = n[b.dataset.badge] || 0; b.dataset.n = v; b.textContent = v > 99 ? "99+" : v; });
    qsa("[data-gbadge]").forEach(function (b) { var v = gb[b.dataset.gbadge] || 0; b.dataset.n = v; b.textContent = v > 99 ? "99+" : v; });
  }

  /* ---------- البحث السريع ---------- */
  var cmdItems = [], cmdSel = 0;
  function cmdRender() {
    var q = $("cmd-q").value.trim().toLowerCase();
    var toks = q.split(/\s+/).filter(Boolean);
    var items = [];
    Object.keys(SEC).forEach(function (k) {
      var hay = (SEC[k][0] + " " + groupOf[k].t + " " + SEC[k][2]).toLowerCase();
      if (toks.every(function (t) { return hay.indexOf(t) > -1; })) items.push({ k: k });
    });
    if (q.length >= 2) {
      var isId = /^\d{4,}$/.test(q);
      items.push({ user: q, label: (isId ? "فتح المستخدم برقم " : "بحث عن «") + esc(q) + (isId ? "" : "» في المستخدمين") });
    }
    cmdItems = items; cmdSel = 0;
    $("cmd-list").innerHTML = items.length ? items.map(function (it, i) {
      if (it.user) return '<button class="ci' + (i ? "" : " sel") + '" type="button" data-i="' + i + '" style="--g:#60a5fa">' + ic("users") + "<span>" + it.label + "</span><small>المستخدمون</small></button>";
      var g = groupOf[it.k];
      return '<button class="ci' + (i ? "" : " sel") + '" type="button" data-i="' + i + '" style="--g:' + g.h + '">' + ic(SEC[it.k][1]) + "<span>" + SEC[it.k][0] + "</span><small>" + g.t + "</small></button>";
    }).join("") : '<div class="cmd-empty">مفيش نتيجة</div>';
  }
  function cmdPick(i) {
    var it = cmdItems[i]; if (!it) return;
    closeAll();
    if (it.user) {
      window.go("users");
      setTimeout(function () { var u = $("u-q"); u.value = it.user; u.dispatchEvent(new Event("input", { bubbles: true })); }, 60);
    } else { window.go(it.k); focusFirst(it.k); }
  }
  function openCmd() {
    closeAll(); $("cmd").classList.remove("hidden"); $("cmd-q").value = ""; cmdRender();
    setTimeout(function () { $("cmd-q").focus(); }, 30);
  }
  function focusFirst(k) {
    var s = FOCUS[k]; if (!s) return;
    setTimeout(function () { var e = qs(s); if (e && e.focus) e.focus({ preventScroll: true }); }, 80);
  }

  /* ---------- نوافذ ---------- */
  function closeAll() {
    $("cmd").classList.add("hidden");
    $("qa-pop").classList.add("hidden");
    $("sheet").classList.add("hidden");
    $("sheet-bg").classList.add("hidden");
  }
  function openSheet() {
    closeAll();
    $("sheet-who").textContent = ($("who") || {}).textContent || "";
    $("sheet").classList.remove("hidden"); $("sheet-bg").classList.remove("hidden");
  }

  /* ---------- الأحداث ---------- */
  function bind() {
    document.addEventListener("click", function (e) {
      var t = e.target;
      var tg = t.closest("[data-toggle]");
      if (tg) { tg.parentNode.classList.toggle("open"); return; }
      var dg = t.closest(".dk[data-group]");
      if (dg) { var g = GROUPS.filter(function (x) { return x.id === dg.dataset.group; })[0]; var k = lastIn[g.id] || g.s[0]; window.go(k); return; }
      if (t.closest("#dock-more")) { openSheet(); return; }
      var go = t.closest("[data-go]");
      if (go && !go.closest("#nav")) {
        window.go(go.dataset.go);
        if (go.dataset.focus) focusFirst(go.dataset.go);
        return;
      }
      var ci = t.closest(".ci"); if (ci) { cmdPick(+ci.dataset.i); return; }
      if (t.closest("#btn-search") || t.closest("#side-search")) { openCmd(); return; }
      if (t.closest("#btn-plus")) { var p = $("qa-pop"), was = p.classList.contains("hidden"); closeAll(); if (was) p.classList.remove("hidden"); return; }
      if (t.closest("#sheet-out")) { $("logout").click(); return; }
      if (t === $("cmd") || t === $("sheet-bg")) { closeAll(); return; }
      if (!t.closest("#qa-pop")) $("qa-pop").classList.add("hidden");
    });
    document.addEventListener("keydown", function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) { e.preventDefault(); openCmd(); return; }
      if (e.key === "Escape") { closeAll(); return; }
      if ($("cmd").classList.contains("hidden")) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        var n = cmdItems.length; if (!n) return;
        cmdSel = (cmdSel + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
        qsa(".ci").forEach(function (b, i) { b.classList.toggle("sel", i === cmdSel); if (i === cmdSel) b.scrollIntoView({ block: "nearest" }); });
      } else if (e.key === "Enter") { e.preventDefault(); cmdPick(cmdSel); }
    });
    $("cmd-q").addEventListener("input", cmdRender);
    window.addEventListener("hashchange", function () {
      var k = location.hash.slice(1); if (SEC[k] && k !== cur) window.go(k);
    });
  }

  /* ---------- تشغيل ---------- */
  function init() {
    build(); bind();
    var origGo = window.go;
    window.go = function (k) { if (!SEC[k]) k = "dash"; origGo(k); afterGo(k); };
    var start = location.hash.slice(1);
    window.go(SEC[start] ? start : "dash");
    setInterval(function () { if (!$("app").classList.contains("hidden")) refreshBadges(); }, 2500);
    /* بعد تسجيل الدخول: ارجع لآخر قسم كنت فيه */
    var restored = false;
    firebase.auth().onAuthStateChanged(function (u) {
      if (!u || restored) return; restored = true;
      var last = sget("rv_last", "dash");
      if (typeof last === "string" && SEC[last] && !SEC[start]) setTimeout(function () { window.go(last); }, 400);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
