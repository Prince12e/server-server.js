/* REAL VOICE — قسم الألعاب + لعبة LUCKY 77 🎰
   - بيتحمّل بعد script.js وبيستخدم RV_BRIDGE (api / toast / me / settings).
   - ترتيب الألعاب وإظهارها/إخفاؤها من لوحة التحكم ← 🎮 الألعاب (app_settings/games).
   - النتيجة والرصيد كلهم من السيرفر (/lucky77/state و /lucky77/bet) — الواجهة بتعرض بس. */
(function () {
  "use strict";
  var B = window.RV_BRIDGE;
  if (!B) { return; }
  var ROUND = 30000, BET = 20000, REVEAL = 27500;
  var BASE = "games/lucky77/";
  var SYM = {
    cherry: { img: BASE + "cherry.webp", name: "الكرز" },
    watermelon: { img: BASE + "watermelon.webp", name: "البطيخ" },
    seven: { img: BASE + "seven.webp", name: "السبعة" },
    bell: { emoji: "🔔", name: "الجرس" },
    star: { emoji: "⭐", name: "النجمة" }
  };
  var OUTER = ["cherry", "watermelon", "cherry", "watermelon", "seven", "cherry", "watermelon", "bell", "cherry", "watermelon", "seven", "star"];
  var INNER = [1, 1.2, 1, 1.5, 1, 2, 1, 1.2];
  var SEG_COL = { cherry: "#13a58c", watermelon: "#c0348f", seven: "#6d28d9", bell: "#d99a0b", star: "#2f6fe0" };
  var IN_COL = { "1": "#4650d4", "1.2": "#9a3ad0", "1.5": "#f59e0b", "2": "#ef4444" };
  var CHIP_COL = [["#2f8f6f", "#bff3dd"], ["#2f6fe0", "#cfe3ff"], ["#8b3ff0", "#e5d3ff"], ["#d9534a", "#ffd9d4"], ["#d99a0b", "#fff0c4"], ["#0e9aa7", "#c9f6fa"]];
  var BOXES = ["cherry", "seven", "watermelon"];

  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString("en-US"); }
  function short(n) { n = Number(n || 0); return n >= 1000 ? (n % 1000 === 0 ? n / 1000 : (n / 1000).toFixed(1)) + "k" : String(n); }
  function symHtml(s, cls) { var d = SYM[s] || {}; return d.img ? '<img class="' + (cls || "") + '" src="' + d.img + '" alt="" draggable="false">' : '<span class="' + (cls || "") + ' em">' + (d.emoji || "?") + "</span>"; }
  function spendable() { var m = B.me() || {}; return (Number(m.coins) || 0) + (Number(m.senderBonusBalance) || 0); }

  /* ================= CSS ================= */
  var CSS = [
    ".rvg-ov{position:fixed;inset:0;z-index:360;display:none;font-family:inherit;direction:rtl;-webkit-tap-highlight-color:transparent;user-select:none}",
    ".rvg-ov.on{display:block}",
    /* قائمة الألعاب */
    "#rvg-list{background:rgba(8,3,20,.62);backdrop-filter:blur(3px)}",
    "#rvg-list .sh{position:absolute;left:0;right:0;bottom:0;max-width:560px;margin:0 auto;background:linear-gradient(180deg,#2a0e4d,#14072b);border-radius:24px 24px 0 0;border:1px solid rgba(255,215,120,.28);border-bottom:0;padding:14px 16px calc(18px + env(safe-area-inset-bottom));color:#fff;animation:rvgUp .25s ease-out}",
    "@keyframes rvgUp{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}",
    "#rvg-list .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}",
    "#rvg-list h3{margin:0;font-size:19px;font-weight:900;color:#ffd978}",
    ".rvg-x{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:16px;font-weight:900;cursor:pointer}",
    ".rvg-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}",
    ".rvg-tile{position:relative;border:0;background:rgba(255,255,255,.07);border-radius:18px;padding:10px 6px 9px;color:#fff;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:7px;border:1px solid rgba(255,255,255,.1)}",
    ".rvg-tile:active{transform:scale(.96)}",
    ".rvg-tile img.ic{width:74px;height:74px;border-radius:18px;object-fit:cover;box-shadow:0 5px 14px rgba(0,0,0,.45)}",
    ".rvg-tile .ph{width:74px;height:74px;border-radius:18px;display:grid;place-items:center;font-size:34px;background:linear-gradient(135deg,#4b2a86,#2a1458)}",
    ".rvg-tile b{font-size:12.5px;font-weight:800;text-align:center;line-height:1.2}",
    ".rvg-tile .soon{position:absolute;top:6px;left:6px;background:#ffb02e;color:#2b1a00;font-size:10px;font-weight:900;padding:2px 7px;border-radius:99px}",
    ".rvg-tile.dim{opacity:.6}",
    ".rvg-empty{grid-column:1/-1;text-align:center;color:#c9b6ee;padding:24px 0;font-size:14px}",
    /* اللعبة */
    "#rvg-game{background:radial-gradient(120% 70% at 50% 0%,#5a1b92 0%,#2c0d57 45%,#150531 100%);overflow:hidden}",
    "#rvg-game .wrap{position:absolute;inset:0;max-width:520px;margin:0 auto;display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top)) 10px calc(8px + env(safe-area-inset-bottom));color:#fff}",
    ".rvg-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px}",
    ".rvg-pill{display:flex;align-items:center;gap:6px;background:rgba(0,0,0,.35);border:1px solid rgba(255,215,120,.35);border-radius:99px;padding:6px 12px;font-weight:900;font-size:13px}",
    ".rvg-circ{width:42px;height:42px;border-radius:50%;border:2px solid rgba(255,215,120,.6);background:linear-gradient(135deg,#8b3ff0,#5b21b6);color:#fff;font-size:18px;font-weight:900;display:grid;place-items:center;cursor:pointer;flex:none}",
    ".rvg-title{flex:1;text-align:center;font-weight:900;font-size:17px;color:#ffd978;text-shadow:0 2px 8px rgba(0,0,0,.6);display:flex;flex-direction:column;line-height:1.1}",
    ".rvg-title small{font-size:10.5px;color:#d9c6ff;font-weight:700}",
    ".rvg-banner{margin:8px 0 2px;border-radius:99px;padding:7px 14px;text-align:center;font-weight:900;font-size:13px;color:#3a2200;background:linear-gradient(180deg,#fff2b8,#ffd25a);border:2px solid #3b82f6;box-shadow:0 3px 12px rgba(0,0,0,.4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rvg-wheelbox{position:relative;flex:1 1 auto;min-height:0;display:grid;place-items:center;margin:2px 0}",
    ".rvg-wheel{position:relative;width:min(100%,46vh);aspect-ratio:1;filter:drop-shadow(0 10px 22px rgba(0,0,0,.55))}",
    ".rvg-wheel svg{width:100%;height:100%;overflow:visible;display:block}",
    ".rvg-spin{transform-origin:200px 200px;will-change:transform}",
    ".rvg-center{position:absolute;left:50%;top:50%;width:25%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;display:grid;place-items:center;font-weight:900;color:#fff;font-size:min(8.5vw,40px);text-shadow:0 2px 4px rgba(0,0,0,.6);pointer-events:none}",
    ".rvg-center small{display:block;font-size:.34em;line-height:1;margin-top:-.15em}",
    ".rvg-center.lock{font-size:min(5vw,24px)}",
    ".rvg-boxes,.rvg-chips,.rvg-hist{direction:ltr}",
    ".rvg-boxes{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-top:4px}",
    ".rvg-box{position:relative;border-radius:16px;overflow:hidden;background:linear-gradient(180deg,#3d1472,#220a46);border:2.5px solid #f3c34d;cursor:pointer;padding:0;color:#fff;font:inherit;display:flex;flex-direction:column;transition:transform .12s,box-shadow .2s}",
    ".rvg-box:active{transform:scale(.97)}",
    ".rvg-box .fx{position:absolute;top:3px;right:8px;font-weight:900;font-size:19px;color:#ffd978;text-shadow:0 2px 3px rgba(0,0,0,.7);z-index:2}",
    ".rvg-box .pic{height:min(14vw,66px);display:grid;place-items:center;padding-top:10px}",
    ".rvg-box .pic img{height:100%;width:auto;max-width:70%;object-fit:contain;filter:drop-shadow(0 3px 4px rgba(0,0,0,.5))}",
    ".rvg-box .stk{display:flex;gap:2px;justify-content:center;min-height:15px;margin:2px 0 3px}",
    ".rvg-box .stk i{width:15px;height:15px;border-radius:50%;border:2px dashed rgba(255,255,255,.85)}",
    ".rvg-box .amt{background:linear-gradient(180deg,#ef4444,#b91c1c);text-align:center;font-weight:900;font-size:16px;padding:4px 0 5px}",
    ".rvg-box.win{box-shadow:0 0 0 3px #fff6c9,0 0 26px 6px #ffd24a;animation:rvgPulse .7s ease-in-out infinite alternate;background:linear-gradient(180deg,#7a3bd0,#4a1a8c)}",
    ".rvg-box.lose{opacity:.55}",
    "@keyframes rvgPulse{to{transform:scale(1.03)}}",
    ".rvg-box.shut{filter:saturate(.7)}",
    ".rvg-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px}",
    ".rvg-bal{display:flex;align-items:center;gap:7px;background:linear-gradient(180deg,#4a1f86,#2a0f55);border:2px solid #f3c34d;border-radius:99px;padding:4px 14px 4px 5px;font-weight:900;font-size:19px;min-width:0}",
    ".rvg-coin{width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff4b0,#f5b400 60%,#b97800);display:grid;place-items:center;font-size:15px;color:#a15d00;flex:none;box-shadow:0 2px 5px rgba(0,0,0,.5)}",
    ".rvg-chips{display:flex;gap:7px;align-items:center}",
    ".rvg-chip{--a:#2f8f6f;--b:#bff3dd;width:46px;height:46px;border-radius:50%;border:0;padding:0;background:radial-gradient(circle,var(--a) 0 52%,transparent 53%),repeating-conic-gradient(var(--b) 0 12deg,var(--a) 12deg 30deg);color:#fff;font:900 11.5px/1 inherit;display:grid;place-items:center;text-shadow:0 1px 2px rgba(0,0,0,.8);cursor:pointer;box-shadow:0 3px 6px rgba(0,0,0,.5);transition:transform .15s;flex:none}",
    ".rvg-chip.sel{transform:translateY(-6px) scale(1.14);box-shadow:0 0 0 3px #ffe58a,0 0 18px 4px rgba(255,214,90,.9)}",
    ".rvg-hist{margin-top:8px;display:flex;gap:6px;align-items:center;background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.14);border-radius:99px;padding:5px 9px;overflow:hidden;min-height:46px}",
    ".rvg-h{position:relative;width:34px;height:34px;flex:none;display:grid;place-items:center}",
    ".rvg-h img{max-width:100%;max-height:100%;object-fit:contain}",
    ".rvg-h .em{font-size:22px}",
    ".rvg-h u{position:absolute;bottom:-3px;right:-4px;text-decoration:none;font-size:10px;font-weight:900;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000}",
    ".rvg-h .nw{position:absolute;top:-8px;left:-4px;background:#22c55e;color:#fff;font-size:8.5px;font-weight:900;padding:1px 5px;border-radius:99px}",
    ".rvg-fly{position:absolute;pointer-events:none;font-weight:900;font-size:22px;color:#ffe58a;text-shadow:0 2px 6px #000;animation:rvgFly 1.4s ease-out forwards;z-index:5}",
    "@keyframes rvgFly{from{transform:translateY(0);opacity:1}to{transform:translateY(-70px);opacity:0}}",
    /* نافذة النتيجة */
    "#rvg-res{z-index:372;background:rgba(5,0,15,.55)}",
    ".rvg-card{position:absolute;left:50%;top:50%;width:min(88vw,380px);transform:translate(-50%,-50%);background:linear-gradient(180deg,#7b2cbf,#4a1a8c);border:4px solid #f3c34d;border-radius:22px;padding:0 0 14px;color:#fff;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.6);overflow:hidden;animation:rvgPop .35s cubic-bezier(.2,1.4,.4,1)}",
    "@keyframes rvgPop{from{transform:translate(-50%,-50%) scale(.6);opacity:0}to{transform:translate(-50%,-50%) scale(1);opacity:1}}",
    ".rvg-card .rays{height:150px;display:grid;place-items:center;background:radial-gradient(circle,rgba(255,236,150,.95) 0,rgba(255,170,40,.45) 38%,transparent 70%),repeating-conic-gradient(rgba(255,214,90,.35) 0 10deg,transparent 10deg 20deg)}",
    ".rvg-card .rays img{height:104px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))}",
    ".rvg-card .rays .em{font-size:78px}",
    ".rvg-card .rays small{position:absolute;margin-top:112px;font-weight:900;color:#fff;text-shadow:0 2px 4px #000;font-size:15px}",
    ".rvg-card .row{display:flex;justify-content:space-between;align-items:center;padding:9px 18px;font-weight:900;font-size:17px;background:rgba(0,0,0,.22)}",
    ".rvg-card .row .w{color:#ffe58a;display:flex;align-items:center;gap:6px;font-size:20px}",
    ".rvg-card .row .w.lose{color:#d6c4f5;font-size:15px}",
    ".rvg-wins{display:flex;justify-content:center;gap:14px;margin:14px 8px 4px;flex-wrap:wrap}",
    ".rvg-wn{width:84px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;font-weight:800}",
    ".rvg-wn .av{width:60px;height:60px;border-radius:10px;border:3px solid #f3c34d;background:#2a1458 center/cover;display:grid;place-items:center;font-size:26px;position:relative}",
    ".rvg-wn .md{position:absolute;bottom:-10px;font-size:18px}",
    ".rvg-wn .cn{background:rgba(0,0,0,.35);border-radius:99px;padding:2px 8px;display:flex;align-items:center;gap:3px;margin-top:6px;font-size:12.5px}",
    ".rvg-wn .nm{max-width:84px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e6d8ff}",
    ".rvg-card .rid{margin-top:10px;font-size:11.5px;color:#cdb6f5;font-weight:700}",
    /* القائمة (شرح / سجل) */
    "#rvg-menu{z-index:371;background:rgba(5,0,15,.6)}",
    "#rvg-menu .sh{position:absolute;left:0;right:0;bottom:0;max-width:560px;margin:0 auto;max-height:82vh;display:flex;flex-direction:column;background:linear-gradient(180deg,#2a0e4d,#14072b);border-radius:24px 24px 0 0;border:1px solid rgba(255,215,120,.28);border-bottom:0;padding:14px 16px calc(16px + env(safe-area-inset-bottom));color:#fff;animation:rvgUp .25s ease-out}",
    ".rvg-tabs{display:flex;gap:8px;margin:2px 0 10px}",
    ".rvg-tabs button{flex:1;border:0;border-radius:12px;padding:9px;font:inherit;font-weight:900;color:#fff;background:rgba(255,255,255,.1);cursor:pointer}",
    ".rvg-tabs button.on{background:linear-gradient(135deg,#f59e0b,#ef4444)}",
    ".rvg-sc{overflow:auto;font-size:13.5px;line-height:1.75;color:#ece2ff}",
    ".rvg-sc h4{margin:12px 0 4px;color:#ffd978;font-size:14.5px}",
    ".rvg-sc ul{margin:0;padding:0 18px 0 0}",
    ".rvg-hl{display:grid;grid-template-columns:34px 1fr auto;gap:8px;align-items:center;padding:7px 4px;border-bottom:1px solid rgba(255,255,255,.08)}",
    ".rvg-hl .win{color:#ffe58a;font-weight:900}.rvg-hl .no{color:#b9a3e0}",
    ".rvg-hl small{display:block;color:#b9a3e0;font-size:11px}"
  ].join("\n");
  function injectCss() { if ($("rvg-css")) return; var s = document.createElement("style"); s.id = "rvg-css"; s.textContent = CSS; document.head.appendChild(s); }

  /* ================= قائمة الألعاب ================= */
  var BUILTIN = { lucky77: { name: "LUCKY 77", icon: BASE + "icon.webp", open: openLucky } };
  function gamesCfg() {
    var s = B.settings() || {}, g = s.games, out = [];
    if (g && typeof g === "object") {
      Object.keys(g).forEach(function (k) {
        var v = g[k]; if (!v || typeof v !== "object") return;
        if (v.enabled === false) return;
        var b = BUILTIN[k];
        out.push({ id: k, name: String(v.name || (b && b.name) || k), icon: v.icon || (b && b.icon) || "", order: Number(v.order) || 99, soon: !!v.soon || (!b), b: b });
      });
    }
    if (!g || typeof g !== "object" || (!g.lucky77 && !Object.keys(g).length)) out.push({ id: "lucky77", name: BUILTIN.lucky77.name, icon: BUILTIN.lucky77.icon, order: 1, soon: false, b: BUILTIN.lucky77 });
    out.sort(function (a, b) { return a.order - b.order; });
    return out;
  }
  function ensureList() {
    if ($("rvg-list")) return;
    var d = document.createElement("div"); d.id = "rvg-list"; d.className = "rvg-ov";
    d.innerHTML = '<div class="sh"><div class="hd"><h3>🎮 الألعاب</h3><button class="rvg-x" id="rvg-list-x" type="button">✕</button></div><div class="rvg-grid" id="rvg-grid"></div></div>';
    document.body.appendChild(d);
    d.addEventListener("click", function (e) { if (e.target === d || e.target.id === "rvg-list-x") closeList(); });
    $("rvg-grid").addEventListener("click", function (e) {
      var t = e.target.closest("[data-g]"); if (!t) return;
      var id = t.getAttribute("data-g"), g = gamesCfg().filter(function (x) { return x.id === id; })[0];
      if (!g) return;
      if (g.soon || !g.b) { B.toast("🎮 " + g.name + " — قريباً"); return; }
      closeList(); g.b.open();
    });
  }
  function openList() {
    injectCss(); ensureList();
    var list = gamesCfg();
    $("rvg-grid").innerHTML = list.length ? list.map(function (g) {
      var ic = g.icon ? '<img class="ic" src="' + esc(g.icon) + '" alt="" draggable="false">' : '<div class="ph">🎮</div>';
      return '<button class="rvg-tile' + (g.soon ? " dim" : "") + '" type="button" data-g="' + esc(g.id) + '">' + (g.soon ? '<span class="soon">قريباً</span>' : "") + ic + "<b>" + esc(g.name) + "</b></button>";
    }).join("") : '<div class="rvg-empty">مفيش ألعاب متاحة دلوقتي — قريباً 🎮</div>';
    $("rvg-list").classList.add("on");
  }
  function closeList() { var l = $("rvg-list"); if (l && l.classList.contains("on")) { l.classList.remove("on"); return true; } return false; }

  /* ================= LUCKY 77 ================= */
  var G = { on: false, off: 0, st: null, chips: [500, 2500, 5000, 25000], sel: 2, mult: { cherry: 2, seven: 8, watermelon: 2 }, my: { cherry: 0, seven: 0, watermelon: 0 }, pend: 0, rid: 0, spunId: 0, shownId: 0, outRot: 0, inRot: 0, tmr: null, tryRes: 0, tryRev: 0, beat: 0, polling: null, spinning: false, hist: [], players: 1, lastWin: null, resTmr: null };
  var wheelBuilt = false;

  function pol(r, deg) { var a = (deg - 90) * Math.PI / 180; return [200 + r * Math.cos(a), 200 + r * Math.sin(a)]; }
  function sector(r1, r2, a0, a1) {
    var p1 = pol(r2, a0), p2 = pol(r2, a1), p3 = pol(r1, a1), p4 = pol(r1, a0);
    return "M" + p1[0].toFixed(2) + " " + p1[1].toFixed(2) + "A" + r2 + " " + r2 + " 0 0 1 " + p2[0].toFixed(2) + " " + p2[1].toFixed(2) + "L" + p3[0].toFixed(2) + " " + p3[1].toFixed(2) + "A" + r1 + " " + r1 + " 0 0 0 " + p4[0].toFixed(2) + " " + p4[1].toFixed(2) + "Z";
  }
  function wheelSvg() {
    var o = "", i, mid, p;
    o += '<circle cx="200" cy="200" r="199" fill="#f3c34d"/><circle cx="200" cy="200" r="190" fill="#7c2a9e"/>';
    o += '<g class="rvg-spin" id="rvg-outer">';
    for (i = 0; i < 12; i++) {
      mid = i * 30 + 15; p = pol(152, mid);
      o += '<path d="' + sector(112, 188, i * 30, i * 30 + 30) + '" fill="' + SEG_COL[OUTER[i]] + '" stroke="#ffe08a" stroke-width="2.2"/>';
      var d = SYM[OUTER[i]];
      if (d.img) o += '<image href="' + d.img + '" x="' + (p[0] - 27) + '" y="' + (p[1] - 27) + '" width="54" height="54" preserveAspectRatio="xMidYMid meet" transform="rotate(' + mid + " " + p[0].toFixed(1) + " " + p[1].toFixed(1) + ')"/>';
      else o += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 11).toFixed(1) + '" font-size="32" text-anchor="middle" transform="rotate(' + mid + " " + p[0].toFixed(1) + " " + (p[1]).toFixed(1) + ')">' + d.emoji + "</text>";
    }
    o += "</g>";
    o += '<g class="rvg-spin" id="rvg-inner">';
    for (i = 0; i < 8; i++) {
      mid = i * 45 + 22.5; p = pol(84, mid);
      o += '<path d="' + sector(52, 110, i * 45, i * 45 + 45) + '" fill="' + IN_COL[String(INNER[i])] + '" stroke="#ffe08a" stroke-width="2"/>';
      o += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 6).toFixed(1) + '" font-size="17" font-weight="900" fill="#fff" stroke="rgba(0,0,0,.35)" stroke-width=".6" text-anchor="middle" transform="rotate(' + mid + " " + p[0].toFixed(1) + " " + p[1].toFixed(1) + ')">x' + INNER[i] + "</text>";
    }
    o += "</g>";
    o += '<circle cx="200" cy="200" r="52" fill="#f3c34d"/><circle cx="200" cy="200" r="44" fill="url(#rvgc)"/>';
    o += '<defs><radialGradient id="rvgc" cx="50%" cy="38%"><stop offset="0" stop-color="#ff9a5a"/><stop offset="1" stop-color="#c2410c"/></radialGradient></defs>';
    o += '<path d="M200 6 C186 6 178 18 178 28 C178 42 192 56 200 66 C208 56 222 42 222 28 C222 18 214 6 200 6Z" fill="#ef2f4f" stroke="#ffe08a" stroke-width="3"/><circle cx="200" cy="26" r="7" fill="#ffd0d8"/>';
    return '<svg viewBox="-8 -8 416 416" xmlns="http://www.w3.org/2000/svg">' + o + "</svg>";
  }

  function buildGame() {
    injectCss();
    if ($("rvg-game")) return;
    var d = document.createElement("div"); d.id = "rvg-game"; d.className = "rvg-ov";
    d.innerHTML =
      '<div class="wrap">' +
      '<div class="rvg-top"><button class="rvg-circ" id="rvg-close" type="button" aria-label="إغلاق">✕</button>' +
      '<div class="rvg-title">LUCKY 77 🎰<small id="rvg-round">الجولة —</small></div>' +
      '<div class="rvg-pill" id="rvg-players">👥 1</div>' +
      '<button class="rvg-circ" id="rvg-menu-btn" type="button" aria-label="القائمة">☰</button></div>' +
      '<div class="rvg-banner" id="rvg-banner">🌟 أهلاً بيك في LUCKY 77 — ضع رهانك قبل ما الوقت يخلص!</div>' +
      '<div class="rvg-wheelbox"><div class="rvg-wheel" id="rvg-wheel"></div></div>' +
      '<div class="rvg-boxes" id="rvg-boxes"></div>' +
      '<div class="rvg-bar"><div class="rvg-bal"><span class="rvg-coin">★</span><span id="rvg-bal">0</span></div><div class="rvg-chips" id="rvg-chips"></div></div>' +
      '<div class="rvg-hist" id="rvg-hist"></div>' +
      "</div>";
    document.body.appendChild(d);
    $("rvg-wheel").innerHTML = wheelSvg() + '<div class="rvg-center" id="rvg-center">★</div>';
    wheelBuilt = true;
    $("rvg-close").addEventListener("click", closeGame);
    $("rvg-menu-btn").addEventListener("click", openMenu);
    $("rvg-boxes").addEventListener("click", function (e) { var b = e.target.closest("[data-box]"); if (b) placeBet(b.getAttribute("data-box")); });
    $("rvg-chips").addEventListener("click", function (e) { var c = e.target.closest("[data-chip]"); if (c) { G.sel = Number(c.getAttribute("data-chip")); renderChips(); } });
    renderBoxes(); renderChips();
  }

  function renderBoxes() {
    var host = $("rvg-boxes"); if (!host) return;
    var html = "";
    BOXES.forEach(function (k) {
      var amt = G.my[k] || 0, chipsN = Math.min(6, Math.ceil(Math.log10(amt + 1)));
      var stk = ""; for (var i = 0; i < chipsN; i++) stk += '<i style="background:' + CHIP_COL[i % CHIP_COL.length][0] + '"></i>';
      var cls = "rvg-box" + (G.hl ? (G.hl === k ? " win" : " lose") : "");
      html += '<button type="button" class="' + cls + '" data-box="' + k + '"><span class="fx">x' + (G.mult[k] || 1) + '</span><div class="pic">' + symHtml(k) + '</div><div class="stk">' + stk + '</div><div class="amt">' + fmt(amt) + "</div></button>";
    });
    host.innerHTML = html;
  }
  function renderChips() {
    var host = $("rvg-chips"); if (!host) return;
    if (G.chips.indexOf(G.sel) < 0) G.sel = G.chips[Math.min(2, G.chips.length - 1)];
    host.innerHTML = G.chips.map(function (c, i) {
      var col = CHIP_COL[i % CHIP_COL.length];
      return '<button type="button" class="rvg-chip' + (c === G.sel ? " sel" : "") + '" style="--a:' + col[0] + ";--b:" + col[1] + '" data-chip="' + c + '">' + short(c) + "</button>";
    }).join("");
  }
  function renderHist() {
    var host = $("rvg-hist"); if (!host) return;
    if (!G.hist.length) { host.innerHTML = '<span style="color:#cdb6f5;font-size:12px;font-weight:700;margin:auto">النتائج السابقة هتظهر هنا</span>'; return; }
    host.innerHTML = G.hist.slice(0, 9).map(function (h, i) {
      return '<div class="rvg-h">' + (i === 0 ? '<span class="nw">NEW</span>' : "") + symHtml(h.sym) + (h.inner > 1 ? "<u>x" + h.inner + "</u>" : "") + "</div>";
    }).join("");
  }
  function renderBanner(last) {
    var b = $("rvg-banner"); if (!b) return;
    var w = last && last.winners && last.winners[0];
    if (w && w.win > 0) b.innerHTML = "🏆 " + esc(w.name || "لاعب") + " فاز بـ <b>" + fmt(w.win) + "</b> عملة في الجولة السابقة!";
  }

  function roundInfo() { var n = Date.now() + G.off, id = Math.floor(n / ROUND); return { id: id, el: n - id * ROUND }; }

  /* ---- العجلة ---- */
  function setWheel(res, animate, dur) {
    var o = $("rvg-outer"), n = $("rvg-inner"); if (!o || !n) return;
    var jo = (Math.random() - 0.5) * 16, ji = (Math.random() - 0.5) * 20;
    var To = -(res.seg * 30 + 15 + jo), Ti = -(res.innerSeg * 45 + 22.5 + ji);
    var turns = animate ? (dur > 3500 ? 5 : 2) : 0;
    var d1 = (((To - G.outRot) % 360) + 360) % 360, d2 = (((G.inRot - Ti) % 360) + 360) % 360;
    G.outRot = G.outRot + d1 + turns * 360; G.inRot = G.inRot - d2 - turns * 360;
    var tr = animate ? "transform " + (dur / 1000).toFixed(2) + "s cubic-bezier(.13,.6,.12,1)" : "none";
    o.style.transition = tr; n.style.transition = tr;
    o.style.transform = "rotate(" + G.outRot + "deg)"; n.style.transform = "rotate(" + G.inRot + "deg)";
  }
  function startSpin(res, el) {
    G.spunId = G.rid; G.spinning = true;
    var left = Math.max(700, Math.min(7000, REVEAL - el));
    setWheel(res, el < REVEAL - 400, left);
    G.hl = null; renderBoxes();
    clearTimeout(G.resTmr);
    G.resTmr = setTimeout(function () {
      G.spinning = false;
      var win = BOXES.indexOf(res.sym) >= 0 ? res.sym : null;
      G.hl = win || "none"; renderBoxes();
      if (G.hl === "none") { /* مفيش خانة فازت: الكل باهت */ }
    }, left + 120);
  }

  /* ---- السيرفر ---- */
  function poll() {
    if (G.polling) return G.polling;
    var t0 = Date.now();
    G.polling = B.api("lucky77/state", {}).then(function (r) {
      G.polling = null;
      if (!r || !r.ok) {
        if (r && r.code === "DISABLED") { B.toast("🎰 " + (r.error || "اللعبة متوقفة حالياً")); closeGame(); }
        return null;
      }
      G.off = r.now - (t0 + Date.now()) / 2;
      apply(r); return r;
    }, function () { G.polling = null; return null; });
    return G.polling;
  }
  function apply(r) {
    G.st = r;
    if (r.cfg) {
      var chips = (r.cfg.chips || []).slice(); if (chips.length && chips.join() !== G.chips.join()) { G.chips = chips; renderChips(); }
      if (r.cfg.mult) { G.mult = r.cfg.mult; }
    }
    var ri = roundInfo();
    if (r.id === ri.id && G.pend === 0) { G.my = r.my || G.my; }
    G.players = r.players || 1; var pl = $("rvg-players"); if (pl) pl.textContent = "👥 " + G.players;
    G.hist = r.history || []; renderHist();
    if (r.last) renderBanner(r.last);
    if (r.result && r.id === ri.id && G.spunId !== ri.id) startSpin(r.result, ri.el);
    if (r.last && r.last.id === ri.id && ri.el >= REVEAL - 200 && G.shownId !== r.last.id) showResult(r.last);
    else if (r.last && r.last.id === ri.id - 1 && ri.el < 5000 && G.shownId < r.last.id && r.last.mine && r.last.mine.bet > 0) showResult(r.last);
    if (r.last && r.last.id < ri.id - 1 && G.shownId < r.last.id) G.shownId = r.last.id;
    renderBoxes();
  }

  function placeBet(box) {
    var ri = roundInfo();
    if (ri.el >= BET - 600) { B.toast("⏳ انتهى وقت الرهان — استنى الجولة الجاية"); return; }
    var chip = G.sel; if (!chip) return;
    if (spendable() < chip) { B.toast("🪙 رصيدك مش كفاية"); return; }
    G.my[box] = (G.my[box] || 0) + chip; G.pend++; renderBoxes();
    B.api("lucky77/bet", { box: box, amount: chip }).then(function (r) {
      G.pend = Math.max(0, G.pend - 1);
      if (r && r.ok) {
        if (r.id === roundInfo().id) G.my = r.my;
        if (typeof r.balance === "number") B.setCoins(r.balance);
      } else {
        G.my[box] = Math.max(0, (G.my[box] || 0) - chip);
        B.toast((r && r.error) || "تعذر تسجيل الرهان");
      }
      renderBoxes();
    });
  }

  /* ---- نافذة النتيجة ---- */
  function showResult(last) {
    G.shownId = last.id;
    var mine = last.mine && last.mine.bet > 0 ? last.mine : null;
    if (!mine) return; /* اللي ماراهنش بيشوف النتيجة في الشريط بس */
    var d = $("rvg-res");
    if (!d) { d = document.createElement("div"); d.id = "rvg-res"; d.className = "rvg-ov"; document.body.appendChild(d); d.addEventListener("click", function () { d.classList.remove("on"); }); }
    var s = SYM[last.sym] || {};
    var wins = (last.winners || []).map(function (w, i) {
      return '<div class="rvg-wn"><div class="av"' + (w.photo ? " style=\"background-image:url('" + esc(w.photo) + "')\"" : "") + ">" + (w.photo ? "" : "👤") + '<span class="md">' + ["🥇", "🥈", "🥉"][i] + '</span></div><div class="cn"><span>🪙</span>' + fmt(w.win) + '</div><div class="nm">' + esc(w.name || "لاعب") + "</div></div>";
    }).join("");
    d.innerHTML = '<div class="rvg-card"><div class="rays">' + symHtml(last.sym) + "<small>" + esc(s.name || "") + (last.inner > 1 ? " × " + last.inner : "") + "</small></div>" +
      '<div class="row"><span>الرهان: ' + fmt(mine.bet) + '</span><span class="w' + (mine.win > 0 ? "" : " lose") + '">' + (mine.win > 0 ? '🪙 +' + fmt(mine.win) : "حظ أوفر المرة الجاية 🍀") + "</span></div>" +
      (wins ? '<div class="rvg-wins">' + wins + "</div>" : "") + '<div class="rid">الجولة ' + (last.id % 1000000) + " — هيتقفل تلقائياً</div></div>";
    d.classList.add("on");
    if (mine.win > 0) fly("+" + fmt(mine.win));
    clearTimeout(G.popTmr); G.popTmr = setTimeout(function () { d.classList.remove("on"); }, 4200);
  }
  function fly(txt) {
    var b = $("rvg-bal"); if (!b) return; var g = $("rvg-game");
    var e = document.createElement("div"); e.className = "rvg-fly"; e.textContent = txt;
    var r = b.getBoundingClientRect(); e.style.left = r.left + "px"; e.style.top = (r.top - 8) + "px"; g.appendChild(e);
    setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 1500);
  }

  /* ---- القائمة: شرح اللعبة + سجل نتائجي ---- */
  var RULES = "<h4>🎯 فكرة اللعبة</h4><p>عجلة حظ فيها فواكه ورموز ومضاعفات. كل جولة 30 ثانية: أول 20 ثانية للرهان، وبعدها العجلة بتلف والنتيجة بتظهر.</p>" +
    "<h4>🍒 الرموز</h4><p>🍒 الكرز · 🍉 البطيخ · 7️⃣ السبعة (الأعلى مكافأة) · 🔔 الجرس · ⭐ النجمة.</p>" +
    "<h4>✖️ المضاعفات</h4><p>العجلة الداخلية فيها مضاعفات x1 و x1.2 و x1.5 و x2. جائزتك = رهانك × مضاعف الخانة × مضاعف العجلة الداخلية.</p>" +
    "<h4>🕹️ طريقة اللعب</h4><ul><li>اختار قيمة الرقاقة من تحت.</li><li>اضغط على الخانة اللي عايز تراهن عليها (ممكن أكتر من مرة وأكتر من خانة).</li><li>استنى العجلة تقف.</li><li>لو الرمز الفائز هو خانتك، الجائزة بتتضاف لرصيدك تلقائياً.</li></ul>" +
    "<h4>🪙 العملات</h4><p>العملات افتراضية داخل التطبيق، والرهان بيتخصم لحظة تأكيده، ورصيدك بيتحدّث بعد كل جولة.</p>" +
    "<h4>🔔⭐ ملحوظة</h4><p>الجرس والنجمة مالهمش خانة رهان — لو وقفت عليهم الجولة بتعدّي من غير جوائز.</p>";
  function openMenu() {
    var d = $("rvg-menu");
    if (!d) {
      d = document.createElement("div"); d.id = "rvg-menu"; d.className = "rvg-ov"; document.body.appendChild(d);
      d.addEventListener("click", function (e) {
        if (e.target === d || e.target.id === "rvg-menu-x") { d.classList.remove("on"); return; }
        var t = e.target.closest("[data-t]"); if (t) menuTab(t.getAttribute("data-t"));
      });
    }
    d.innerHTML = '<div class="sh"><div class="hd" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h3 style="margin:0;color:#ffd978;font-size:18px;font-weight:900">LUCKY 77 🎰</h3><button class="rvg-x" id="rvg-menu-x" type="button">✕</button></div>' +
      '<div class="rvg-tabs"><button type="button" data-t="rules" class="on">📖 شرح اللعبة</button><button type="button" data-t="hist">🧾 سجل نتائجي</button></div><div class="rvg-sc" id="rvg-sc"></div></div>';
    d.classList.add("on"); menuTab("rules");
  }
  function menuTab(t) {
    var d = $("rvg-menu"); if (!d) return;
    Array.prototype.forEach.call(d.querySelectorAll("[data-t]"), function (b) { b.classList.toggle("on", b.getAttribute("data-t") === t); });
    var sc = $("rvg-sc");
    if (t === "rules") { sc.innerHTML = RULES; return; }
    sc.innerHTML = '<p style="text-align:center">جاري التحميل…</p>';
    B.api("lucky77/myHistory", {}).then(function (r) {
      if (!r || !r.ok) { sc.innerHTML = '<p style="text-align:center">' + esc((r && r.error) || "تعذر تحميل السجل") + "</p>"; return; }
      if (!r.list.length) { sc.innerHTML = '<p style="text-align:center">لسه ماراهنتش في أي جولة 🎲</p>'; return; }
      sc.innerHTML = r.list.map(function (x) {
        var dt = x.t ? new Date(x.t) : null, tm = dt ? dt.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) : "";
        return '<div class="rvg-hl"><div class="rvg-h">' + symHtml(x.sym) + "</div><div>الجولة " + (x.id % 1000000) + (x.inner > 1 ? " · x" + x.inner : "") + "<small>رهان " + fmt(x.bet) + " · " + tm + "</small></div>" +
          (x.win > 0 ? '<span class="win">+' + fmt(x.win) + "</span>" : '<span class="no">خسارة</span>') + "</div>";
      }).join("");
    });
  }

  /* ---- الحلقة الرئيسية ---- */
  function tick() {
    if (!G.on) return;
    var ri = roundInfo(), now = Date.now();
    if (ri.id !== G.rid) {
      G.rid = ri.id; G.my = { cherry: 0, seven: 0, watermelon: 0 }; G.hl = null; G.tryRes = 0; G.tryRev = 0;
      renderBoxes(); poll();
    }
    if (ri.el >= BET + 100 && G.spunId !== ri.id && now - G.tryRes > 900) { G.tryRes = now; poll(); }
    if (ri.el >= REVEAL + 150 && G.shownId !== ri.id && now - G.tryRev > 1100) { G.tryRev = now; poll(); }
    if (now - G.beat > 8000) { G.beat = now; poll(); }
    var c = $("rvg-center"), rd = $("rvg-round"), bal = $("rvg-bal");
    if (bal) bal.textContent = fmt((B.me() || {}).coins || 0);
    if (rd) rd.textContent = "الجولة " + (ri.id % 1000000);
    if (c) {
      if (ri.el < BET) { c.className = "rvg-center"; c.innerHTML = Math.max(0, Math.ceil((BET - ri.el) / 1000)) + "<small>رهان</small>"; }
      else if (ri.el < REVEAL) { c.className = "rvg-center lock"; c.innerHTML = "🎡"; }
      else { c.className = "rvg-center"; c.innerHTML = Math.max(0, Math.ceil((ROUND - ri.el) / 1000)) + "<small>جاية</small>"; }
    }
    var bx = $("rvg-boxes"); if (bx) bx.classList.toggle("shut", ri.el >= BET - 600);
  }

  function openLucky() {
    if (B.isGuest && B.isGuest()) { B.toast("🔒 سجّل دخول بحسابك عشان تلعب"); return; }
    buildGame();
    G.on = true; G.rid = 0; G.spunId = 0; G.beat = 0; G.hl = null; G.my = { cherry: 0, seven: 0, watermelon: 0 };
    $("rvg-game").classList.add("on");
    renderBoxes(); renderChips(); renderHist();
    clearInterval(G.tmr); G.tmr = setInterval(tick, 200); tick();
  }
  function closeGame() {
    var g = $("rvg-game"), was = !!(g && g.classList.contains("on"));
    G.on = false; clearInterval(G.tmr); clearTimeout(G.resTmr);
    if (g) g.classList.remove("on");
    ["rvg-res", "rvg-menu"].forEach(function (i) { var e = $(i); if (e) e.classList.remove("on"); });
    return was;
  }
  function closeTop() {
    var m = $("rvg-menu"); if (m && m.classList.contains("on")) { m.classList.remove("on"); return true; }
    var r = $("rvg-res"); if (r && r.classList.contains("on")) { r.classList.remove("on"); return true; }
    if (closeGame()) return true;
    return closeList();
  }

  window.RVGames = { open: openList, close: closeTop, openLucky: openLucky };
})();
