var RBG_ADM={requests:[],catalog:[]};
var RB_LABEL={pending:"⏳ قيد المراجعة",approved:"✅ تمت الموافقة",rejected:"❌ مرفوضة"};
/* ===== block 1 ===== */
firebase.initializeApp({apiKey:"AIzaSyDyx4MBxvRM0L5FrrjVOfVePlKRSxGpMg4",authDomain:"real-voice-aec71.firebaseapp.com",databaseURL:"https://real-voice-aec71-default-rtdb.firebaseio.com",projectId:"real-voice-aec71",storageBucket:"real-voice-aec71.firebasestorage.app",messagingSenderId:"1051527775983",appId:"1:1051527775983:web:ae3794c162184fd56b7d1a"});
const auth=firebase.auth(), db=firebase.database();
const $=id=>document.getElementById(id)||(console.warn("عنصر ناقص في admin.html: "+id),new Proxy({value:"",checked:false,style:{},dataset:{},files:[],classList:{add(){},remove(){},toggle(){},contains(){return false}}},{get:(t,k)=>k in t?t[k]:()=>{},set:()=>true}));
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=n=>Number(n||0).toLocaleString("en-US");
let TH={},P={},W={},R={},G={},B=[],RP={},SET={},editId=null,FR={},SN={};
function toast(m){const t=$("toast");t.textContent=m;t.style.display="block";clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display="none",5000)}
const audit=e=>db.ref("adminAuditLogs").push(Object.assign({adminUid:auth.currentUser.uid,createdAt:Date.now()},e));
async function run(fn){try{await fn()}catch(e){toast("تعذر التنفيذ — تحقق من قواعد Firebase")}}

const SECS=[["dash","📊 نظرة عامة"],["users","👥 المستخدمون"],["bans","🚫 المحظورون"],["rooms","🎙️ الغرف"],["gifts","🎁 الهدايا"],["sounds","🔊 الأصوات"],["frames","👑 الإطارات"],["entrances","🚗 الدخوليات"],["emotions","🎭 الموشن"],["store","🛍️ إدارة المتجر"],["topup","💳 الشحن"],["agents","🧑‍💼 وكلاء الشحن"],["grant","🎁 منح إطار / دخولية"],["superadmins","🛡️ السوبر أدمن"],["gm","🏛️ المدير العام"],["bd","👥 فريق BD"],["games","🎮 الألعاب"],["checkin","📅 تسجيل الحضور"],["roombg","🌄 خلفيات الغرف"],["notif","🔔 إشعارات النظام"],["badges","🏅 الشارات"],["cup","🏆 الكاس"],["lucky","🎲 هدايا الحظ"],["banners","🖼️ البنرات"],["theme","🎨 الألوان"],["settings","⚙️ الإعدادات"],["reports","🚩 البلاغات"],["audit","📜 السجل"],["hostagency","🏢 وكالات المضيفين"],["levels","🏅 المستويات والتارجت"],["resetcoins","🧹 تصفير العملات"]];
$("nav").innerHTML=SECS.map(s=>`<button data-go="${s[0]}">${s[1]}</button>`).join("");
function go(k){document.querySelectorAll("[data-sec]").forEach(e=>e.classList.toggle("hidden",e.dataset.sec!==k));document.querySelectorAll("[data-go]").forEach(b=>b.classList.toggle("on",b.dataset.go===k));if(k==="cup")loadCup();if(k==="roombg"&&typeof rbLoad==="function"&&auth.currentUser)rbLoad();if(k==="notif"&&typeof nfLoad==="function"&&auth.currentUser)nfLoad();if(k==="agents"&&typeof agLoad==="function"&&auth.currentUser)agLoad();if(k==="hostagency"&&typeof haLoad==="function"&&auth.currentUser)haLoad();if(k==="superadmins"&&typeof saLoad==="function"&&auth.currentUser)saLoad();if(k==="gm"&&typeof mgLoad==="function"&&auth.currentUser)mgLoad();if(k==="grant"&&typeof grFill==="function")grFill();if(k==="bd"&&typeof btLoad==="function"&&auth.currentUser)btLoad();if(k==="games"&&typeof gmLoad==="function"&&auth.currentUser)gmLoad();if(k==="badges"&&auth.currentUser)bdLoad()}
$("nav").onclick=e=>{const b=e.target.closest("[data-go]");if(b)go(b.dataset.go)};go("dash");

$("login-btn").onclick=async()=>{
  try{
    const cap=window.Capacitor;
    const native=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform());
    if(native){
      const FA=cap.Plugins&&cap.Plugins.FirebaseAuthentication;
      if(!FA)throw{code:"native/no-plugin"};
      const r=await FA.signInWithGoogle({skipNativeAuth:true});
      const t=r&&r.credential&&r.credential.idToken;
      if(!t)throw{code:"native/no-token"};
      await auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(t));
    }else{
      const prov=new firebase.auth.GoogleAuthProvider();
      try{await auth.signInWithPopup(prov)}
      catch(pe){
        const c=pe&&pe.code;
        if(c==="auth/popup-blocked"||c==="auth/operation-not-supported-in-this-environment"||c==="auth/web-storage-unsupported"||c==="auth/cancelled-popup-request"){await auth.signInWithRedirect(prov);return}
        throw pe;
      }
    }
  }catch(e){toast("فشل تسجيل الدخول ("+((e&&e.code)||"error")+")"+(e&&e.code==="auth/unauthorized-domain"?" — أضف دومين اللوحة في Firebase > Authentication > Authorized domains":""))}
};
$("logout").onclick=()=>auth.signOut();
try{auth.getRedirectResult().catch(e=>toast("فشل تسجيل الدخول ("+((e&&e.code)||"error")+")"))}catch(e){}
auth.onAuthStateChanged(async u=>{
  if(!u){$("login").classList.remove("hidden");$("app").classList.add("hidden");return}
  let ok=false,err=null;try{ok=(await db.ref("users/"+u.uid+"/isAdmin").once("value")).val()===true}catch(e){err=e}
  if(!ok){
    if(err)alert("تعذر التحقق من الصلاحية ("+((err&&err.code)||err.message||"error")+"). تأكد من قواعد قاعدة البيانات.\nUID: "+u.uid);
    else alert("هذا الحساب ليس أدمن.\nاجعل القيمة users/"+u.uid+"/isAdmin = true من Firebase Console ثم أعد المحاولة.");
    auth.signOut();return}
  $("login").classList.add("hidden");$("app").classList.remove("hidden");$("who").textContent=u.email||u.uid;start();
});

let started=false;
function start(){
  if(started)return;started=true;
  const on=(p,cb)=>db.ref(p).on("value",s=>cb(s.val()),()=>toast("تعذر القراءة من "+p));
  /* ⚡ منع التهنيج: البيانات الكبيرة (مستخدمين/محافظ/غرف) بتتحمّل كل فترة وبس والصفحة ظاهرة، والصغيرة بتتجمّع (debounce) بدل إعادة رسم مع كل تغيير */
  const poll=(p,cb,ms)=>{const go=async()=>{if(document.hidden)return;try{cb((await db.ref(p).once("value")).val())}catch(e){toast("تعذر القراءة من "+p)}};go();setInterval(go,ms);document.addEventListener("visibilitychange",()=>{if(!document.hidden)go()})};
  const onD=(p,cb,ms)=>{let first=true,t;db.ref(p).on("value",s=>{const v=s.val();if(first){first=false;cb(v);return}clearTimeout(t);t=setTimeout(()=>cb(v),ms||1000)},()=>toast("تعذر القراءة من "+p))};
  poll("publicProfiles",v=>{P=v||{};users();stats();entUsers();entUi()},45000);
  poll("economy/wallets",v=>{W=v||{};users();stats()},45000);
  poll("rooms",v=>{R=v||{};rooms();stats()},30000);
  onD("gifts",v=>{G=v||{};gifts();stats()});
  onD("giftSounds",v=>{SN=v||{};sounds();entSoundPick();seSoundPick()});
  onD("profileFrames/catalog",v=>{FR=v||{};frameUsers();frameRows();storeRows()});
  on("appConfig/theme",v=>{TH=v||{};themeFill()});
  onD("banners",v=>{B=Array.isArray(v)?v.filter(Boolean):Object.values(v||{});banners()});
  onD("app_settings",v=>{SET=v||{};lkPanelFill();fillSettings();fillTopupSettings();entUi();ckFill();if(typeof emoRows==="function")emoRows()});
  onD("topups",v=>{TP=v||{};topupRows()});
  onD("reports",v=>{RP=v||{};reports();stats()});
  lkListen();
  db.ref("adminAuditLogs").limitToLast(60).on("value",s=>{
    const a=Object.values(s.val()||{}).sort((x,y)=>(y.createdAt||0)-(x.createdAt||0));
    $("a-body").innerHTML=a.map(l=>`<tr><td>${esc(l.action)}</td><td><code>${esc(l.targetUid||l.target||"-")}</code></td><td>${l.oldValue!=null?esc(l.oldValue)+" ➔ "+esc(l.newValue):esc(l.delta!=null?l.delta+" (الرصيد "+l.newBalance+")":(l.note||""))}</td><td>${new Date(l.createdAt||0).toLocaleString("ar-EG")}</td></tr>`).join("")});
}
const bal=uid=>{const w=W[uid];return w==null?0:(typeof w==="object"?Number(w.balance!=null?w.balance:(w.coins||0)):Number(w))};
const nameOf=uid=>(P[uid]||{}).name||uid;

function stats(){
  const coins=Object.keys(W).reduce((a,k)=>a+bal(k),0);
  const open=Object.values(RP).filter(r=>r.status!=="resolved").length;
  const items=[["المستخدمون",Object.keys(P).length],["الغرف",Object.keys(R).length],["الهدايا",Object.keys(G).length],["إجمالي العملات",coins],["بلاغات مفتوحة",open]];
  $("stats").innerHTML=items.map(i=>`<div class="stat"><b>${num(i[1])}</b><span>${i[0]}</span></div>`).join("");
}

function users(){
  const tb=$("u-body");if(!tb)return;
  if(tb.contains(document.activeElement)&&document.activeElement.tagName==="INPUT")return;
  const q=($("u-q").value||"").trim().toLowerCase();
  const l=Object.keys(P).filter(u=>{const p=P[u]||{};return!q||String(p.name||"").toLowerCase().includes(q)||String(p.specialId||"").includes(q)||u.toLowerCase().includes(q)}).slice(0,50);
  tb.innerHTML=l.map(u=>{const p=P[u]||{};const ph=p.photo&&!String(p.photo).startsWith("data:")?`style="background-image:url('${esc(p.photo)}')"`:"";
    return `<tr><td><span class="av" ${ph}>${ph?"":esc((p.name||"?")[0])}</span><b>${esc(p.name||"مستخدم")}</b><div class="mut">${esc(u)}</div></td>
    <td><code>${esc(p.specialId||"-")}</code></td><td><b>${num(bal(u))}</b> 🪙</td>
    <td><div class="row"><input id="c_${esc(u)}" type="number" min="1" placeholder="المبلغ" style="width:90px"><button class="btn ok sm" data-coin="${esc(u)}" data-s="1">منح</button><button class="btn bad sm" data-coin="${esc(u)}" data-s="-1">خصم</button></div></td>
    <td><div class="row"><input id="i_${esc(u)}" maxlength="7" inputmode="numeric" placeholder="7 أرقام" style="width:100px"><button class="btn sm" data-id="${esc(u)}">تغيير</button></div></td><td>${(window.BANS&&window.BANS[u]&&window.banActive(window.BANS[u]))?`<span class="mut">🚫 محظور</span> <button class="btn ok sm" data-unban="${esc(u)}">فك الحظر</button>`:`<div class="row"><select id="bt_${esc(u)}" style="width:150px">${(window.BAN_TYPES||[]).map(t=>`<option>${t}</option>`).join("")}</select><select id="bl_${esc(u)}" style="width:100px">${(window.BAN_DURS||[]).map(d=>`<option value="${d[1]}">${d[0]}</option>`).join("")}</select><input id="bd_${esc(u)}" placeholder="تفاصيل (اختياري)" style="width:130px"><button class="btn bad sm" data-ban="${esc(u)}">حظر</button></div>`}</td></tr>`}).join("");
}
$("u-q").oninput=users;
$("u-body").onclick=e=>{
  const c=e.target.closest("[data-coin]"),i=e.target.closest("[data-id]");
  if(c)coins(c.dataset.coin,Number(c.dataset.s));if(i)changeId(i.dataset.id);
};
function coins(uid,sign){
  const amt=Math.floor(Number($("c_"+uid).value||0));if(!(amt>0))return toast("اكتب مبلغاً صحيحاً");
  const MAXC=1e15; /* فوق ~9e15 الأرقام بتفقد دقتها والأرباح بتضيع في التقريب */
  run(async()=>{
    let over=false;
    const r=await db.ref("economy/wallets/"+uid).transaction(w=>{
      over=false;
      const cur=(w&&typeof w==="object")?w:{balance:Number(w||0)};const nb=Number(cur.balance!=null?cur.balance:(cur.coins||0))+sign*amt;
      if(nb<0)return;if(nb>MAXC){over=true;return}return Object.assign({},cur,{balance:nb})});
    if(!r.committed)return toast(over?"الحد الأقصى للرصيد 1,000,000,000,000,000 — فوقه الأرقام بتفقد دقتها":"الرصيد لا يكفي للخصم");
    const nb=r.snapshot.val().balance;W[uid]=Object.assign({},(W[uid]&&typeof W[uid]==="object")?W[uid]:{},{balance:nb});users();stats();await audit({action:sign>0?"grantCoins":"deductCoins",targetUid:uid,delta:sign*amt,newBalance:nb});
    if(sign>0)db.ref("systemMessages/"+uid).push({type:"topup",title:"تم شحن رصيدك 💰",body:"تم إضافة "+num(amt)+" عملة إلى حسابك. رصيدك الحالي "+num(nb)+" عملة.",createdAt:Date.now()}).catch(e=>toast("⚠️ العملات اتضافت لكن الإشعار فشل: "+(e&&e.code||e.message)+" — انشر القواعد الجديدة"));
    if(sign>0)callApi("/admin/pushSend",{uid:uid,title:"تم شحن رصيدك 💰",body:"تم شحن "+num(amt)+" عملة في حسابك 🎉 رصيدك الحالي "+num(nb)+" عملة. استمتع بوقتك في REAL VOICE 💜"}).catch(()=>{});
    $("c_"+uid).value="";toast("تم — الرصيد الجديد "+num(nb));
  });
}
function changeId(uid){
  const v=$("i_"+uid).value.trim();if(!/^\d{7,8}$/.test(v))return toast("ID يجب أن يكون 7 أو 8 أرقام");
  if(Object.keys(P).some(u=>u!==uid&&String((P[u]||{}).specialId)===v))return toast("هذا الـ ID مستخدم");
  run(async()=>{const old=(P[uid]||{}).specialId||"";
    await db.ref().update({["publicProfiles/"+uid+"/specialId"]:v,["users/"+uid+"/specialId"]:v});
    await audit({action:"changeSpecialId",targetUid:uid,oldValue:old,newValue:v});toast("تم تغيير ID إلى "+v)});
}

function rooms(){
  $("r-body").innerHTML=Object.keys(R).slice(0,150).map(id=>{const r=R[id]||{};
    const ph=r.roomPhoto&&/^https?:\/\//i.test(r.roomPhoto)?r.roomPhoto:"";
    return `<tr><td>${ph?`<a href="${esc(ph)}" target="_blank" rel="noopener noreferrer"><img src="${esc(ph)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="width:46px;height:46px;border-radius:10px;object-fit:cover;vertical-align:middle;margin-left:8px"></a>`:""}<b>${esc(r.name||id)}</b>${r.priv?' <span class="pill off">خاصة</span>':''}<div class="mut">${esc(id)}</div></td><td>${esc(nameOf(r.owner))}</td><td>${esc(r.seatCount||"-")}</td>
    <td><div class="row">${ph?`<button class="btn ghost sm" data-delphoto="${esc(id)}">🖼️ إزالة الصورة</button>`:""}<button class="btn ghost sm" data-cup0="${esc(id)}">تصفير كاسها</button><button class="btn bad sm" data-delroom="${esc(id)}">حذف</button></div></td></tr>`}).join("")||`<tr><td colspan="4" class="mut">لا توجد غرف</td></tr>`;
}
$("r-body").onclick=e=>{
  const c=e.target.closest("[data-cup0]"),d=e.target.closest("[data-delroom]"),ph=e.target.closest("[data-delphoto]");
  if(ph&&confirm("إزالة صورة هذه الغرفة؟ (صاحب الغرفة يقدر يرفع صورة جديدة بعدها)"))run(async()=>{const id=ph.dataset.delphoto;await db.ref("rooms/"+id+"/roomPhoto").remove();await audit({action:"removeRoomPhoto",target:id});toast("تمت إزالة الصورة")});
  if(c&&confirm("تصفير كاس هذه الغرفة؟"))run(async()=>{await db.ref().update({["giftEvents/"+c.dataset.cup0]:null,["rooms/"+c.dataset.cup0+"/giftTotal"]:null,["rooms/"+c.dataset.cup0+"/seatHearts"]:null,["rooms/"+c.dataset.cup0+"/giftSenders"]:null});await audit({action:"resetRoomCup",target:c.dataset.cup0});toast("تم")});
  if(d&&confirm("حذف الغرفة نهائياً مع رسائلها وكاسها؟"))run(async()=>{const id=d.dataset.delroom,o=(R[id]||{}).owner;
    const up={["rooms/"+id]:null,["roomMessages/"+id]:null,["giftEvents/"+id]:null};if(o)up["userRoomIndex/"+o]=null;
    await db.ref().update(up);await audit({action:"deleteRoom",target:id});toast("تم حذف الغرفة")});
};

function gifts(){
  const l=Object.keys(G).map(k=>Object.assign({_k:k},G[k])).sort((a,b)=>(a.order||0)-(b.order||0));
  const isL=g=>(g.type?g.type==="lucky":!!(g.luck&&g.luck.enabled));
  const ico=g=>g.image?`<img class="thumb" style="width:34px;height:34px" src="${esc(g.image)}">`:esc(g.emoji||g.e||"🎁");
  const price=g=>Number(g.price!=null?g.price:(g.p||0));
  const st=g=>`<td><span class="pill ${g.active===false?"off":""}">${g.active===false?"متوقفة":"مفعّلة"}</span></td>`;
  const btn=g=>`<td><div class="row"><button class="btn ok sm" data-gq="${esc(g._k)}">💾</button><button class="btn sm" data-ge="${esc(g._k)}">تعديل</button><button class="btn bad sm" data-gd="${esc(g._k)}">حذف</button></div></td>`;
  const nm=g=>`<td>${ico(g)} <b>${esc(g.name||g.n)}</b></td>`;
  const inp=(c,v,mx)=>`<input class="${c}" type="number" min="0"${mx?` max="${mx}"`:""} value="${v}" style="width:84px">`;
  const N=l.filter(g=>!isL(g)),L=l.filter(isL);
  $("g-body-normal").innerHTML=N.map(g=>{const r=g.recvPct!=null?Number(g.recvPct):100,p=price(g);
    return `<tr>${nm(g)}<td>${inp("gi-p",p)}</td><td>${inp("gi-r",r,100)}</td><td><b>${num(Math.floor(p*r/100))}</b> 🪙</td><td>${esc(g.order||0)}</td>${st(g)}${btn(g)}</tr>`}).join("")||`<tr><td colspan="7" class="mut">لا توجد هدايا عادية</td></tr>`;
  $("g-body-lucky").innerHTML=L.map(g=>{const o=(g.luck&&g.luck.odds)||[],win=o.filter(x=>x.mult>0).reduce((s,x)=>s+x.pct,0);
    return `<tr>${nm(g)}<td>${inp("gi-p",price(g))}</td><td>${lkRtp(o).toFixed(1)}%</td><td>${win.toFixed(1)}%</td><td>${esc(g.order||0)}</td>${st(g)}${btn(g)}</tr>`}).join("")||`<tr><td colspan="7" class="mut">لا توجد هدايا حظ</td></tr>`;
}


/* ===== 🍀 تحكم الحظ ===== */
let LKS={},LKST={};
function lkPanelFill(){const g=LKS.general||{};$("lk-on").checked=LKS.enabled!==false;$("lk-maxrtp").value=SET.luckyMaxRtp!=null?SET.luckyMaxRtp:95;$("lk-pool").value=SET.luckyPoolCapPct!=null?SET.luckyPoolCapPct:100;$("lk-res").value=SET.luckyReserve!=null?SET.luckyReserve:2000;$("lk-day").value=SET.luckyDailyNetCap!=null?SET.luckyDailyNetCap:500000;$("lk-tgt").value=SET.luckyTargetRtp!=null?SET.luckyTargetRtp:95;$("lk-win").value=SET.luckyWinChance!=null?SET.luckyWinChance:40;lkHint();const wg=SET.welcomeGift||{};$("wg-on").checked=wg.enabled!==false;$("wg-coins").value=wg.coins!=null?wg.coins:5000;$("wg-days").value=wg.days!=null?wg.days:7}
function lkHint(){const t=Number($("lk-tgt").value)||0,w=Number($("lk-win").value)||0;$("lk-hint").textContent=t>0?("الوضع الجديد شغال: اللاعبين بياخدوا "+t+"% ومنصتك بتكسب "+(100-t).toFixed(1).replace(".0","")+"% — واحتمال الفوز "+w+"% لكل رمية. المتوسط على آلاف الرميات (الرميات القليلة بتتذبذب)."):"النظام القديم شغال (عائد الجدول × زيادة × نسبة المحفظة). اكتب عائداً مستهدفاً لتفعيل التحكم الكامل."}
["lk-tgt","lk-win"].forEach(i=>{const e=$(i);if(e)e.oninput=lkHint})
function lkStatsRender(){const ks=Object.keys(LKST);$("lk-stats").innerHTML=ks.map(k=>{const s=LKST[k]||{},g=G[k]||{},i=Number(s.in||0),o=Number(s.out||0),pl=Number(s.plays||0);
  return `<tr><td><b>${esc(g.name||g.n||k)}</b></td><td>${num(i)}</td><td>${num(o)}</td><td><b style="color:${i-o>=0?"#4ade80":"#f87171"}">${num(i-o)}</b></td><td>${i?(o/i*100).toFixed(1):"0"}%</td><td>${num(pl)}</td><td>${pl?(Number(s.wins||0)/pl*100).toFixed(1):"0"}%</td><td>${num(s.maxWin||0)}</td></tr>`}).join("")||`<tr><td colspan="8" class="mut">لا توجد رميات بعد</td></tr>`}
function lkListen(){db.ref("luckySettings").on("value",s=>{LKS=s.val()||{};lkPanelFill()},()=>{});
  db.ref("luckyStats").on("value",s=>{LKST=s.val()||{};lkStatsRender()},()=>toast("تعذر قراءة luckyStats — انشر القواعد الجديدة"))}
$("wg-save").onclick=()=>{const c=Math.floor(Number($("wg-coins").value)),d=Math.floor(Number($("wg-days").value));if(!(c>=0)||!(d>=1))return toast("اكتب أرقام صحيحة");
  run(async()=>{await db.ref("app_settings/welcomeGift").set({enabled:$("wg-on").checked,coins:c,days:d});await audit({action:"welcomeGiftSettings",note:"on="+$("wg-on").checked+" coins="+c+" days="+d});toast("تم حفظ هدية الترحيب ✅")})};
$("lk-save").onclick=()=>{let mr=Number($("lk-maxrtp").value),pc=Number($("lk-pool").value);const rs=Number($("lk-res").value),dc=Number($("lk-day").value),tg=Number($("lk-tgt").value)||0,wn=Number($("lk-win").value)||0;
  if(tg<0||tg>300)return toast("العائد المستهدف لازم بين 0 و 300");if(tg>mr){mr=tg;$("lk-maxrtp").value=mr}if(tg>pc){pc=tg;$("lk-pool").value=pc}if(tg>0&&!(wn>=1&&wn<=100))return toast("نسبة الفوز لازم بين 1 و 100");
  if(!(mr>0&&mr<=300))return toast("أقصى RTP لازم بين 1 و 300");if(!(pc>=0)||!(rs>=0)||!(dc>=0))return toast("اكتب أرقام صحيحة");
  run(async()=>{await db.ref().update({"luckySettings/enabled":$("lk-on").checked,"app_settings/luckyMaxRtp":mr,"app_settings/luckyPoolCapPct":pc,"app_settings/luckyReserve":rs,"app_settings/luckyDailyNetCap":dc,"app_settings/luckyTargetRtp":tg,"app_settings/luckyWinChance":wn||40});
    await audit({action:"luckySettings",note:"on="+$("lk-on").checked+" maxRtp="+mr+" pool="+pc+" reserve="+rs+" dayCap="+dc+" targetRtp="+tg+" win="+wn});toast("تم حفظ إعدادات الحظ ✅")})};
const LK_DEF=[
 {mult:0,pct:36.046},{mult:0.3,pct:20},{mult:0.5,pct:18},{mult:1,pct:14},
 {mult:2,pct:6.5},{mult:3,pct:3},{mult:5,pct:1.6},{mult:10,pct:0.7},
 {mult:50,pct:0.12},{mult:100,pct:0.03},{mult:500,pct:0.004}
];
const LK_50=LK_DEF;
const lkRtp=o=>(o||[]).reduce((s,x)=>s+(Number(x.mult)||0)*(Number(x.pct)||0),0);
function lkFill(l){const o=(l&&l.odds&&l.odds.length?l.odds:LK_DEF);$("g-luck-on").checked=!!(l&&l.enabled);
  $("lk-rows").innerHTML=Array.from({length:11},(_,i)=>{const x=o[i]||{mult:"",pct:""};return `<tr><td>${i+1}</td><td><input class="lk-m" type="number" step="any" min="0" value="${x.mult}" style="width:80px"></td><td><input class="lk-p" type="number" step="any" min="0" max="100" value="${x.pct}" style="width:80px"></td><td class="lk-r mut"></td><td class="lk-c mut"></td></tr>`}).join("");lkCalc()}
function lkRead(){const m=[...document.querySelectorAll(".lk-m")],p=[...document.querySelectorAll(".lk-p")];
  return {enabled:$("g-luck-on").checked,odds:m.map((e,i)=>({mult:Number(e.value||0),pct:Number(p[i].value||0)})).filter(x=>x.pct>0)}}
function lkCalc(){const l=lkRead(),tot=l.odds.reduce((s,x)=>s+x.pct,0),rtp=lkRtp(l.odds),price=Math.floor(Number($("g-price").value||0));
  [...document.querySelectorAll("#lk-rows tr")].forEach((tr,i)=>{const m=Number(tr.querySelector(".lk-m").value||0),p=Number(tr.querySelector(".lk-p").value||0);tr.querySelector(".lk-r").textContent=p>0?Math.floor(price*m)+" 🪙":"";tr.querySelector(".lk-c").textContent=p>0?"1 من كل "+Math.round(100/p):""});
  const win=l.odds.filter(x=>x.mult>0).reduce((s,x)=>s+x.pct,0);
  $("lk-sum").innerHTML=`المجموع: <b style="color:${Math.abs(tot-100)<0.001?"#4ade80":"#f87171"}">${tot.toFixed(1)}%</b> ${Math.abs(tot-100)<0.001?"✅":"❌ لازم 100%"}<br>احتمال الربح: <b>${win.toFixed(1)}%</b> — العائد المتوقع للاعب (RTP): <b>${rtp.toFixed(1)}%</b> من سعر الهدية — ربح المنصة المتوقع: <b>${(100-rtp).toFixed(1)}%</b>${rtp>100?" ⚠️ العائد أعلى من السعر (خسارة للمنصة)":rtp>95?" ⚠️ أعلى من 95% — السيرفر هيرفض الهدية لو أعلى من الحد المسموح":""}`}
document.addEventListener("input",e=>{if(e.target.closest("#lk-rows")||e.target.id==="g-price")lkCalc()});
$("lk-def").onclick=()=>lkFill({enabled:$("g-luck-on").checked,odds:LK_DEF});
$("lk-50").onclick=()=>lkFill({enabled:$("g-luck-on").checked,odds:LK_50});
$("lk-sim").onclick=()=>{const l=lkRead(),tot=l.odds.reduce((s,x)=>s+x.pct,0),price=Math.floor(Number($("g-price").value||0));if(!l.odds.length||tot<=0)return toast("اكتب النسب أولاً");
  let paid=0,wins=0;const N=10000;for(let i=0;i<N;i++){let x=Math.random()*tot,a=0,pk=l.odds[l.odds.length-1];for(const o of l.odds){a+=o.pct;if(x<a){pk=o;break}}const r=Math.floor(price*pk.mult);paid+=r;if(r>0)wins++}
  $("lk-simout").innerHTML=`نتيجة المحاكاة: دفع المنصة <b>${num(paid)}</b> 🪙 من أصل <b>${num(price*N)}</b> 🪙 → عائد فعلي <b>${(paid/(price*N||1)*100).toFixed(1)}%</b> — مرات الربح ${(wins/N*100).toFixed(1)}%`};

let spAudio=null;
function playSnd(u){if(!/^https:\/\//.test(String(u||"")))return toast("الرابط لازم يبدأ بـ https://");try{if(spAudio)spAudio.pause();spAudio=new Audio(u);spAudio.play().catch(()=>toast("تعذر تشغيل الصوت — تأكد من إنه رابط mp3 مباشر"))}catch(e){toast("رابط غير صالح")}}
function sounds(){
  const l=Object.keys(SN).map(k=>Object.assign({_k:k},SN[k])).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  $("sn-body").innerHTML=l.map(x=>`<tr><td><b>${esc(x.name)}</b></td><td class="mut" style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.url)}</td><td><div class="row"><button class="btn sm" data-sp="${esc(x._k)}">▶</button><button class="btn bad sm" data-sd="${esc(x._k)}">حذف</button></div></td></tr>`).join("")||`<tr><td colspan="3" class="mut">لا توجد أصوات — ضيف أول صوت</td></tr>`;
  const cur=$("g-sound").value;
  $("g-sound-pick").innerHTML='<option value="">— اختر من المكتبة —</option>'+l.map(x=>`<option value="${esc(x.url)}"${x.url===cur?" selected":""}>${esc(x.name)}</option>`).join("");
}
$("sn-test").onclick=()=>playSnd($("sn-url").value.trim());
$("g-sound-test").onclick=()=>playSnd($("g-sound").value.trim());
$("g-sound-pick").onchange=()=>{$("g-sound").value=$("g-sound-pick").value};
$("sn-add").onclick=()=>{const name=$("sn-name").value.trim(),url=$("sn-url").value.trim();
  if(!name)return toast("اكتب اسم الصوت");if(!/^https:\/\//.test(url))return toast("الرابط لازم يبدأ بـ https://");
  run(async()=>{const k=db.ref("giftSounds").push().key;await db.ref("giftSounds/"+k).set({name,url,createdAt:Date.now()});await audit({action:"addSound",target:k,note:name});$("sn-name").value="";$("sn-url").value="";toast("تمت الإضافة ✅")})};
$("sn-body").onclick=e=>{const p=e.target.closest("[data-sp]"),d=e.target.closest("[data-sd]");
  if(p)playSnd((SN[p.dataset.sp]||{}).url);
  if(d&&confirm("حذف الصوت من المكتبة؟ (الهدايا اللي بتستخدمه هتفضل شغالة)"))run(async()=>{await db.ref("giftSounds/"+d.dataset.sd).remove();await audit({action:"deleteSound",target:d.dataset.sd});toast("تم الحذف")})};
function gType(){const lk=$("g-type").value==="lucky";$("g-luck-card").style.display=lk?"":"none";$("g-recv-wrap").style.display=lk?"none":"";$("g-recv-note").style.display=lk?"none":"";$("g-luck-on").checked=lk;lkCalc()}
$("g-type").onchange=gType;
lkFill(null);gType();
function gReset(){editId=null;lkFill(null);$("lk-simout").textContent="";["g-name","g-emoji","g-price","g-img"].forEach(i=>$(i).value="");$("g-order").value=1;$("g-active").checked=true;$("g-type").value="normal";$("g-cat").value="";$("g-sound").value="";$("g-full").checked=true;$("g-recv").value=100;gType();$("g-title").textContent="🎁 إضافة هدية"}
$("g-reset").onclick=gReset;
$("g-save").onclick=()=>{
  const name=$("g-name").value.trim(),price=Math.floor(Number($("g-price").value));
  if(!name||!(price>=0))return toast("اكتب اسم الهدية وسعرها");
  const type=$("g-type").value,recvPct=Math.min(100,Math.max(0,Number($("g-recv").value)||0));
  const luck=type==="lucky"?lkRead():{enabled:false,odds:[]};luck.enabled=type==="lucky";if(luck.enabled){const t=luck.odds.reduce((s,x)=>s+x.pct,0);if(Math.abs(t-100)>0.001)return toast("مجموع نسب الحظ لازم يساوي 100%")}
  const data={name,emoji:$("g-emoji").value.trim()||"🎁",price,image:$("g-img").value.trim(),order:Number($("g-order").value||0),active:$("g-active").checked,type,cat:$("g-cat").value,sound:$("g-sound").value.trim(),full:$("g-full").checked,recvPct:type==="lucky"?100:recvPct,luck};
  run(async()=>{const k=editId||db.ref("gifts").push().key;await db.ref("gifts/"+k).set(data);await audit({action:editId?"editGift":"addGift",target:k,note:name+" — "+price});gReset();toast("تم حفظ الهدية")});
};
$("g-lists").onclick=e=>{
  const ed=e.target.closest("[data-ge]"),de=e.target.closest("[data-gd]"),qs=e.target.closest("[data-gq]");
  if(qs){const k=qs.dataset.gq,tr=qs.closest("tr"),pr=Math.max(0,Math.floor(Number(tr.querySelector(".gi-p").value)||0)),rEl=tr.querySelector(".gi-r"),up={price:pr};if(rEl)up.recvPct=Math.min(100,Math.max(0,Number(rEl.value)||0));run(async()=>{await db.ref("gifts/"+k).update(up);await audit({action:"quickEditGift",target:k,note:JSON.stringify(up)});toast("تم الحفظ ✅")});return}
  if(ed){const g=G[ed.dataset.ge]||{};editId=ed.dataset.ge;$("g-name").value=g.name||g.n||"";$("g-emoji").value=g.emoji||g.e||"";$("g-price").value=g.price!=null?g.price:g.p;$("g-img").value=g.image||g.gifUrl||"";$("g-order").value=g.order||0;$("g-active").checked=g.active!==false;$("g-type").value=g.type||((g.luck&&g.luck.enabled)?"lucky":"normal");$("g-recv").value=g.recvPct!=null?g.recvPct:100;$("g-sound").value=g.sound||"";sounds();$("g-full").checked=g.full!==false;{const c=g.cat||g.category||"";$("g-cat").value=["هدايا","فعالية","مشاهير","VIP","CB"].includes(c)?c:""}lkFill(g.luck);gType();$("g-title").textContent="✏️ تعديل هدية";scrollTo({top:0,behavior:"smooth"})}
  if(de&&confirm("حذف الهدية؟"))run(async()=>{await db.ref("gifts/"+de.dataset.gd).remove();await audit({action:"deleteGift",target:de.dataset.gd});toast("تم الحذف")});
};

function frameUsers(){
  const sel=$("fr-user"); if(!sel)return; const old=sel.value;
  const ids=Object.keys(P||{}).sort((a,b)=>String((P[a]||{}).name||"").localeCompare(String((P[b]||{}).name||"")));
  sel.innerHTML='<option value="">اختر المستخدم</option>'+ids.map(id=>'<option value="'+esc(id)+'">'+esc((P[id]||{}).name||"مستخدم")+' — '+esc((P[id]||{}).specialId||id)+'</option>').join("");
  if(ids.includes(old))sel.value=old;
}
$("fr-duration").onchange=()=>$("fr-custom-wrap").style.display=$("fr-duration").value==="custom"?"block":"none";
$("fr-send").onclick=()=>run(async()=>{
  const imageUrl=$("fr-url").value.trim(), typedId=$("fr-user-id").value.trim(), selectedUid=$("fr-user").value, name=$("fr-name").value.trim()||"إطار ملكي";
  let uid=selectedUid;
  if(typedId){
    const match=Object.keys(P||{}).find(k=>String((P[k]||{}).specialId||"").trim()===typedId || k===typedId);
    if(!match)return toast("لم يتم العثور على مستخدم بهذا ID في الملفات العامة");
    uid=match;
  }
  if(!imageUrl||!uid)return toast("أدخل رابط الإطار واكتب ID المستخدم أو اختره من القائمة");
  if(!/^https:\/\//i.test(imageUrl)||!/(\.gif|\.png)(\?|$)/i.test(imageUrl))return toast("أدخل رابط HTTPS مباشر ينتهي بـ GIF أو PNG");
  const dur=$("fr-duration").value, ms=dur==="custom"?Math.max(1,Number($("fr-hours").value||0))*3600000:Number(dur);
  if(dur==="custom"&&!(ms>0))return toast("حدد عدد ساعات صحيح");
  $("fr-status").textContent="جاري إرسال الإطار...";
  const id=db.ref("profileFrames/catalog").push().key;
  const expiresAt=ms?Date.now()+ms:0, data={id,name,imageUrl,createdAt:Date.now(),active:true};
  await db.ref("profileFrames/catalog/"+id).set(data);
  await saAutoSend("frame",id);
  const grant={id,name,imageUrl,grantedAt:Date.now(),expiresAt};
  await db.ref("users/"+uid+"/profileFrames/"+id).set(grant);
  const activeFrame={id,name,imageUrl,expiresAt};
  await db.ref("publicProfiles/"+uid+"/activeProfileFrame").set(activeFrame);
  await db.ref("users/"+uid+"/activeProfileFrame").set(activeFrame);
  await audit({action:"grantProfileFrame",targetUid:uid,note:name+" — "+(expiresAt?new Date(expiresAt).toLocaleString("ar-EG"):"بدون انتهاء")});
  $("fr-status").textContent="تم إرسال الإطار بنجاح";$("fr-user-id").value="";$("fr-user").value="";frameRows();toast("تم إرسال الإطار للمستخدم 🎁");
});
function frameRows(){
 const tb=$("fr-body");if(!tb)return;let rows=[];
 Object.keys(P||{}).forEach(uid=>{const p=P[uid]||{};const f=p.activeProfileFrame;if(f&&f.id)rows.push({uid,name:p.name||uid,frame:f});});
 tb.innerHTML=rows.map(r=>'<tr><td>'+esc(r.name)+'<div class="mut">'+esc(r.uid)+'</div></td><td>'+esc(r.frame.name||"إطار")+'</td><td>'+(r.frame.expiresAt?esc(new Date(Number(r.frame.expiresAt)).toLocaleString("ar-EG")):"بدون انتهاء")+'</td><td><button class="btn bad sm" data-fr-revoke="'+esc(r.uid)+'" data-fr-id="'+esc(r.frame.id)+'">سحب</button></td></tr>').join("")||'<tr><td colspan="4" class="mut">لا توجد إطارات مفعّلة حالياً</td></tr>';
}
$("fr-body").onclick=e=>{const b=e.target.closest("[data-fr-revoke]");if(!b)return;const uid=b.dataset.frRevoke,id=b.dataset.frId;if(!confirm("سحب الإطار من هذا المستخدم؟"))return;run(async()=>{await db.ref("users/"+uid+"/profileFrames/"+id).remove();const a=db.ref("publicProfiles/"+uid+"/activeProfileFrame");const snap=await a.once("value");if((snap.val()||{}).id===id){await a.remove();await db.ref("users/"+uid+"/activeProfileFrame").remove();}await audit({action:"revokeProfileFrame",targetUid:uid,note:id});toast("تم سحب الإطار");frameRows()})};

/* ===================== 🚗 دخوليات الغرفة ===================== */
const ENT_BUILTIN={id:"builtin",name:"🚗 عربية Bugatti (الأساسية)",imageUrl:"./assets/room-entry-car.gif",soundUrl:"./assets/room-entry-car.mp3",durationSec:5};
const entCat=()=>(SET&&SET.entrances&&typeof SET.entrances==="object")?SET.entrances:{};
const entGrants=()=>(SET&&SET.entranceGrants&&typeof SET.entranceGrants==="object")?SET.entranceGrants:{};
const entName=id=>id==="builtin"?ENT_BUILTIN.name:((entCat()[id]||{}).name||"(محذوفة)");
const EN_IMG_RE=/^https:\/\/\S+\.(gif|png|webp|jpe?g)(\?\S*)?$/i, EN_VID_RE=/^https:\/\/\S+\.(mp4|webm|mov|m4v)(\?\S*)?(#\S*)?$/i, EN_SND_RE=/^https:\/\/\S+\.(mp3|wav|ogg|m4a|aac)(\?\S*)?$/i;
try{const s=JSON.parse(localStorage.getItem("rvCld")||"null");if(s){if(s.cloud)$("en-cloud").value=s.cloud;if(s.preset)$("en-preset").value=s.preset}}catch(e){}
/* 🎬 دعم الفيديو (mp4/webm/mov) في الدخوليات */
const isVid=u=>EN_VID_RE.test(String(u||"").trim());
const entMediaOk=u=>EN_IMG_RE.test(u)||EN_VID_RE.test(u);
const ENT_MEDIA_ERR="رابط الدخولية لازم https وينتهي بـ GIF أو PNG أو WEBP أو MP4";
/* عنصر معاينة صغير: صورة أو فيديو (صامت) */
function mediaThumb(url,cls){const u=esc(url);return isVid(url)?'<video class="'+(cls||"")+'" poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" src="'+u+'#t=0.1" muted playsinline preload="metadata" style="object-fit:contain"></video>':'<img class="'+(cls||"")+'" src="'+u+'" alt="">'}
/* يقرا طول الفيديو من الميتاداتا ويظبط خانة المدة (3–10 ثواني) */
function entVidDur(url){return new Promise(res=>{if(!isVid(url))return res(0);const v=document.createElement("video");let done=false;const fin=d=>{if(done)return;done=true;clearTimeout(t);try{v.removeAttribute("src");v.load()}catch(e){}res(d)};
  const t=setTimeout(()=>fin(0),12000);v.preload="metadata";v.muted=true;v.onloadedmetadata=()=>fin(isFinite(v.duration)?v.duration:0);v.onerror=()=>fin(0);v.src=url})}
function entAutoDur(pf){const el=$(pf+"-img");if(!el)return;const url=el.value.trim();if(!isVid(url))return;
  entVidDur(url).then(d=>{if(!d||el.value.trim()!==url)return;const sec=Math.min(10,Math.max(3,Math.ceil(d)));$(pf+"-sec").value=sec;
    const st=$(pf+"-status");if(st)st.textContent="🎬 فيديو — طوله "+d.toFixed(1)+" ث، اتظبطت مدة العرض على "+sec+" ث"+(d>10?" (الفيديو أطول من 10 ث فهيتقطع عند 10)":"")})}
["en","se"].forEach(pf=>{const el=$(pf+"-img");if(el){el.addEventListener("change",()=>entAutoDur(pf));el.addEventListener("blur",()=>entAutoDur(pf))}});
function entUi(){
  if(!$("en-default"))return;
  const cat=entCat(), ids=Object.keys(cat).sort((a,b)=>(cat[b].createdAt||0)-(cat[a].createdAt||0));
  const opts=['<option value="builtin">'+esc(ENT_BUILTIN.name)+'</option>'].concat(ids.filter(i=>cat[i].active!==false).map(i=>'<option value="'+esc(i)+'">'+esc(cat[i].name||"دخولية")+'</option>'));
  const dOld=$("en-default").value, gOld=$("en-grant-ent").value;
  $("en-default").innerHTML=opts.concat(['<option value="none">🚫 بدون دخولية (إيقاف)</option>']).join("");
  $("en-default").value=(SET.defaultEntrance&&(SET.defaultEntrance==="none"||SET.defaultEntrance==="builtin"||cat[SET.defaultEntrance]))?SET.defaultEntrance:"builtin";
  $("en-grant-ent").innerHTML=opts.join("");
  if(gOld&&[...$("en-grant-ent").options].some(o=>o.value===gOld))$("en-grant-ent").value=gOld;
  const defId=$("en-default").value;
  $("en-body").innerHTML=ids.map(i=>{const e=cat[i];return '<tr><td><b>'+esc(e.name||"دخولية")+'</b>'+(defId===i?' <span class="pill">افتراضية</span>':'')+(isVid(e.imageUrl)?' <span class="pill">🎬 فيديو</span>':'')+(e.forSale===true?' <span class="pill">🛍️ في المتجر</span>':'')+'<div class="mut" style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(e.imageUrl)+'</div></td><td>'+esc(e.durationSec||5)+' ث<div class="mut">'+esc(DSP_MODES[e.mode]||DSP_MODES.classic)+'</div></td><td>'+(e.soundUrl?'🔊':'—')+'</td><td>'+(e.active===false?'<span class="mut">متوقفة</span>':'مفعّلة')+'</td><td><div class="row"><button class="btn sm" data-en-pv="'+esc(i)+'">▶</button><button class="btn ghost sm" data-en-disp="'+esc(i)+'">🎛️ العرض</button><button class="btn ghost sm" data-en-sale="'+esc(i)+'">'+(e.forSale===true?'إزالة من المتجر':'🛍️ للمتجر')+'</button><button class="btn ghost sm" data-en-tg="'+esc(i)+'">'+(e.active===false?'تفعيل':'إيقاف')+'</button><button class="btn bad sm" data-en-del="'+esc(i)+'">حذف</button></div></td></tr>'}).join("")||'<tr><td colspan="5" class="mut">لا توجد دخوليات مضافة — العربية الأساسية هي اللي شغالة</td></tr>';
  entActivesRows();
  seRender();
  const gr=entGrants();
  $("en-grants").innerHTML=Object.keys(gr).map(u=>{const g=gr[u]||{};const exp=Number(g.expiresAt);return '<tr><td>'+esc(nameOf(u))+'<div class="mut">'+esc((P[u]||{}).specialId||u)+'</div></td><td>'+esc(entName(g.entranceId))+'</td><td>'+(exp?(exp<Date.now()?'<span class="mut">منتهية</span>':esc(new Date(exp).toLocaleString("ar-EG"))):"بدون انتهاء")+'</td><td><button class="btn bad sm" data-en-rv="'+esc(u)+'">سحب</button></td></tr>'}).join("")||'<tr><td colspan="4" class="mut">لا توجد دخوليات ممنوحة</td></tr>';
}
function entUsers(){
  const sel=$("en-user"); if(!sel)return; const old=sel.value;
  const ids=Object.keys(P||{}).sort((a,b)=>String((P[a]||{}).name||"").localeCompare(String((P[b]||{}).name||"")));
  sel.innerHTML='<option value="">اختر المستخدم</option>'+ids.map(id=>'<option value="'+esc(id)+'">'+esc((P[id]||{}).name||"مستخدم")+' — '+esc((P[id]||{}).specialId||id)+'</option>').join("");
  if(ids.includes(old))sel.value=old;
}
function entSoundPick(){
  const sel=$("en-snd-pick"); if(!sel)return;
  const l=Object.keys(SN||{}).map(k=>SN[k]).filter(x=>x&&x.url);
  sel.innerHTML='<option value="">— أو اختر من مكتبة الأصوات —</option>'+l.map(x=>'<option value="'+esc(x.url)+'">'+esc(x.name)+'</option>').join("");
}
$("en-snd-pick").onchange=()=>{if($("en-snd-pick").value)$("en-snd").value=$("en-snd-pick").value};
/* ---- التحكم في شكل ظهور الدخولية: mode / side / size / opacity / bgDim ---- */
const DSP_MODES={classic:"الافتراضي (في المنتصف)",full:"ملء الشاشة (بقص)",fit:"ملء الشاشة (بدون قص)",side:"صغيرة من الجنب"};
function dspNorm(d){d=d||{};let mode=DSP_MODES[d.mode]?d.mode:"classic";let op=Number(d.opacity);if(!(op>=20&&op<=100))op=100;let dim=Number(d.bgDim);if(!(dim>=0&&dim<=100))dim=0;let size=Number(d.size);if(!(size>=25&&size<=90))size=55;return{mode,side:d.side==="left"?"left":"right",size,opacity:op,bgDim:dim}}
function dspRead(pf){return dspNorm({mode:$(pf+"-mode").value,side:$(pf+"-side").value,size:$(pf+"-size").value,opacity:$(pf+"-op").value,bgDim:$(pf+"-dim").value})}
function dspWrite(pf,d){d=dspNorm(d);$(pf+"-mode").value=d.mode;$(pf+"-side").value=d.side;$(pf+"-size").value=d.size;$(pf+"-op").value=d.opacity;$(pf+"-dim").value=d.bgDim;dspSync(pf)}
function dspSync(pf){const sd=$(pf+"-side"),sz=$(pf+"-size");const m=$(pf+"-mode").value;sd.disabled=sz.disabled=(m!=="side");$(pf+"-size-v").textContent=sz.value;$(pf+"-op-v").textContent=$(pf+"-op").value;$(pf+"-dim-v").textContent=$(pf+"-dim").value;const dm=$(pf+"-dim");dm.disabled=(m==="classic")}
["en","se"].forEach(pf=>["mode","side","size","op","dim"].forEach(k=>{const el=$(pf+"-"+k);if(el){el.oninput=()=>dspSync(pf);el.onchange=()=>dspSync(pf)}}));
dspSync("en");dspSync("se");
const dspOf=x=>({mode:x&&x.mode,side:x&&x.side,size:x&&x.size,opacity:x&&x.opacity,bgDim:x&&x.bgDim});
/* معاينة داخل إطار موبايل عشان النسب تطلع زي التطبيق بالظبط */
function entPreview(imageUrl,soundUrl,sec,disp){
  const old=document.getElementById("en-pv");if(old)old.remove();
  const d=dspNorm(disp);
  const ov=document.createElement("div");ov.id="en-pv";
  ov.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;cursor:pointer";
  const ph=document.createElement("div");
  ph.style.cssText="position:relative;height:min(84vh,760px);aspect-ratio:9/19.5;max-width:94vw;overflow:hidden;border-radius:26px;border:2px solid #3b2f6b;background:linear-gradient(180deg,#1a1038,#0b0720 60%,#150a2e)";
  /* مقاعد وهمية للمقارنة */
  const seats=document.createElement("div");seats.style.cssText="position:absolute;left:0;right:0;top:16%;display:grid;grid-template-columns:repeat(4,1fr);gap:18px 8px;padding:0 12px;opacity:.55";
  for(let i=0;i<8;i++){const c=document.createElement("div");c.style.cssText="aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#5b3fa8,#2a1a5e);border:2px solid #7c5cd6";seats.appendChild(c)}
  ph.appendChild(seats);
  const vid=isVid(imageUrl);
  const img=document.createElement(vid?"video":"img");
  img.onerror=()=>{img.replaceWith(Object.assign(document.createElement("div"),{textContent:vid?"⚠️ تعذر تشغيل الفيديو — تأكد من الرابط (mp4)":"⚠️ تعذر تحميل الصورة — تأكد من الرابط",style:"position:absolute;top:40%;width:100%;text-align:center;color:#ffd96b;font-weight:800"}))};
  if(vid){img.playsInline=true;img.autoplay=true;img.muted=!!soundUrl;img.preload="auto"}
  img.src=imageUrl;
  const bg=document.createElement("div");
  const pill=document.createElement("div");pill.textContent="👤 اسم المستخدم — دخل الغرفة الآن ✨";
  pill.style.cssText="position:absolute;left:50%;transform:translateX(-50%);bottom:12%;max-width:92%;white-space:nowrap;padding:7px 16px;border-radius:99px;border:1px solid rgba(255,208,96,.85);background:linear-gradient(135deg,rgba(18,12,3,.94),rgba(66,44,10,.94));color:#fff;font-size:12px;font-weight:800";
  if(d.mode==="classic"){
    bg.style.cssText="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 46%,rgba(46,28,8,.55),rgba(0,0,0,.9))";
    img.style.cssText="position:absolute;left:2%;top:50%;transform:translateY(-50%);width:96%;max-height:48%;object-fit:contain;opacity:"+d.opacity/100;
  }else{
    bg.style.cssText="position:absolute;inset:0;background:rgba(0,0,0,"+d.bgDim/100+")";
    if(d.mode==="full"||d.mode==="fit")img.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:"+(d.mode==="full"?"cover":"contain")+";opacity:"+d.opacity/100;
    else{img.style.cssText="position:absolute;top:30%;"+(d.side==="left"?"left":"right")+":2%;width:"+d.size+"%;max-height:36%;object-fit:contain;opacity:"+d.opacity/100;
      pill.style.cssText+=";transform:none;left:auto;right:auto;bottom:auto;top:calc(30% + "+Math.round(d.size*0.6)+"%);"+(d.side==="left"?"left":"right")+":2%;font-size:11px;padding:5px 12px"}
  }
  ph.append(bg,img,pill);
  const tip=document.createElement("div");tip.textContent="معاينة ("+DSP_MODES[d.mode]+") — اضغط للإغلاق";tip.style.cssText="color:#fff;opacity:.8;font-size:13px";
  ov.append(ph,tip);document.body.appendChild(ov);
  if(vid){const pp=img.play&&img.play();if(pp&&pp.catch)pp.catch(()=>{img.muted=true;try{img.play()}catch(e){}})}
  let au=null;if(soundUrl){try{au=new Audio(soundUrl);au.volume=.85;const p=au.play();if(p&&p.catch)p.catch(()=>toast("تعذر تشغيل الصوت — تأكد من الرابط"))}catch(e){}}
  const close=()=>{clearTimeout(t);try{if(au)au.pause();if(vid)img.pause()}catch(e){}ov.remove()};
  const t=setTimeout(close,Math.max(3,Math.min(10,Number(sec)||5))*1000+1500);ov.onclick=close;
}
/* نافذة تعديل شكل العرض لدخولية موجودة (مكتبة أو متجر) */
function dspEditor(id){
  const x=entCat()[id];if(!x)return;
  const old=document.getElementById("dsp-ed");if(old)old.remove();
  const ov=document.createElement("div");ov.id="dsp-ed";ov.style.cssText="position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:14px";
  ov.innerHTML='<div class="card" style="max-width:560px;width:100%;max-height:92vh;overflow:auto"><h3>🎛️ شكل ظهور «'+esc(x.name||"دخولية")+'»</h3>'+
  '<div class="row"><label class="grow">شكل ظهور الدخولية<select id="dd-mode">'+Object.keys(DSP_MODES).map(k=>'<option value="'+k+'">'+DSP_MODES[k]+'</option>').join("")+'</select></label>'+
  '<label class="grow">جهة الدخول (للصغيرة)<select id="dd-side"><option value="right">من اليمين</option><option value="left">من الشمال</option></select></label></div>'+
  '<div class="row"><label class="grow">حجم الصورة (للصغيرة): <b id="dd-size-v"></b>%<input id="dd-size" type="range" min="25" max="90" /></label>'+
  '<label class="grow">شفافية الصورة: <b id="dd-op-v"></b>%<input id="dd-op" type="range" min="20" max="100" /></label>'+
  '<label class="grow">تعتيم الخلفية: <b id="dd-dim-v"></b>% (0 = شفافة)<input id="dd-dim" type="range" min="0" max="100" /></label></div>'+
  '<div class="row" style="margin-top:8px"><button class="btn ghost" id="dd-pv" type="button">▶ معاينة</button><button class="btn ok" id="dd-save" type="button">💾 حفظ</button><button class="btn ghost" id="dd-x" type="button">إغلاق</button></div>'+
  '<div class="mut" style="margin-top:6px">التعديل بيسري فوراً على كل المستخدمين (حتى اللي اشتروها أو اتهدت لهم).</div></div>';
  document.body.appendChild(ov);
  dspWrite("dd",dspOf(x));
  ["mode","side","size","op","dim"].forEach(k=>{$("dd-"+k).oninput=$("dd-"+k).onchange=()=>dspSync("dd")});
  $("dd-x").onclick=()=>ov.remove();
  $("dd-pv").onclick=()=>entPreview(x.imageUrl,x.soundUrl,x.durationSec,dspRead("dd"));
  $("dd-save").onclick=()=>run(async()=>{const d=dspRead("dd");await db.ref("app_settings/entrances/"+id).update(d);await audit({action:"entranceDisplay",note:(x.name||id)+" — "+d.mode+" / شفافية "+d.opacity+" / تعتيم "+d.bgDim});ov.remove();toast("تم حفظ شكل العرض ✅")});
}
async function cldUpload(file,cEl,pEl){
  const cloud=(cEl||$("en-cloud")).value.trim(),preset=(pEl||$("en-preset")).value.trim();
  if(!cloud||!preset)throw new Error("اكتب Cloud name و Upload preset (من إعدادات Cloudinary → Upload)");
  if(!file)throw new Error("اختر ملف أولاً");
  if(file.size>15*1024*1024)throw new Error("الملف أكبر من 15MB");
  const fd=new FormData();fd.append("file",file);fd.append("upload_preset",preset);
  const r=await fetch("https://api.cloudinary.com/v1_1/"+encodeURIComponent(cloud)+"/auto/upload",{method:"POST",body:fd});
  const j=await r.json().catch(()=>null);
  if(!r.ok||!j||!j.secure_url)throw new Error((j&&j.error&&j.error.message)||"فشل الرفع");
  try{localStorage.setItem("rvCld",JSON.stringify({cloud,preset}))}catch(e){}
  return j.secure_url;
}
function entUpBtn(btnId,fileId,targetId){
  $(btnId).onclick=async()=>{const b=$(btnId);b.disabled=true;$("en-status").textContent="جاري الرفع...";
    try{const u=await cldUpload($(fileId).files[0]);$(targetId).value=u;$("en-status").textContent="✅ تم الرفع";toast("تم الرفع");if(targetId==="en-img")entAutoDur("en")}
    catch(e){$("en-status").textContent="❌ "+(e.message||"فشل الرفع");toast(e.message||"فشل الرفع")}
    b.disabled=false};
}
entUpBtn("en-img-up","en-img-file","en-img");entUpBtn("en-snd-up","en-snd-file","en-snd");
function entForm(){
  const name=$("en-name").value.trim(),imageUrl=$("en-img").value.trim(),soundUrl=$("en-snd").value.trim();
  let sec=Math.round(Number($("en-sec").value));if(!(sec>=3))sec=5;if(sec>10)sec=10;
  if(!name){toast("اكتب اسم الدخولية");return null}
  if(!entMediaOk(imageUrl)){toast(ENT_MEDIA_ERR);return null}
  if(soundUrl&&!EN_SND_RE.test(soundUrl)){toast("رابط الصوت لازم https وينتهي بـ mp3 أو wav أو ogg");return null}
  return Object.assign({name,imageUrl,soundUrl,durationSec:sec},dspRead("en"));
}
$("en-prev").onclick=()=>{const imageUrl=$("en-img").value.trim();if(!entMediaOk(imageUrl))return toast("اكتب رابط صورة أو فيديو صحيح أولاً");entPreview(imageUrl,$("en-snd").value.trim(),$("en-sec").value,dspRead("en"))};
$("en-add").onclick=()=>run(async()=>{
  const f=entForm();if(!f)return;
  const id=db.ref("app_settings/entrances").push().key;
  await db.ref("app_settings/entrances/"+id).set(Object.assign({id,active:true,createdAt:Date.now()},f));
  await audit({action:"addEntrance",note:f.name});
  await saAutoSend("entrance",id);
  ["en-name","en-img","en-snd"].forEach(i=>$(i).value="");$("en-snd-pick").value="";dspWrite("en",{});$("en-status").textContent="✅ تم الحفظ في المكتبة";toast("تمت إضافة الدخولية");
});
/* ===== 🎭 الموشن ===== */
function emoList(){const o=(SET&&SET.emotions)||{};return Object.keys(o).map(k=>Object.assign({},o[k],{id:k})).filter(x=>x&&x.imageUrl).sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0)||(Number(a.createdAt)||0)-(Number(b.createdAt)||0))}
function emoRows(){const b=$("em-body");if(!b)return;const L=emoList();
  b.innerHTML=L.length?L.map((x,i)=>`<tr><td><img src="${esc(x.imageUrl)}" alt="" style="width:46px;height:46px;object-fit:contain;background:#0003;border-radius:10px"></td>
  <td>${esc(x.name||"—")}</td><td>${esc(x.sec||4)} ث</td>
  <td>${x.active===false?"⛔ مخفي":"✅ ظاهر"}</td>
  <td style="white-space:nowrap"><button class="btn ghost sm" data-em-up="${esc(x.id)}" ${i?"":"disabled"}>▲</button> <button class="btn ghost sm" data-em-dn="${esc(x.id)}" ${i<L.length-1?"":"disabled"}>▼</button>
  <button class="btn ghost sm" data-em-nm="${esc(x.id)}">✏️</button> <button class="btn ghost sm" data-em-tg="${esc(x.id)}">${x.active===false?"إظهار":"إخفاء"}</button> <button class="btn bad sm" data-em-del="${esc(x.id)}">🗑️</button></td></tr>`).join(""):`<tr><td colspan="5" class="mut">مفيش موشن لسه — ارفع أول واحد من فوق.</td></tr>`}
(function(){
  try{const c=JSON.parse(localStorage.getItem("rvCld")||"null");if(c){$("em-cloud").value=c.cloud||"";$("em-preset").value=c.preset||""}}catch(e){}
  if(!$("em-cloud").value)$("em-cloud").value=($("en-cloud")&&$("en-cloud").value)||"lplvzed5";
  if(!$("em-preset").value&&$("en-preset")&&$("en-preset").value)$("em-preset").value=$("en-preset").value;
  const secVal=()=>{let n=Math.round(Number($("em-sec").value));if(!(n>=2))n=4;return Math.min(8,n)};
  const nextOrder=()=>emoList().reduce((m,x)=>Math.max(m,Number(x.order)||0),0)+1;
  async function addOne(imageUrl,name,order){const id=db.ref("app_settings/emotions").push().key;
    await db.ref("app_settings/emotions/"+id).set({id,name:name||"",imageUrl,sec:secVal(),active:true,order,createdAt:Date.now()});return id}
  $("em-up").onclick=async()=>{const files=[...($("em-file").files||[])];if(!files.length)return toast("اختر صورة أو أكتر الأول");
    const b=$("em-up");b.disabled=true;let ok=0,ord=nextOrder();const one=files.length===1;
    for(let i=0;i<files.length;i++){$("em-status").textContent=`جاري رفع ${i+1} / ${files.length}...`;
      try{const u=await cldUpload(files[i],$("em-cloud"),$("em-preset"));const nm=one&&$("em-name").value.trim()||files[i].name.replace(/\.[^.]+$/,"");
        await addOne(u,nm,ord++);ok++}
      catch(e){$("em-status").textContent="❌ "+(e.message||"فشل الرفع");toast(e.message||"فشل الرفع");break}}
    b.disabled=false;if(ok){$("em-status").textContent=`✅ اتضاف ${ok} موشن`;$("em-file").value="";$("em-name").value="";try{await audit({action:"addEmotion",note:ok+" موشن"})}catch(e){}}};
  $("em-add").onclick=()=>run(async()=>{const u=$("em-img").value.trim();if(!EN_IMG_RE.test(u))return toast("رابط الصورة لازم https وينتهي بـ GIF أو PNG أو WEBP");
    await addOne(u,$("em-name").value.trim(),nextOrder());$("em-img").value="";$("em-name").value="";$("em-status").textContent="✅ تمت الإضافة";toast("تمت إضافة الموشن");try{await audit({action:"addEmotion",note:u})}catch(e){}});
  $("em-body").onclick=e=>{const g=a=>{const t=e.target.closest("["+a+"]");return t&&t.getAttribute(a)};
    const up=g("data-em-up"),dn=g("data-em-dn"),nm=g("data-em-nm"),tg=g("data-em-tg"),del=g("data-em-del");
    const L=emoList();
    if(up||dn){const id=up||dn,i=L.findIndex(x=>x.id===id),j=up?i-1:i+1;if(i<0||j<0||j>=L.length)return;
      const u={};L.forEach((x,k)=>u[x.id]=k+1);const t=u[L[i].id];u[L[i].id]=u[L[j].id];u[L[j].id]=t;
      return run(async()=>{const m={};Object.keys(u).forEach(k=>m["app_settings/emotions/"+k+"/order"]=u[k]);await db.ref().update(m)})}
    if(nm){const x=(SET.emotions||{})[nm]||{};const v=prompt("اسم الموشن:",x.name||"");if(v===null)return;return run(async()=>{await db.ref("app_settings/emotions/"+nm+"/name").set(v.trim());toast("تم التحديث")})}
    if(tg){const x=(SET.emotions||{})[tg]||{};return run(async()=>{await db.ref("app_settings/emotions/"+tg+"/active").set(x.active===false);toast("تم التحديث")})}
    if(del){if(!confirm("حذف الموشن نهائياً؟"))return;return run(async()=>{await db.ref("app_settings/emotions/"+del).remove();try{await audit({action:"deleteEmotion",note:del})}catch(e){}toast("تم الحذف")})}};
})();
$("en-default-save").onclick=()=>run(async()=>{
  const v=$("en-default").value;
  await db.ref("app_settings").update({defaultEntrance:v});
  await audit({action:"setDefaultEntrance",note:v});toast("تم حفظ الدخولية الافتراضية");
});
$("en-grant").onclick=()=>run(async()=>{
  const entranceId=$("en-grant-ent").value,typedId=$("en-user-id").value.trim();let uid=$("en-user").value;
  if(typedId){const m=Object.keys(P||{}).find(k=>String((P[k]||{}).specialId||"").trim()===typedId||k===typedId);if(!m)return toast("لم يتم العثور على مستخدم بهذا ID");uid=m}
  if(!uid||!entranceId)return toast("اختر الدخولية والمستخدم");
  const ms=Number($("en-dur").value)||0,expiresAt=ms?Date.now()+ms:0;
  if(entranceId==="builtin"){
    await db.ref("app_settings/entranceGrants/"+uid).set({entranceId,name:entName(entranceId),grantedAt:Date.now(),expiresAt});
  }else{
    const e=entCat()[entranceId];if(!e)return toast("الدخولية غير موجودة في المكتبة");
    const item={id:entranceId,name:e.name||"دخولية",imageUrl:e.imageUrl,soundUrl:e.soundUrl||"",durationSec:e.durationSec||5};
    await db.ref("users/"+uid+"/entrances/"+entranceId).set(Object.assign({grantedAt:Date.now(),expiresAt},item));
    const act=Object.assign({expiresAt},item);
    await db.ref("publicProfiles/"+uid+"/activeEntrance").set(act);
    await db.ref("users/"+uid+"/activeEntrance").set(act);
  }
  await audit({action:"grantEntrance",targetUid:uid,note:entName(entranceId)});
  $("en-user-id").value="";$("en-user").value="";toast("تم إهداء الدخولية للمستخدم 🎁");
});
$("en-body").onclick=e=>{
  const pv=e.target.closest("[data-en-pv]"),tg=e.target.closest("[data-en-tg]"),dl=e.target.closest("[data-en-del]"),sl=e.target.closest("[data-en-sale]");
  if(sl){const id=sl.dataset.enSale,x=entCat()[id]||{};
    if(x.forSale===true){if(!confirm("إزالة الدخولية من المتجر؟ (اللي اشتراها تفضل معاه)"))return;return run(async()=>{await db.ref("app_settings/entrances/"+id+"/forSale").set(false);await audit({action:"removeStoreEntrance",note:id});toast("تمت الإزالة من المتجر")})}
    const pr=prompt("سعر الدخولية (عملات):",x.price||5000);if(pr===null)return;const price=Math.floor(Number(pr));if(!(price>=0))return toast("سعر غير صحيح");
    const dy=prompt("مدة الملكية بالأيام (0 = دائمة):",x.days==null?30:x.days);if(dy===null)return;const days=Math.max(0,Math.floor(Number(dy)||0));
    return run(async()=>{await db.ref("app_settings/entrances/"+id).update({forSale:true,price,days});await audit({action:"addStoreEntrance",note:(x.name||id)+" — "+price});toast("اتضافت للمتجر 🛍️")})}
  if(pv){const x=entCat()[pv.dataset.enPv];if(x)entPreview(x.imageUrl,x.soundUrl,x.durationSec,dspOf(x));return}
  const ds=e.target.closest("[data-en-disp]");if(ds){dspEditor(ds.dataset.enDisp);return}
  if(tg)return run(async()=>{const id=tg.dataset.enTg;await db.ref("app_settings/entrances/"+id+"/active").set((entCat()[id]||{}).active===false);toast("تم التحديث")});
  if(dl){const id=dl.dataset.enDel;if(!confirm("حذف الدخولية من المكتبة؟ (اللي اتهدت له هيرجع للافتراضية)"))return;
    run(async()=>{await db.ref("app_settings/entrances/"+id).remove();if(SET.defaultEntrance===id)await db.ref("app_settings").update({defaultEntrance:"builtin"});await audit({action:"deleteEntrance",note:id});toast("تم الحذف")})}
};
$("en-grants").onclick=e=>{const b=e.target.closest("[data-en-rv]");if(!b)return;if(!confirm("سحب الدخولية من هذا المستخدم؟"))return;run(async()=>{await db.ref("app_settings/entranceGrants/"+b.dataset.enRv).remove();toast("تم السحب")})};


/* ===================== 🛍️ إدارة المتجر — تبويبات الأقسام ===================== */
const ST_TABS=[["frame","🖼️","الإطار",true],["entry","🚗","الدخولة",true],["ring","💍","الخاتم",false],["ride","🐎","الركوبة",false],["bubble","💬","إطار الفقاعات",false],["bg","🌄","خلفية الصفحة الشخصية",false]];
function stTab(k){
  const tab=ST_TABS.find(x=>x[0]===k)||ST_TABS[0];
  document.querySelectorAll("[data-stp]").forEach(e=>e.classList.add("hidden"));
  const target=tab[3]?tab[0]:"soon";
  const pn=document.querySelector('[data-stp="'+target+'"]');if(pn)pn.classList.remove("hidden");
  if(!tab[3]){$("st-soon-ic").textContent=tab[1];$("st-soon-t").textContent="قسم «"+tab[2]+"» — قريباً"}
  document.querySelectorAll("[data-st-tab]").forEach(b=>b.classList.toggle("on",b.dataset.stTab===tab[0]));
}
$("st-tabs").innerHTML=ST_TABS.map(x=>'<button class="st-tab'+(x[3]?'':' soon')+'" type="button" data-st-tab="'+x[0]+'"><i>'+x[1]+'</i><span>'+x[2]+'<small>'+(x[3]?'لوحة تحكم مفعّلة':'قريباً')+'</small></span></button>').join("");
$("st-tabs").onclick=e=>{const b=e.target.closest("[data-st-tab]");if(b)stTab(b.dataset.stTab)};
stTab("frame");

/* ----- قسم الدخولة ----- */
try{const s=JSON.parse(localStorage.getItem("rvCld")||"null");$("se-cloud").value=(s&&s.cloud)||"lplvzed5";if(s&&s.preset)$("se-preset").value=s.preset}catch(e){$("se-cloud").value="lplvzed5"}
function seSoundPick(){
  const sel=$("se-snd-pick");if(!sel)return;
  const l=Object.keys(SN||{}).map(k=>SN[k]).filter(x=>x&&x.url);
  sel.innerHTML='<option value="">— أو اختر من مكتبة الأصوات —</option>'+l.map(x=>'<option value="'+esc(x.url)+'">'+esc(x.name)+'</option>').join("");
}
$("se-snd-pick").onchange=()=>{if($("se-snd-pick").value)$("se-snd").value=$("se-snd-pick").value};
function seUpBtn(btnId,fileId,targetId){
  $(btnId).onclick=async()=>{const b=$(btnId);b.disabled=true;$("se-status").textContent="جاري الرفع...";
    try{const u=await cldUpload($(fileId).files[0],$("se-cloud"),$("se-preset"));$(targetId).value=u;$("se-status").textContent="✅ تم الرفع";toast("تم الرفع");if(targetId==="se-img")entAutoDur("se")}
    catch(e){$("se-status").textContent="❌ "+(e.message||"فشل الرفع");toast(e.message||"فشل الرفع")}
    b.disabled=false};
}
seUpBtn("se-img-up","se-img-file","se-img");seUpBtn("se-snd-up","se-snd-file","se-snd");
function seForm(){
  const name=$("se-name").value.trim(),imageUrl=$("se-img").value.trim(),soundUrl=$("se-snd").value.trim();
  const price=Math.floor(Number($("se-price").value)),days=Math.max(0,Math.floor(Number($("se-days").value)||0)),order=Math.floor(Number($("se-order").value)||0);
  let sec=Math.round(Number($("se-sec").value));if(!(sec>=3))sec=5;if(sec>10)sec=10;
  if(!name){toast("اكتب اسم الدخولية");return null}
  if(!entMediaOk(imageUrl)){toast(ENT_MEDIA_ERR);return null}
  if(soundUrl&&!EN_SND_RE.test(soundUrl)){toast("رابط الصوت لازم https وينتهي بـ mp3 أو wav أو ogg");return null}
  if(!(price>=0)){toast("السعر غير صحيح");return null}
  return Object.assign({name,imageUrl,soundUrl,durationSec:sec,price,days,order},dspRead("se"));
}
$("se-prev").onclick=()=>{const u=$("se-img").value.trim();if(!entMediaOk(u))return toast("اكتب رابط صورة أو فيديو صحيح أولاً");entPreview(u,$("se-snd").value.trim(),$("se-sec").value,dspRead("se"))};
$("se-add").onclick=()=>run(async()=>{
  const f=seForm();if(!f)return;
  const id=db.ref("app_settings/entrances").push().key;
  await db.ref("app_settings/entrances/"+id).set(Object.assign({id,forSale:true,active:true,createdAt:Date.now()},f));
  await saAutoSend("entrance",id);
  await audit({action:"addStoreEntrance",note:f.name+" — "+f.price});
  ["se-name","se-img","se-snd"].forEach(i=>$(i).value="");$("se-snd-pick").value="";dspWrite("se",{});$("se-status").textContent="✅ اتضافت للمتجر";toast("تمت إضافة الدخولية للمتجر 🛍️");
});
function seRender(){
  const tb=$("se-body");if(!tb)return;
  const cat=entCat();
  const rows=Object.keys(cat).map(id=>Object.assign({id},cat[id])).filter(e=>e&&e.forSale===true).sort((a,b)=>(Number(a.order||0)-Number(b.order||0))||((b.createdAt||0)-(a.createdAt||0)));
  stStats("st-stats-entry",rows);
  tb.innerHTML=rows.map(e=>'<tr><td>'+mediaThumb(e.imageUrl,"st-pv")+'</td><td><b>'+esc(e.name||"دخولية")+'</b></td><td>'+num(e.price)+'</td><td>'+(Number(e.days)?esc(e.days)+" يوم":"دائمة")+'</td><td>'+esc(e.durationSec||5)+' ث</td><td>'+(e.soundUrl?"🔊":"—")+'</td><td>'+(e.active===false?'<span class="pill off">⏸️ مخفية</span>':'<span class="pill">✅ معروضة</span>')+'</td><td><div class="row">'+
    '<button class="btn sm" data-se-pv="'+esc(e.id)+'">▶</button><button class="btn ghost sm" data-se-disp="'+esc(e.id)+'">🎛️ العرض</button><button class="btn ghost sm" data-se-price="'+esc(e.id)+'">السعر</button><button class="btn ghost sm" data-se-days="'+esc(e.id)+'">المدة</button><button class="btn ghost sm" data-se-tog="'+esc(e.id)+'">'+(e.active===false?"إظهار":"إخفاء")+'</button><button class="btn bad sm" data-se-rm="'+esc(e.id)+'">إزالة</button></div></td></tr>').join("")||'<tr><td colspan="8" class="mut">المتجر فاضي — أضف أول دخولية من الأعلى</td></tr>';
}
$("se-body").onclick=e=>{
  const pv=e.target.closest("[data-se-pv]"),pr=e.target.closest("[data-se-price]"),dy=e.target.closest("[data-se-days]"),tg=e.target.closest("[data-se-tog]"),rm=e.target.closest("[data-se-rm]");
  if(pv){const x=entCat()[pv.dataset.sePv];if(x)entPreview(x.imageUrl,x.soundUrl,x.durationSec,dspOf(x));return}
  const ds=e.target.closest("[data-se-disp]");if(ds){dspEditor(ds.dataset.seDisp);return}
  run(async()=>{
    if(pr){const id=pr.dataset.sePrice,v=prompt("السعر الجديد (عملات):",(entCat()[id]||{}).price);if(v===null)return;const n=Math.floor(Number(v));if(!(n>=0))return toast("سعر غير صحيح");await db.ref("app_settings/entrances/"+id+"/price").set(n);await audit({action:"storeEntrancePrice",note:id+" → "+n});toast("تم تعديل السعر")}
    if(dy){const id=dy.dataset.seDays,v=prompt("مدة الملكية بالأيام (0 = دائمة):",(entCat()[id]||{}).days||0);if(v===null)return;const n=Math.max(0,Math.floor(Number(v)||0));await db.ref("app_settings/entrances/"+id+"/days").set(n);await audit({action:"storeEntranceDays",note:id+" → "+n});toast("تم تعديل المدة")}
    if(tg){const id=tg.dataset.seTog;await db.ref("app_settings/entrances/"+id+"/active").set((entCat()[id]||{}).active===false);toast("تم التحديث")}
    if(rm){const id=rm.dataset.seRm;if(!confirm("إزالة الدخولية من المتجر؟ (اللي اشتراها تفضل معاه، وهتفضل في مكتبة الدخوليات)"))return;await db.ref("app_settings/entrances/"+id+"/forSale").set(false);await audit({action:"removeStoreEntrance",note:id});toast("تمت الإزالة من المتجر")}
  });
};

/* ----- الدخوليات المفعّلة عند المستخدمين ----- */
function entActivesRows(){
  const tb=$("en-actives");if(!tb)return;const rows=[];
  Object.keys(P||{}).forEach(uid=>{const p=P[uid]||{},a=p.activeEntrance;if(a&&a.id)rows.push({uid,name:p.name||uid,sid:p.specialId||uid,a})});
  tb.innerHTML=rows.map(r=>{const exp=Number(r.a.expiresAt);return '<tr><td>'+esc(r.name)+'<div class="mut">'+esc(r.sid)+'</div></td><td>'+esc(r.a.name||"دخولية")+'</td><td>'+(exp?(exp<Date.now()?'<span class="mut">منتهية</span>':esc(new Date(exp).toLocaleString("ar-EG"))):"بدون انتهاء")+'</td><td><button class="btn bad sm" data-ea-rv="'+esc(r.uid)+'" data-ea-id="'+esc(r.a.id)+'">سحب</button></td></tr>'}).join("")||'<tr><td colspan="4" class="mut">لا توجد دخوليات مفعّلة حالياً</td></tr>';
}
$("en-actives").onclick=e=>{const b=e.target.closest("[data-ea-rv]");if(!b)return;const uid=b.dataset.eaRv,id=b.dataset.eaId;if(!confirm("سحب الدخولية من حقيبة هذا المستخدم؟"))return;
  run(async()=>{await db.ref("users/"+uid+"/entrances/"+id).remove();await db.ref("publicProfiles/"+uid+"/activeEntrance").remove();await db.ref("users/"+uid+"/activeEntrance").remove();await audit({action:"revokeEntrance",targetUid:uid,note:id});toast("تم السحب")})};

async function loadCup(){
  const tb=$("c-body");tb.innerHTML=`<tr><td colspan="4" class="mut">جاري التحميل...</td></tr>`;
  try{const v=(await db.ref("giftEvents").once("value")).val()||{},t={};
    Object.values(v).forEach(room=>Object.values(room||{}).forEach(e=>{if(!e||!e.fromUid)return;const n=Math.max(1,Number(e.count||1));const x=t[e.fromUid]||(t[e.fromUid]={name:e.fromName,c:0,v:0});x.c+=n;x.v+=n*Number(e.price||0)}));
    const l=Object.keys(t).map(k=>Object.assign({u:k},t[k])).sort((a,b)=>b.v-a.v||b.c-a.c);
    tb.innerHTML=l.map((x,i)=>`<tr><td>${i<3?["🥇","🥈","🥉"][i]:i+1}</td><td><b>${esc(nameOf(x.u)!==x.u?nameOf(x.u):x.name)}</b></td><td>${num(x.c)}</td><td>${num(x.v)}</td></tr>`).join("")||`<tr><td colspan="4" class="mut">لا توجد هدايا مسجلة</td></tr>`;
  }catch(e){tb.innerHTML=`<tr><td colspan="4" class="mut">تعذر التحميل</td></tr>`}
}
$("cup-refresh").onclick=loadCup;
$("cup-reset").onclick=()=>{if(confirm("تصفير كل الكاسات في كل الغرف؟"))run(async()=>{const up={giftEvents:null};Object.keys(R||{}).forEach(id=>{up["rooms/"+id+"/giftTotal"]=null;up["rooms/"+id+"/seatHearts"]=null;up["rooms/"+id+"/giftSenders"]=null});await db.ref().update(up);await audit({action:"resetAllCups"});toast("تم التصفير");loadCup()})};

const ODDS=[["0×",0],["0.5×",.5],["1×",1],["2×",2],["5×",5],["10×",10]];
function lk(){const p=Math.max(1,Math.floor(Number($("lk-price").value||100)));$("lk-body").innerHTML=ODDS.map(o=>`<tr><td><b>${o[0]}</b></td><td>${num(Math.floor(p*o[1]))}</td></tr>`).join("")}
$("lk-price").oninput=lk;lk();

function banners(){$("b-body").innerHTML=B.map((u,i)=>`<tr><td><img class="thumb" src="${esc(u)}"></td><td class="mut" style="word-break:break-all">${esc(u)}</td><td><button class="btn bad sm" data-bd="${i}">حذف</button></td></tr>`).join("")||`<tr><td class="mut">لا توجد بنرات</td></tr>`}
$("b-add").onclick=()=>{const u=$("b-url").value.trim();if(!/^https?:\/\//.test(u))return toast("اكتب رابطاً صحيحاً");run(async()=>{await db.ref("banners").set(B.concat([u]));await audit({action:"addBanner",note:u});$("b-url").value="";toast("تمت الإضافة")})};
$("quick-banner").onclick=()=>{go("banners");setTimeout(()=>$("b-url").focus(),50)};
$("b-url").addEventListener("keydown",e=>{if(e.key==="Enter")$("b-add").click()});
$("b-body").onclick=e=>{const d=e.target.closest("[data-bd]");if(d)run(async()=>{const n=B.slice();n.splice(Number(d.dataset.bd),1);await db.ref("banners").set(n.length?n:null);await audit({action:"deleteBanner"});toast("تم الحذف")})};

function fillSettings(){$("s-maint").checked=SET.maintenanceMode===true;$("s-msg").value=SET.maintenanceMessage||"";$("s-room").checked=SET.allowCreateRoom!==false;$("s-gifts").checked=SET.giftsEnabled!==false}
$("s-save").onclick=()=>run(async()=>{const v={maintenanceMode:$("s-maint").checked,maintenanceMessage:$("s-msg").value.trim(),allowCreateRoom:$("s-room").checked,giftsEnabled:$("s-gifts").checked};
  await db.ref("app_settings").update(v);await audit({action:"updateSettings",note:JSON.stringify(v)});toast("تم حفظ الإعدادات")});
/* ===== 📅 تسجيل الحضور اليومي: تفعيل/إيقاف + تعديل مكافآت الأيام السبعة ===== */
var CK_DEF=[
  {day:1,type:"frame",id:"daily_frame_d1",name:"إطار الحضور",days:5,imageUrl:"https://cdn.imagetourls.com/image/vF6LeFyw.png"},
  {day:2,type:"entrance",id:"daily_entrance_d2",name:"دخولية عربية",days:4,imageUrl:"https://cdn.imagetourls.com/image/6M4KO1UL.gif"},
  {day:3,type:"coins",amount:1000},
  {day:4,type:"entrance",id:"daily_entrance_d4",name:"دخولية عربية بنفسجي",days:3,imageUrl:"https://cdn.imagetourls.com/image/nvrYcg6E.gif"},
  {day:5,type:"coins",amount:2000},
  {day:6,type:"coins",amount:5000},
  {day:7,type:"entrance",id:"daily_entrance_d7",name:"دخولية عربية بنفسجي أحمر",days:2,imageUrl:"https://cdn.imagetourls.com/image/dhDSReyk.gif"}
];
var ckDirty=false;
function ckCur(){const c=SET.dailyCheckin||{},v=c.rewards,a=Array.isArray(v)?v:(v&&typeof v==="object"?Object.values(v):[]);return a.length===7?a:CK_DEF}
function ckRowTog(i){const t=$("ck_t_"+i).value,coin=t==="coins";$("ck_a_"+i).disabled=!coin;["n","d","u","s"].forEach(k=>{$("ck_"+k+"_"+i).disabled=coin;});$("ck_s_"+i).disabled=coin||t!=="entrance"}
function ckFill(){
  if(!$("ck-body")||ckDirty)return;
  $("ck-on").checked=!(SET.dailyCheckin&&SET.dailyCheckin.enabled===false);
  const cur=ckCur();
  $("ck-body").innerHTML=cur.map((r,i)=>{r=r||{};const t=r.type||"coins";
    return '<tr data-i="'+i+'"><td><b>'+(i+1)+'</b></td>'+
    '<td><select id="ck_t_'+i+'"><option value="coins"'+(t==="coins"?" selected":"")+'>🪙 عملات</option><option value="frame"'+(t==="frame"?" selected":"")+'>👑 إطار</option><option value="entrance"'+(t==="entrance"?" selected":"")+'>🚗 دخولية</option></select></td>'+
    '<td><input id="ck_a_'+i+'" type="number" min="1" value="'+esc(r.amount||"")+'" style="width:90px"></td>'+
    '<td><input id="ck_n_'+i+'" value="'+esc(r.name||"")+'" style="width:130px"></td>'+
    '<td><input id="ck_d_'+i+'" type="number" min="0" value="'+esc(r.days!=null?r.days:"")+'" style="width:70px"></td>'+
    '<td><input id="ck_u_'+i+'" value="'+esc(r.imageUrl||"")+'" style="width:190px;direction:ltr"></td>'+
    '<td><input id="ck_s_'+i+'" value="'+esc(r.soundUrl||"")+'" style="width:170px;direction:ltr"></td></tr>'}).join("");
  cur.forEach((r,i)=>ckRowTog(i));
}
$("ck-body").addEventListener("input",()=>{ckDirty=true});
$("ck-body").addEventListener("change",e=>{ckDirty=true;const tr=e.target.closest("tr");if(tr&&e.target.id&&e.target.id.indexOf("ck_t_")===0)ckRowTog(Number(tr.dataset.i))});
$("ck-on").addEventListener("change",()=>{ckDirty=true});
$("ck-save").onclick=()=>run(async()=>{
  const old=ckCur(),list=[];
  for(let i=0;i<7;i++){
    const t=$("ck_t_"+i).value,day=i+1;
    if(t==="coins"){const a=Math.floor(Number($("ck_a_"+i).value));if(!(a>=1))return toast("اليوم "+day+": اكتب عدد العملات (1 أو أكتر)");list.push({day,type:"coins",amount:a});continue}
    const url=$("ck_u_"+i).value.trim();if(!/^https?:\/\//i.test(url))return toast("اليوم "+day+": رابط الصورة لازم يبدأ بـ https://");
    const o=old[i]||{},id=(o.type===t&&o.id)?o.id:"daily_"+t+"_d"+day;
    const item={day,type:t,id,name:$("ck_n_"+i).value.trim().slice(0,40)||(t==="frame"?"إطار":"دخولية"),days:Math.max(0,Math.floor(Number($("ck_d_"+i).value)||0)),imageUrl:url};
    if(t==="entrance"){const so=$("ck_s_"+i).value.trim();if(so){if(!/^https?:\/\//i.test(so))return toast("اليوم "+day+": رابط الصوت لازم يبدأ بـ https://");item.soundUrl=so}}
    list.push(item);
  }
  const enabled=$("ck-on").checked;
  await db.ref("app_settings/dailyCheckin").set({enabled,rewards:list});
  ckDirty=false;
  await audit({action:"updateCheckin",note:(enabled?"مفعّل":"موقوف")+" — 7 مكافآت"});
  toast("تم حفظ تسجيل الحضور ✅");
});
$("ck-reset").onclick=()=>{if(!confirm("رجوع لمكافآت تسجيل الحضور الافتراضية؟"))return;run(async()=>{await db.ref("app_settings/dailyCheckin/rewards").remove();ckDirty=false;await audit({action:"resetCheckinRewards"});ckFill();toast("رجعت المكافآت الافتراضية")})};


function reports(){$("rp-body").innerHTML=Object.keys(RP).map(k=>RP[k]).sort((a,b)=>(b.t||0)-(a.t||0)).map(r=>`<tr><td>${esc(r.reporterName)}</td><td>${esc(r.targetName)}</td><td>${esc(r.reason)}</td><td><span class="pill ${r.status==="resolved"?"":"off"}">${r.status==="resolved"?"تم":"مفتوح"}</span></td>
  <td><div class="row"><button class="btn ok sm" data-rs="${esc(r.id)}">تم الحل</button><button class="btn bad sm" data-rd="${esc(r.id)}">حذف</button></div></td></tr>`).join("")||`<tr><td colspan="5" class="mut">لا توجد بلاغات</td></tr>`}
$("rp-body").onclick=e=>{const s=e.target.closest("[data-rs]"),d=e.target.closest("[data-rd]");
  if(s)run(()=>db.ref("reports/"+s.dataset.rs+"/status").set("resolved"));if(d)run(()=>db.ref("reports/"+d.dataset.rd).remove())};

/* ===== الشحن + الماسات + متجر الإطارات ===== */
const ECON="https://rv-api-prince12yua.vercel.app";
let TP={};
/* إرسال العنصر الجديد من المكتبة لكل السوبر أدمن (الاختيار بيتحفظ على الجهاز) */
function saAutoInit(){
  try{const on=localStorage.getItem("rvSaAuto"),d=localStorage.getItem("rvSaAutoDays");if(on!==null)$("sa-auto").checked=on==="1";if(d!==null)$("sa-auto-days").value=d}catch(e){}
  $("sa-auto").onchange=$("sa-auto-days").onchange=()=>{try{localStorage.setItem("rvSaAuto",$("sa-auto").checked?"1":"0");localStorage.setItem("rvSaAutoDays",$("sa-auto-days").value)}catch(e){}};
}
async function saAutoSend(type,itemId){
  if(!$("sa-auto").checked)return;
  try{const r=await callApi("/admin/superAdminStockSet",{all:true,type,itemId,days:Number($("sa-auto-days").value)||0});toast("نزل في المتجر الموحد 📢")}
  catch(e){toast("اتحفظ، بس ما نزلش للسوبر أدمن: "+(e.message||""))}
}
saAutoInit();
async function callApi(path,body){
  const t=await auth.currentUser.getIdToken();
  const r=await fetch(ECON+path,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+t},body:JSON.stringify(body||{})});
  let d=null;try{d=await r.json()}catch(e){}
  if(!d||!r.ok||!d.ok)throw new Error((d&&d.error)||("HTTP "+r.status));
  return d;
}


/* ===== 🧹 تصفير العملات ===== */
(function(){
  const opts=()=>({includeBonus:$("rc-bonus").checked,includeDiamonds:$("rc-dia").checked});
  const fmt=d=>"عدد الحسابات: "+num(d.accounts)+" — العملات: "+num(d.totalCoins)+" — المكافآت: "+num(d.totalBonus)+" — الماس: "+num(d.totalDiamonds);
  $("rc-preview").onclick=async()=>{try{$("rc-info").textContent="جاري الحساب...";const d=await callApi("/admin/resetAllCoins",Object.assign({dryRun:true},opts()));$("rc-info").textContent="هيتصفّر: "+fmt(d)}catch(e){$("rc-info").textContent="خطأ: "+(e.message||"")}};
  $("rc-go").onclick=async()=>{
    if($("rc-confirm").value.trim()!=="تصفير"){toast("اكتب كلمة تصفير للتأكيد");return}
    if(!confirm("متأكد؟ هيتم تصفير عملات كل المستخدمين ومفيش رجوع."))return;
    const b=$("rc-go");b.disabled=true;
    try{const d=await callApi("/admin/resetAllCoins",Object.assign({confirm:"تصفير"},opts()));$("rc-status").textContent="✅ تم التصفير — "+fmt(d);$("rc-confirm").value="";toast("تم تصفير العملات 🧹")}
    catch(e){$("rc-status").textContent="❌ "+(e.message||"تعذر التنفيذ")}
    b.disabled=false;
  };
})();
/* ===== 🏅 المستويات + تصفير تارجت الوكالات ===== */
(function(){
  const lvLook=async()=>{const u=$("lv-user").value.trim();if(!u){toast("اكتب ID المستخدم");return null}
    try{$("lv-cur").textContent="جاري التحميل...";const d=await callApi("/admin/levelLookup",{user:u});
      $("lv-cur").textContent=(d.user&&d.user.name||"مستخدم")+" — الثروة: LV."+d.wealthLevel+" ("+num(d.xp)+") — الجاذبية: LV."+d.charmLevel+" ("+num(d.charm)+")";return d}
    catch(e){$("lv-cur").textContent="خطأ: "+(e.message||"");return null}};
  $("lv-look").onclick=lvLook;
  $("lv-set").onclick=async()=>{
    const u=$("lv-user").value.trim(),w=$("lv-w").value.trim(),c=$("lv-c").value.trim();
    if(!u){toast("اكتب ID المستخدم");return}
    if(!w&&!c){toast("اكتب مستوى الثروة أو الجاذبية");return}
    if(!confirm("تأكيد تعديل المستوى؟"))return;
    const b=$("lv-set");b.disabled=true;
    try{const d=await callApi("/admin/levelSet",{user:u,wealth:w||null,charm:c||null});
      $("lv-status").textContent="✅ تم"+(d.wealthLevel?" — الثروة LV."+d.wealthLevel:"")+(d.charmLevel?" — الجاذبية LV."+d.charmLevel:"");toast("تم تعديل المستوى ✅");$("lv-w").value="";$("lv-c").value="";lvLook()}
    catch(e){$("lv-status").textContent="❌ "+(e.message||"تعذر التنفيذ")}
    b.disabled=false};
  const lrBody=()=>({kind:$("lr-kind").value});
  const lrFmt=d=>"مستخدمين هيتأثروا: "+num(d.users)+" — ثروة: "+num(d.wealthUsers)+" — جاذبية: "+num(d.charmUsers);
  $("lr-preview").onclick=async()=>{try{$("lr-info").textContent="جاري الحساب...";const d=await callApi("/admin/levelsResetAll",Object.assign({dryRun:true},lrBody()));$("lr-info").textContent=lrFmt(d)}catch(e){$("lr-info").textContent="خطأ: "+(e.message||"")}};
  $("lr-go").onclick=async()=>{
    if($("lr-confirm").value.trim()!=="تصفير"){toast("اكتب كلمة تصفير للتأكيد");return}
    if(!confirm("متأكد؟ هيتم تصفير المستويات لكل المستخدمين ومفيش رجوع."))return;
    const b=$("lr-go");b.disabled=true;
    try{const d=await callApi("/admin/levelsResetAll",Object.assign({confirm:"تصفير"},lrBody()));$("lr-status").textContent="✅ تم — "+lrFmt(d);$("lr-confirm").value="";toast("تم تصفير المستويات 🧹")}
    catch(e){$("lr-status").textContent="❌ "+(e.message||"تعذر التنفيذ")}
    b.disabled=false};
  const ltBody=()=>({scope:$("lt-scope").value,includePaid:$("lt-paid").checked,user:$("lt-user").value.trim()});
  const ltFmt=d=>"مضيفين/وكالات: "+num(d.hosts)+" — سجلات تارجت: "+num(d.targetRows)+" — ماسات متبقية: "+num(d.totalDiamonds);
  $("ta-all").onclick=async()=>{
    if(!confirm("⚡ هيتصفّر كل التارجت (ماسات + مبالغ محوّلة) لكل المضيفين والوكالات ومفيش رجوع. متأكد؟"))return;
    const b=$("ta-all");b.disabled=true;
    try{const d=await callApi("/admin/resetHostTargets",{confirm:"تصفير",scope:"all",includePaid:true});$("ta-status").textContent="✅ تم — "+ltFmt(d);toast("تم تصفير كل التارجت ⚡")}
    catch(e){$("ta-status").textContent="❌ "+(e.message||"تعذر التنفيذ")}
    b.disabled=false};
  $("lt-preview").onclick=async()=>{try{$("lt-info").textContent="جاري الحساب...";const d=await callApi("/admin/resetHostTargets",Object.assign({dryRun:true},ltBody()));$("lt-info").textContent=ltFmt(d)}catch(e){$("lt-info").textContent="خطأ: "+(e.message||"")}};
  $("lt-go").onclick=async()=>{
    if($("lt-confirm").value.trim()!=="تصفير"){toast("اكتب كلمة تصفير للتأكيد");return}
    if(!confirm("متأكد؟ هيتم تصفير ماسات التارجت لكل المضيفين ومفيش رجوع."))return;
    const b=$("lt-go");b.disabled=true;
    try{const d=await callApi("/admin/resetHostTargets",Object.assign({confirm:"تصفير"},ltBody()));$("lt-status").textContent="✅ تم — "+ltFmt(d);$("lt-confirm").value="";toast("تم تصفير ماسات التارجت 💎")}
    catch(e){$("lt-status").textContent="❌ "+(e.message||"تعذر التنفيذ")}
    b.disabled=false};
  const rcBody=()=>({room:$("rcup-room").value.trim(),scope:$("rcup-scope").value});
  const rcFmt=d=>"غرف: "+num(d.rooms)+(d.ownerName?" ("+d.ownerName+")":"")+" — إجمالي الكاس: "+num(d.total);
  $("rcup-preview").onclick=async()=>{try{$("rcup-info").textContent="جاري الحساب...";const d=await callApi("/admin/resetRoomCup",Object.assign({dryRun:true},rcBody()));$("rcup-info").textContent=rcFmt(d)}catch(e){$("rcup-info").textContent="خطأ: "+(e.message||"")}};
  $("rcup-go").onclick=async()=>{
    if($("rcup-confirm").value.trim()!=="تصفير"){toast("اكتب كلمة تصفير للتأكيد");return}
    if(!confirm("متأكد؟ هيتم تصفير كاس الغرفة ومفيش رجوع."))return;
    const b=$("rcup-go");b.disabled=true;
    try{const d=await callApi("/admin/resetRoomCup",Object.assign({confirm:"تصفير"},rcBody()));$("rcup-status").textContent="✅ تم — "+rcFmt(d);$("rcup-confirm").value="";toast("تم تصفير الكاس 🏆")}
    catch(e){$("rcup-status").textContent="❌ "+(e.message||"تعذر التنفيذ")}
    b.disabled=false};
})();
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

/* ===== 🧑‍💼 وكلاء الشحن ===== */
async function agLoad(){
  try{
    const d=await callApi("/admin/agentList");
    $("ag-body").innerHTML=(d.agents||[]).map(a=>`<tr><td>${esc(a.name||"—")}</td><td>${esc(a.specialId||a.uid)}</td><td>${num(a.balance)}</td><td>${num(a.totalIn)}</td><td>${num(a.totalOut)}</td><td>${a.active&&a.badge?RVB.agent(a.badge):"—"}</td><td>${a.active?"✅ مفعّل":"🚫 ملغي"}</td></tr>`).join("")||`<tr><td colspan="7" class="mut">مفيش وكلاء لسه</td></tr>`;
  }catch(e){toast(e.message||"تعذر تحميل الوكلاء")}
}
(function(){
  const act=async(path,body,msg)=>{try{const d=await callApi(path,body);toast(msg(d));agLoad()}catch(e){toast(e.message||"تعذر التنفيذ")}};
  const u=()=>$("ag-user").value.trim(),n=()=>Math.floor(Number($("ag-amt").value)||0);
  $("ag-badge").innerHTML=RVB.AGENTS.map(b=>`<option value="${b.key}">${b.name}</option>`).join("");
  $("ag-prev").innerHTML=RVB.AGENTS.map(b=>RVB.agent(b.key)).join("")+RVB.admin()+RVB.level(5)+RVB.level(25)+RVB.level(50)+RVB.level(99)+RVB.charm(5)+RVB.charm(45)+RVB.charm(90);
  $("ag-on").onclick=()=>{if(!u())return toast("اكتب ID المستخدم");act("/admin/agentSet",{user:u(),active:true,badge:$("ag-badge").value},()=>"تم تعيينه وكيل بالشارة المختارة ✅")};
  $("ag-off").onclick=()=>{if(!u())return toast("اكتب ID المستخدم");if(confirm("إلغاء وكالة هذا المستخدم؟ رصيده هيفضل محفوظ."))act("/admin/agentSet",{user:u(),active:false},()=>"تم إلغاء الوكالة")};
  $("ag-fund").onclick=()=>{if(!u()||n()<1)return toast("اكتب ID وكمية");if(confirm("إرسال "+num(n())+" عملة لرصيد الوكيل؟"))act("/admin/agentFund",{user:u(),amount:n()},d=>"تم ✅ رصيد الوكيل: "+num(d.balance))};
  $("ag-take").onclick=()=>{if(!u()||n()<1)return toast("اكتب ID وكمية");if(confirm("سحب "+num(n())+" عملة من رصيد الوكيل؟"))act("/admin/agentFund",{user:u(),amount:-n()},d=>"تم ✅ رصيد الوكيل: "+num(d.balance))};
})();


/* ===== 🏢 وكالات المضيفين ===== */
const HA_DEF={rate:100000,maxHosts:50,minWithdraw:1,giftPct:100,luckyPct:5,salary:[[1000000,10],[2000000,20],[3000000,30],[4000000,40],[5000000,50],[6000000,60]],exchange:[10,20,30,40,50,60],
  methods:[["payoneer","Payoneer","0.5% لكل معاملة"],["usdt","USDT-TRC20","5% - 7% لكل معاملة"],["pix","PIX","1.5$ + 0.38% لكل معاملة"],["dana","DANA","2.5% لكل معاملة"],["bank","Bank","1%~2.5% لكل معاملة"],["gcash","GCash","3% لكل معاملة"],["vodafone","Vodafone","3% لكل معاملة"]]};
function haFill(c){
  const arr=x=>Array.isArray(x)?x:(x&&typeof x==="object"?Object.values(x):[]);
  c=c||{};
  $("hc-rate").value=c.rate||HA_DEF.rate;$("hc-max").value=c.maxHosts||HA_DEF.maxHosts;$("hc-min").value=c.minWithdraw||HA_DEF.minWithdraw;$("hc-gp").value=c.giftPct!=null?c.giftPct:HA_DEF.giftPct;$("hc-lp").value=c.luckyPct!=null?c.luckyPct:HA_DEF.luckyPct;
  const sal=arr(c.salary).length?arr(c.salary).map(s=>[s.target,s.usd]):HA_DEF.salary;
  $("hc-salary").value=sal.map(s=>s[0]+","+s[1]).join("\n");
  $("hc-ex").value=(arr(c.exchange).length?arr(c.exchange):HA_DEF.exchange).join(",");
  const me=arr(c.methods).length?arr(c.methods).map(m=>[m.id,m.name,m.fee]):HA_DEF.methods;
  $("hc-methods").value=me.map(m=>m.join("|")).join("\n");
}
let haSel="",haSelName="";
async function haDetail(uid,name){
  haSel=uid;haSelName=name||"";
  try{
    const d=await callApi("/admin/hostAgencyDetail",{uid});
    $("ha-det-card").style.display="";$("ha-det-t").textContent="مضيفين وكالة: "+(name||uid)+" — دخل الشهر $"+d.monthIn;
    $("ha-det").innerHTML=(d.hosts||[]).map(h=>`<tr><td>${esc(h.name||"—")}</td><td>${esc(h.specialId||h.uid)}</td><td>${num(h.month)}</td><td>${num(h.diamonds)}</td><td>${h.joinedAt?new Date(h.joinedAt).toLocaleDateString("ar-EG"):"—"}</td><td>${h.leaveReq?"<span class=\"mut\">طلب خروج</span> ":""}<button class="btn bad sm" data-kick="${esc(h.uid)}">إخراج من الوكالة</button></td></tr>`).join("")||`<tr><td colspan="6" class="mut">مفيش مضيفين</td></tr>`;
  }catch(e){toast(e.message||"تعذر تحميل المضيفين")}
}
async function haLoad(){
  try{
    const d=await callApi("/admin/hostAgencyList");
    const o=await callApi("/admin/hostAgencyOverview");
    const byRole={bd:"BD",sa:"سوبر أدمن",admin:"الإدارة"};
    $("ha-body").innerHTML=(o.agencies||[]).map(a=>`<tr><td>${esc(a.agencyName||a.name||"—")}</td><td><b>${a.agencyId||"—"}</b></td><td>${esc(a.specialId||a.uid)}<div class="mut">${esc(a.name||"")}</div></td><td>${byRole[a.openedByRole]||"الإدارة"}${a.openedByName?"<div class=\"mut\">"+esc(a.openedByName)+(a.openedBySid?" — "+esc(a.openedBySid):"")+"</div>":""}</td><td>${num(a.hosts)}</td><td>${num(a.targetMonth)}</td><td>$${a.totalIn}</td><td>$${a.balance}</td><td style="max-width:220px">${a.terms?esc(a.terms.text||"—")+(a.terms.minTarget?"<div class=\"mut\">حد أدنى: "+num(a.terms.minTarget)+"</div>":""):"<span class=\"mut\">لا يوجد</span>"}</td><td>${a.active?"✅ مفعّلة":"🚫 ملغية"}</td><td><button class="btn sm" data-hd="${esc(a.uid)}" data-hn="${esc(a.agencyName||a.name||"")}">المضيفين</button></td></tr>`).join("")||`<tr><td colspan="11" class="mut">مفيش وكالات لسه</td></tr>`;
    $("ha-lv").innerHTML=(o.leaves||[]).map(l=>`<tr><td>${esc(l.name||"—")}</td><td>${esc(l.specialId||l.uid)}</td><td>${esc(l.agencyName||l.agency)}</td><td>${new Date(l.t).toLocaleString("ar-EG")}</td><td><button class="btn ok sm" data-lv="ok:${esc(l.uid)}">موافقة</button> <button class="btn bad sm" data-lv="no:${esc(l.uid)}">رفض</button></td></tr>`).join("")||`<tr><td colspan="5" class="mut">مفيش طلبات خروج</td></tr>`;
    if(haSel)haDetail(haSel,haSelName);
    const st={pending:"⏳ بانتظار",done:"✅ تم",rejected:"❌ مرفوض"};
    $("ha-wd").innerHTML=(d.withdrawals||[]).map(w=>`<tr><td>${esc(w.agency)}</td><td>$${w.amount}</td><td>${esc(w.method)}</td><td>${esc(w.account)}${w.holder?" — "+esc(w.holder):""}</td><td>${new Date(w.t).toLocaleString("ar-EG")}</td><td>${st[w.status]||esc(w.status)}</td><td>${w.status==="pending"?`<button class="btn ok sm" data-hw="done:${esc(w.id)}">تم التحويل</button> <button class="btn bad sm" data-hw="rejected:${esc(w.id)}">رفض</button>`:""}</td></tr>`).join("")||`<tr><td colspan="7" class="mut">مفيش طلبات</td></tr>`;
  }catch(e){toast(e.message||"تعذر تحميل الوكالات")}
  try{haFill((await db.ref("app_settings/hostAgency").once("value")).val())}catch(e){haFill(null)}
}
(function(){
  const act=async(path,body,msg)=>{try{const d=await callApi(path,body);toast(msg(d));haLoad()}catch(e){toast(e.message||"تعذر التنفيذ")}};
  const u=()=>$("ha-user").value.trim(),n=()=>Math.round(Number($("ha-amt").value)*100)/100||0;
  $("ha-on").onclick=()=>{if(!u())return toast("اكتب ID المستخدم");act("/admin/hostAgencySet",{user:u(),active:true,name:$("ha-name").value.trim()},d=>"تم تفعيل الوكالة ✅ — ID الوكالة: "+d.agencyId)};
  $("ha-off").onclick=()=>{if(!u())return toast("اكتب ID المستخدم");if(confirm("إلغاء وكالة المستخدم؟ رصيدها هيفضل محفوظ."))act("/admin/hostAgencySet",{user:u(),active:false},()=>"تم إلغاء الوكالة")};
  $("ha-fund").onclick=()=>{if(!u()||n()<=0)return toast("اكتب ID ومبلغ");if(confirm("إضافة $"+n()+" لرصيد الوكالة؟"))act("/admin/hostAgencyFund",{user:u(),amount:n()},d=>"تم ✅ الرصيد: $"+d.balance)};
  $("ha-take").onclick=()=>{if(!u()||n()<=0)return toast("اكتب ID ومبلغ");if(confirm("خصم $"+n()+" من رصيد الوكالة؟"))act("/admin/hostAgencyFund",{user:u(),amount:-n()},d=>"تم ✅ الرصيد: $"+d.balance)};
  $("ha-wd").onclick=e=>{const b=e.target.closest("[data-hw]");if(!b)return;const [s,id]=b.dataset.hw.split(":");if(confirm(s==="done"?"تأكيد إنك حوّلت المبلغ؟":"رفض الطلب ورجوع المبلغ للوكالة؟"))act("/admin/hostWithdrawSet",{id,status:s},()=>"تم ✅")};
  $("ha-body").onclick=e=>{const b=e.target.closest("[data-hd]");if(b)haDetail(b.dataset.hd,b.dataset.hn)};
  $("ha-det").onclick=e=>{const b=e.target.closest("[data-kick]");if(!b)return;if(confirm("إخراج المضيف ده من الوكالة؟"))act("/admin/hostKick",{host:b.dataset.kick},()=>"تم إخراج المضيف ✅")};
  $("ha-lv").onclick=e=>{const b=e.target.closest("[data-lv]");if(!b)return;const [s,id]=b.dataset.lv.split(":");if(confirm(s==="ok"?"الموافقة على خروج المضيف من الوكالة؟":"رفض طلب الخروج؟"))act("/admin/hostLeaveSet",{host:id,approve:s==="ok"},()=>s==="ok"?"تمت الموافقة ✅":"تم الرفض")};
  $("hc-def").onclick=()=>haFill(null);
  $("hc-save").onclick=()=>run(async()=>{
    const salary=$("hc-salary").value.split("\n").map(l=>l.split(",").map(x=>Number(x.trim()))).filter(a=>a[0]>0&&a[1]>=0).map((a,i)=>({level:i+1,target:a[0],usd:a[1]}));
    const exchange=$("hc-ex").value.split(",").map(x=>Number(x.trim())).filter(x=>x>0);
    const methods=$("hc-methods").value.split("\n").map(l=>l.split("|").map(x=>x.trim())).filter(a=>a[0]&&a[1]).map(a=>({id:a[0],name:a[1],fee:a[2]||""}));
    if(!salary.length||!exchange.length||!methods.length)return toast("الجداول مش مكتملة");
    await db.ref("app_settings/hostAgency").set({rate:Math.floor(Number($("hc-rate").value))||100000,giftPct:Math.max(0,Number($("hc-gp").value)),luckyPct:Math.max(0,Number($("hc-lp").value)),maxHosts:Math.floor(Number($("hc-max").value))||50,minWithdraw:Number($("hc-min").value)||1,salary,exchange,methods});
    toast("تم حفظ الإعدادات ✅");
  });
})();
/* ===== 🎁 منح إطار / دخولية بالـ ID ===== */
function grFill(){
  const t=$("gr-type").value,src=(t==="frame"?FR:entCat())||{};
  $("gr-item").innerHTML=Object.keys(src).filter(k=>src[k]&&src[k].imageUrl&&src[k].active!==false).map(k=>`<option value="${esc(k)}">${esc(src[k].name||k)}</option>`).join("")||`<option value="">— مفيش عناصر في المكتبة —</option>`;
}
$("gr-type").onchange=grFill;
$("gr-send").onclick=()=>run(async()=>{
  const typed=$("gr-user").value.trim(),type=$("gr-type").value,id=$("gr-item").value,st=$("gr-status");
  if(!typed)return toast("اكتب ID المستخدم");
  if(!id)return toast("اختار العنصر");
  const uid=Object.keys(P||{}).find(k=>String((P[k]||{}).specialId||"").trim()===typed||k===typed);
  if(!uid)return toast("لم يتم العثور على مستخدم بهذا ID");
  const days=Math.max(0,Number($("gr-days").value)||0),expiresAt=days?Date.now()+Math.round(days*86400000):0,now=Date.now();
  let name;
  if(type==="frame"){
    const f=FR[id];if(!f||!f.imageUrl)return toast("الإطار غير موجود في المكتبة");
    name=f.name||"إطار";
    await db.ref("users/"+uid+"/profileFrames/"+id).set({id,name,imageUrl:f.imageUrl,grantedAt:now,expiresAt,source:"admin"});
    const act={id,name,imageUrl:f.imageUrl,expiresAt};
    await db.ref("publicProfiles/"+uid+"/activeProfileFrame").set(act);
    await db.ref("users/"+uid+"/activeProfileFrame").set(act);
    await audit({action:"grantProfileFrame",targetUid:uid,note:name+" — "+(expiresAt?new Date(expiresAt).toLocaleString("ar-EG"):"بدون انتهاء")});
  }else{
    const e=entCat()[id];if(!e||!e.imageUrl)return toast("الدخولية غير موجودة في المكتبة");
    name=e.name||"دخولية";
    const item={id,name,imageUrl:e.imageUrl,soundUrl:e.soundUrl||"",durationSec:e.durationSec||5};
    await db.ref("users/"+uid+"/entrances/"+id).set(Object.assign({grantedAt:now,expiresAt,source:"admin"},item));
    const act=Object.assign({expiresAt},item);
    await db.ref("publicProfiles/"+uid+"/activeEntrance").set(act);
    await db.ref("users/"+uid+"/activeEntrance").set(act);
    await audit({action:"grantEntrance",targetUid:uid,note:name});
  }
  const who=(P[uid]||{}).name||uid;
  st.textContent="✅ تم منح «"+name+"» إلى "+who+" — "+(expiresAt?new Date(expiresAt).toLocaleString("ar-EG"):"بدون انتهاء");
  $("gr-user").value="";toast("تم المنح 🎁");
});

/* ===== 🛡️ السوبر أدمن + 👥 فريق BD ===== */
const GM_K={agent:"💳 وكالة شحن",hostAgency:"🏢 وكالة مضيفين"};
const GM_ST={approved:"✅ اتوافق",rejected:"❌ اترفض",cancelled:"↩️ اتلغى"};
const gmWho=b=>b?`${esc(b.name||"—")} <span class="mut">${esc(b.specialId||b.uid||"")}</span>`:"—";
async function mgLoad(){
  try{sgLoad("gm");
    const [l,r,t]=await Promise.all([callApi("/admin/gmList"),callApi("/admin/gmRequests"),callApi("/admin/staffTree")]);
    const pend=r.pending||[];
    $("gm-pcount").textContent=pend.length?"("+pend.length+")":"";
    $("gm-pending").innerHTML=pend.map(x=>`<tr><td>${GM_K[x.kind]||esc(x.kind)}</td><td>${gmWho(x.target)}</td><td>${gmWho(x.gm)}</td><td class="mut">${x.kind==="agent"?"شارة: "+esc(x.badge||"seller"):esc(x.name||"—")}</td><td>${x.kind==="agent"?`<input type="number" min="0" step="1" placeholder="0" data-gm-coins="${esc(x.id)}" style="width:110px" />`:"—"}</td><td><button class="btn ok sm" data-gm-ok="${esc(x.id)}">✅ موافقة</button> <button class="btn bad sm" data-gm-no="${esc(x.id)}">❌ رفض</button></td></tr>`).join("")||`<tr><td colspan="6" class="mut">مفيش طلبات معلّقة</td></tr>`;
    $("gm-done").innerHTML=(r.done||[]).map(x=>`<tr><td>${GM_K[x.kind]||esc(x.kind)}</td><td>${gmWho(x.target)}</td><td>${gmWho(x.gm)}</td><td>${GM_ST[x.status]||esc(x.status)}${x.reason?` <span class="mut">${esc(x.reason)}</span>`:""}</td><td>${x.coins?num(x.coins):"—"}</td><td class="mut">${esc(x.decidedAt?new Date(Number(x.decidedAt)).toLocaleString("ar-EG"):"—")}</td></tr>`).join("")||`<tr><td colspan="6" class="mut">لسه مفيش قرارات</td></tr>`;
    $("mg-body").innerHTML=(l.gms||[]).map(g=>`<tr><td>${esc(g.name||"—")}</td><td>${esc(g.specialId||g.uid)}</td><td>${num(g.pending)}</td><td>${num(g.approved)}</td><td>${num(g.rejected)}</td><td><button class="btn bad sm" data-gm-rm="${esc(g.specialId||g.uid)}">إلغاء</button></td></tr>`).join("")||`<tr><td colspan="6" class="mut">مفيش مدير عام لسه</td></tr>`;
    const line=(ico,b,extra)=>`<div>${ico} ${gmWho(b)} <span class="mut">${extra||""}</span></div>`;
    let h=`<div>👑 <b>المالك (إنت)</b></div><div style="margin-inline-start:18px">`;
    h+=(t.gms||[]).map(g=>line("🏛️ مدير عام",g,"— فتح "+num(g.agencies)+" وكالة")).join("")||`<div class="mut">🏛️ مفيش مدير عام</div>`;
    h+=`</div><div style="margin-inline-start:18px">`;
    h+=(t.sas||[]).map(sa=>`<div>🛡️ سوبر أدمن ${gmWho(sa)} <span class="mut">— فتح ${num(sa.agencies)} وكالة • فريق BD ${num(sa.teamAgencies)} • الإجمالي <b>${num(sa.totalAgencies)}</b></span></div><div style="margin-inline-start:22px">`+((sa.bds||[]).map(b=>line("👤 BD",b,"— "+num(b.agencies)+" وكالة")).join("")||`<div class="mut">مفيش BD</div>`)+`</div>`).join("")||`<div class="mut">🛡️ مفيش سوبر أدمن</div>`;
    h+=`</div>`;
    if((t.orphanBds||[]).length)h+=`<div style="margin-inline-start:18px"><div class="mut">BD من غير سوبر أدمن:</div>`+t.orphanBds.map(b=>line("👤 BD",b,"")).join("")+`</div>`;
    $("gm-tree").innerHTML=h;
    orgLoad();
  }catch(e){toast(e.message||"تعذر التحميل")}
}
(function(){
  const act=async(path,body,msg)=>{try{await callApi(path,body);toast(msg);mgLoad()}catch(e){toast(e.message||"تعذر التنفيذ")}};
  const v=id=>$(id).value.trim();
  $("gm-on").onclick=()=>{if(!v("gm-user"))return toast("اكتب ID المستخدم");act("/admin/gmSet",{user:v("gm-user"),active:true},"تم تعيينه مدير عام ✅")};
  $("gm-off").onclick=()=>{if(!v("gm-user"))return toast("اكتب ID المستخدم");if(confirm("إلغاء المدير العام لهذا المستخدم؟"))act("/admin/gmSet",{user:v("gm-user"),active:false},"تم إلغاء المدير العام")};
  $("mg-body").onclick=e=>{const b=e.target.closest("[data-gm-rm]");if(!b)return;if(confirm("إلغاء المدير العام؟"))act("/admin/gmSet",{user:b.dataset.gmRm,active:false},"تم إلغاء المدير العام")};
  $("gm-pending").onclick=e=>{
    const ok=e.target.closest("[data-gm-ok]"),no=e.target.closest("[data-gm-no]");
    if(ok){const id=ok.dataset.gmOk,inp=document.querySelector('[data-gm-coins="'+id+'"]'),coins=inp?Math.max(0,Math.floor(Number(inp.value)||0)):0;
      if(confirm(coins?"موافقة وتنزيل "+coins.toLocaleString("en")+" عملة للوكيل؟":"موافقة على الطلب؟"))act("/admin/gmDecide",{id,approve:true,coins},"تمت الموافقة ✅");}
    if(no){const reason=prompt("سبب الرفض (اختياري)");if(reason===null)return;act("/admin/gmDecide",{id:no.dataset.gmNo,approve:false,reason:reason.trim()},"تم رفض الطلب");}
  };
  $("org-refresh").onclick=orgLoad;
  const rb=async on=>{const user=$("rb-user").value.trim();if(!user)return toast("اكتب ID المستخدم");
    if(!on&&!confirm("سحب الشارة من المستخدم؟"))return;
    try{await callApi("/admin/roleBadgeSet",{user,key:$("rb-key").value,active:on});toast(on?"تم إرسال الشارة ✅":"تم سحب الشارة")}catch(e){toast(e.message||"تعذر التنفيذ")}};
  $("sid-go").onclick=async()=>{const user=$("sid-user").value.trim(),newId=$("sid-new").value.trim();
    if(!user||!newId)return toast("اكتب ID المستخدم والـ ID الجديد");
    if(!confirm("تغيير الـ ID إلى "+newId+"؟"))return;
    try{const d=await callApi("/admin/specialIdSet",{user,newId});toast("تم ✅ "+(d.old||"—")+" ← "+d.id);$("sid-user").value=d.id;$("sid-new").value=""}catch(e){toast(e.message||"تعذر التنفيذ")}};
  $("rb-on").onclick=()=>rb(true);$("rb-off").onclick=()=>rb(false);
  $("org-sync").onclick=async()=>{try{const d=await callApi("/admin/syncRoleBadges");toast("تمت مزامنة الشارات ✅ ("+d.count+")")}catch(e){toast(e.message||"تعذر التنفيذ")}};
  $("gmbd-on").onclick=()=>{if(!v("gmbd-user")||!v("gmbd-sa"))return toast("اكتب ID الـ BD وID السوبر أدمن");act("/admin/bdSet",{user:v("gmbd-user"),sa:v("gmbd-sa"),active:true},"تم تعيين الـ BD ✅")};
  $("gmbd-off").onclick=()=>{if(!v("gmbd-user"))return toast("اكتب ID الـ BD");if(confirm("إزالة شارة BD؟"))act("/admin/bdSet",{user:v("gmbd-user"),active:false},"تم إزالة الـ BD")};
})();

/* ===== 🎁 إطارات/دخوليات اتبعتت من لوحة المدير العام / السوبر أدمن / BD — الأدمن يسحبها من المستخدم ===== */
const SG_BOX={gm:"sg-gm",sa:"sg-sa",bd:"sg-bd"};
async function sgLoad(role){
  const box=$(SG_BOX[role]);if(!box)return;
  try{
    const d=await callApi("/admin/staffGrants",{role});
    const who=b=>b?`${esc(b.name||"—")} <span class="mut">${esc(b.specialId||b.uid||"")}</span>`:"—";
    box.innerHTML=(d.grants||[]).map(g=>`<tr><td>${role==="bd"?"👥 BD":who(g.byUser)}</td><td>${who(g.toUser)}</td><td>${g.type==="frame"?"🖼️":"🚗"} ${esc(g.name||"")}</td><td>${esc(saWhen(g.expiresAt))}</td><td class="mut">${esc(g.t?new Date(Number(g.t)).toLocaleString("ar-EG"):"—")}</td><td>${g.revoked?'<span class="mut">اتسحب</span>':`<button class="btn bad sm" data-sg-rev="${esc(g.id)}" data-sg-role="${role}">سحب من المستخدم</button>`}</td></tr>`).join("")||`<tr><td colspan="6" class="mut">لسه مفيش حاجة اتبعتت</td></tr>`;
  }catch(e){toast(e.message||"تعذر تحميل السجل")}
}
(function(){
  Object.keys(SG_BOX).forEach(role=>{
    const box=$(SG_BOX[role]);if(!box)return;
    box.onclick=async e=>{
      const b=e.target.closest("[data-sg-rev]");if(!b)return;
      if(!confirm("سحب العنصر ده من حساب المستخدم؟"))return;
      b.disabled=true;
      try{await callApi("/admin/superAdminRevoke",{grantId:b.dataset.sgRev});toast("تم السحب من المستخدم ✅");sgLoad(b.dataset.sgRole)}
      catch(err){b.disabled=false;toast(err.message||"تعذر السحب")}
    };
  });
  document.querySelectorAll("[data-sg-refresh]").forEach(b=>b.onclick=()=>sgLoad(b.dataset.sgRefresh));
})();
let SA_SEL="";
const saWhen=t=>t?new Date(Number(t)).toLocaleString("ar-EG"):"دائم";
const saDur=d=>Number(d)>0?(Number(d)+" يوم"):"دائم";
async function saLoad(){
  try{sgLoad("sa");
    const d=await callApi("/admin/superAdminList");
    $("sa-body").innerHTML=(d.superAdmins||[]).map(a=>`<tr><td>${esc(a.name||"—")}</td><td>${esc(a.specialId||a.uid)}</td><td>${num(a.frames)}</td><td>${num(a.entrances)}</td><td>${num(a.bd)}</td><td>${num(a.agencies)}</td><td>${num(a.teamAgencies)}</td><td><b>${num(a.agenciesTotal)}</b></td><td><button class="btn sm" data-sa-open="${esc(a.specialId||a.uid)}">🏪 متجره</button></td></tr>`).join("")||`<tr><td colspan="9" class="mut">مفيش سوبر أدمن لسه</td></tr>`;
    if(!SA_SEL&&(d.superAdmins||[]).length===1)SA_SEL=d.superAdmins[0].specialId||d.superAdmins[0].uid;
    if(SA_SEL)saDetail();
  }catch(e){toast(e.message||"تعذر تحميل القائمة")}
}
function saFillItems(){
  const t=$("sa-type").value;let src=t==="frame"?(typeof FR!=="undefined"?FR:{}):entCat();src=src||{};
  $("sa-item").innerHTML=Object.keys(src).filter(k=>src[k]&&src[k].imageUrl&&src[k].active!==false).map(k=>`<option value="${esc(k)}">${esc(src[k].name||k)}</option>`).join("")||`<option value="">— مفيش عناصر في المكتبة —</option>`;
}
async function saDetail(){
  if(!SA_SEL)return;
  try{
    const d=await callApi("/admin/superAdminDetail",{user:SA_SEL});
    $("sa-detail").classList.remove("hidden");
    $("sa-dt").textContent="🛡️ "+(d.sa.name||"—")+" — "+(d.sa.specialId||d.sa.uid)+(d.agStats?" • 🏢 فتح "+d.agStats.own+" وكالة + فريقه "+d.agStats.team+" = "+d.agStats.total:"");
    saFillItems();
    const row=(k,x)=>`<tr><td>${k==="frame"?"🖼️ إطار":"🚗 دخولية"}</td><td>${esc(x.name)}</td><td>${saDur(x.days)}</td><td><button class="btn bad sm" data-sa-rm="${esc(x.id)}" data-sa-k="${k}">سحب من الرصيد</button></td></tr>`;
    $("sa-stock").innerHTML=(d.frames||[]).map(x=>row("frame",x)).join("")+(d.entrances||[]).map(x=>row("entrance",x)).join("")||`<tr><td colspan="4" class="mut">الرصيد فاضي</td></tr>`;
    $("sa-grants").innerHTML=(d.grants||[]).map(g=>`<tr><td class="mut">${esc(g.to)}</td><td>${g.type==="frame"?"🖼️":"🚗"} ${esc(g.name)}</td><td>${esc(saWhen(g.expiresAt))}</td><td>${esc(new Date(Number(g.t)).toLocaleString("ar-EG"))}</td><td>${g.revoked?'<span class="mut">اتسحب</span>':`<button class="btn bad sm" data-sa-rev="${esc(g.id)}">سحب من المستخدم</button>`}</td></tr>`).join("")||`<tr><td colspan="5" class="mut">لسه ما أرسلش حاجة</td></tr>`;
    $("sa-team").innerHTML=(d.team||[]).map(b=>`<tr><td>${esc(b.name||"—")}</td><td>${esc(b.specialId||b.uid)}</td><td>${num(b.agencies)}</td><td><button class="btn bad sm" data-bd-rm="${esc(b.specialId||b.uid)}">إزالة BD</button></td></tr>`).join("")||`<tr><td colspan="4" class="mut">مفيش BD في فريقه</td></tr>`;
  }catch(e){toast(e.message||"تعذر تحميل التفاصيل")}
}
async function btLoad(){
  try{sgLoad("bd");
    const d=await callApi("/admin/bdList");
    $("bd-body").innerHTML=(d.bds||[]).map(b=>`<tr><td>${esc(b.name||"—")}</td><td>${esc(b.specialId||b.uid)}</td><td>${esc((b.sa&&b.sa.name)||"—")} <span class="mut">${esc((b.sa&&b.sa.specialId)||"")}</span></td><td><b>${num(b.agencies)}</b>${b.agenciesAll>b.agencies?` <span class="mut">(+${num(b.agenciesAll-b.agencies)} موقوفة)</span>`:""}</td><td>${esc(b.t?new Date(Number(b.t)).toLocaleString("ar-EG"):"—")}</td><td><button class="btn bad sm" data-bd-rm="${esc(b.specialId||b.uid)}">إزالة BD</button></td></tr>`).join("")||`<tr><td colspan="5" class="mut">مفيش BD لسه</td></tr>`;
  }catch(e){toast(e.message||"تعذر تحميل الفريق")}
}
(function(){
  const act=async(path,body,msg,after)=>{try{await callApi(path,body);toast(msg);(after||saLoad)()}catch(e){toast(e.message||"تعذر التنفيذ")}};
  const u=()=>$("sa-user").value.trim();
  $("sa-on").onclick=()=>{if(!u())return toast("اكتب ID المستخدم");act("/admin/superAdminSet",{user:u(),active:true},"تم تعيينه سوبر أدمن ✅")};
  $("sa-off").onclick=()=>{if(!u())return toast("اكتب ID المستخدم");if(confirm("إلغاء السوبر أدمن لهذا المستخدم؟ رصيده وفريقه هيفضلوا محفوظين."))act("/admin/superAdminSet",{user:u(),active:false},"تم إلغاء السوبر أدمن")};
  $("sa-type").onchange=saFillItems;
  $("sa-body").onclick=e=>{const b=e.target.closest("[data-sa-open]");if(!b)return;SA_SEL=b.dataset.saOpen;saDetail();$("sa-detail").scrollIntoView({behavior:"smooth"})};
  $("sa-merge").onclick=()=>{if(confirm("ضم كل العناصر اللي في متاجر السوبر أدمن للمتجر الموحد؟"))act("/admin/superAdminStockMerge",{},"تم الضم للمتجر الموحد ✅")};
  $("sal-send").onclick=()=>{const v=id=>$(id).value.trim(),user=v("sal-user"),imageUrl=v("sal-img"),type=v("sal-type");const all=$("sal-all").checked;if((!all&&!user)||!imageUrl)return toast("اكتب الـ ID والرابط");act("/admin/superAdminStockSet",{user,all,type,imageUrl,name:v("sal-name"),soundUrl:type==="entrance"?v("sal-snd"):"",days:Number(v("sal-days"))||0},"تم الإرسال للمتجر ✅",()=>{if(!all)SA_SEL=user;saLoad()})};
  $("sa-stock-add").onclick=()=>{const itemId=$("sa-item").value;if(!SA_SEL||!itemId)return toast("اختار عنصر");const days=Number($("sa-days").value)||0;act("/admin/superAdminStockSet",{user:SA_SEL,type:$("sa-type").value,itemId,days},"تم الإرسال للمتجر ✅")};
  $("sa-stock").onclick=e=>{const b=e.target.closest("[data-sa-rm]");if(!b)return;if(confirm("سحب العنصر؟ لو عليه 🌐 هيتسحب من كل السوبر أدمن. (اللي اتبعت قبل كده يفضل مع المستخدمين لحد ما تسحبه)"))act("/admin/superAdminStockRemove",{user:SA_SEL,type:b.dataset.saK,itemId:b.dataset.saRm},"تم السحب من الرصيد")};
  $("sa-grants").onclick=e=>{const b=e.target.closest("[data-sa-rev]");if(!b)return;if(confirm("سحب العنصر ده من حساب المستخدم؟"))act("/admin/superAdminRevoke",{grantId:b.dataset.saRev},"تم السحب من المستخدم ✅")};
  $("sa-team").onclick=e=>{const b=e.target.closest("[data-bd-rm]");if(!b)return;if(confirm("إزالة شارة BD من المستخدم؟"))act("/admin/bdRemove",{user:b.dataset.bdRm},"تم إزالة BD")};
  $("bd-body").onclick=e=>{const b=e.target.closest("[data-bd-rm]");if(!b)return;if(confirm("إزالة شارة BD من المستخدم؟"))act("/admin/bdRemove",{user:b.dataset.bdRm},"تم إزالة BD",btLoad)};
})();

/* ===== 🌄 خلفيات الغرف: مراجعة + تغيير بالـ ID + معرض (مباشرة على Firebase) ===== */


function rbFileToDataUrl(file,max,q){return new Promise((ok,no)=>{
  if(!file||file.type.indexOf("image/")!==0)return no(new Error("اختار صورة صحيحة"));
  const fr=new FileReader();fr.onerror=()=>no(new Error("تعذر قراءة الصورة"));
  fr.onload=()=>{const im=new Image();im.onerror=()=>no(new Error("صورة غير صالحة"));im.onload=()=>{
    let w=im.width,h=im.height;if(w>h){if(w>max){h=Math.round(h*max/w);w=max}}else if(h>max){w=Math.round(w*max/h);h=max}
    const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);ok(c.toDataURL("image/jpeg",q))};im.src=fr.result};
  fr.readAsDataURL(file)})}
async function rbPickImage(urlId,fileId){
  const f=$(fileId).files[0],u=$(urlId).value.trim();
  if(f){let d=await rbFileToDataUrl(f,1080,.8);if(d.length>800000)d=await rbFileToDataUrl(f,900,.65);return d}
  if(/^https:\/\//.test(u))return u;
  throw new Error("حط رابط https أو اختار صورة");
}
async function rbLoad(){
  try{
    const d=await callApi("/admin/roomBgList");
    RBG_ADM.requests=d.requests||[];RBG_ADM.catalog=d.catalog||[];
  }catch(e){toast("تعذر تحميل خلفيات الغرف: "+(e.message||e.code||e));return}
  try{rbRender()}catch(e){console.error(e);toast("خطأ في عرض الخلفيات: "+(e.message||e))}
}
function rbRender(){
  $("rb-body").innerHTML=(RBG_ADM.requests||[]).map(t=>'<tr><td>'+esc(t.name||"مستخدم")+' <span class="mut">#'+esc(t.specialId||"")+'</span><div class="mut">'+esc(t.roomName||t.roomId)+'</div></td><td>🪙 '+num(t.price)+'<div class="mut">'+esc(t.days)+' يوم</div></td><td>'+new Date(t.createdAt||0).toLocaleString("ar-EG")+'</td><td>'+(RB_LABEL[t.status]||esc(t.status))+(t.reason?'<div class="mut">'+esc(t.reason)+'</div>':'')+'</td><td>'+
    (t.status==="pending"?'<button class="btn ghost sm" data-rb-view="'+esc(t.id)+'">معاينة</button> <button class="btn ok sm" data-rb-ok="'+esc(t.id)+'">موافق</button> <button class="btn bad sm" data-rb-no="'+esc(t.id)+'">رفض</button>':'')+'</td></tr>').join("")||'<tr><td colspan="5" class="mut">لا توجد طلبات</td></tr>';
  $("rbc-body").innerHTML=(RBG_ADM.catalog||[]).map(c=>'<tr><td><img src="'+esc(c.image)+'" style="width:48px;height:76px;object-fit:cover;border-radius:8px" loading="lazy"></td><td>'+esc(c.name)+(c.active===false?' <span class="mut">(موقوفة)</span>':'')+'</td><td>🪙 '+num(c.price)+'</td><td>'+esc(c.days)+' يوم</td><td><button class="btn ghost sm" data-rbc-tg="'+esc(c.id)+'">'+(c.active===false?'تفعيل':'إيقاف')+'</button> <button class="btn bad sm" data-rbc-del="'+esc(c.id)+'">حذف</button></td></tr>').join("")||'<tr><td colspan="5" class="mut">المعرض فاضي</td></tr>';
}
function rbShow(img){const o=document.createElement("div");o.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px";
  const im=document.createElement("img");im.src=img;im.style.cssText="max-width:100%;max-height:100%;border-radius:10px";o.appendChild(im);o.onclick=()=>o.remove();document.body.appendChild(o)}
const rbLive=(roomId,image,days,extra)=>{const now=Date.now();return db.ref("roomBackgrounds/"+roomId).set(Object.assign({image,by:auth.currentUser.uid,boughtAt:now,expiresAt:now+days*86400000},extra||{}))};
/* يلاقي الغرفة من ID الغرفة أو من ID مالكها (اللي ظاهر في الغرفة) */
async function rbFindRoom(input){
  input=String(input||"").trim();if(!input)return null;
  const k=input.replace(/[.#$\[\]\/]/g,"");
  if(k){const d=(await db.ref("rooms/"+k).once("value")).val();if(d)return{id:k,name:d.name||""}}
  for(const v of [input,Number(input)]){
    if(typeof v==="number"&&!isFinite(v))continue;
    const us=(await db.ref("users").orderByChild("specialId").equalTo(v).limitToFirst(1).once("value")).val();
    const uid=us&&Object.keys(us)[0];
    if(uid){const rs=(await db.ref("rooms").orderByChild("owner").equalTo(uid).limitToFirst(1).once("value")).val();const rid=rs&&Object.keys(rs)[0];if(rid)return{id:rid,name:rs[rid].name||""}}
  }
  return null;
}
/* نافذة تأكيد داخل الصفحة (confirm/prompt الأصلية ممكن المتصفح يقفلها فيبان إن الزرار مش شغال) */
function rbAsk(msg,withInput){return new Promise(res=>{
  const o=document.createElement("div");o.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:10000;display:flex;align-items:center;justify-content:center;padding:18px";
  o.innerHTML='<div style="background:#1b1a33;border:1px solid #3d3b6b;border-radius:16px;padding:18px;max-width:380px;width:100%;color:#fff;direction:rtl"><div data-m style="font-weight:800;margin-bottom:12px;line-height:1.7"></div>'+(withInput?'<input id="rb-ask-in" type="text" placeholder="اكتب هنا (اختياري)" style="width:100%;margin-bottom:12px">':'')+'<div style="display:flex;gap:8px"><button class="btn ok" style="flex:1" data-y>تأكيد</button><button class="btn ghost" style="flex:1" data-n>إلغاء</button></div></div>';
  o.querySelector("[data-m]").textContent=msg;document.body.appendChild(o);
  const done=v=>{o.remove();res(v)};
  o.querySelector("[data-y]").onclick=()=>done(withInput?(o.querySelector("#rb-ask-in").value||""):true);
  o.querySelector("[data-n]").onclick=()=>done(null);
})}
async function rbDecide(id,approve,reason){
  const snap=(await db.ref("roomBgRequests/"+id).once("value")).val();
  if(!snap||snap.status!=="pending")throw new Error("الطلب اتحسم قبل كده");
  let rq=null;
  const tx=await db.ref("roomBgRequests/"+id).transaction(cur=>{
    if(cur===null)return null;/* أول استدعاء من الكاش — Firebase يعيد بالقيمة الحقيقية */if(cur.status!=="pending"){rq=null;return;}rq=cur;
    return Object.assign({},cur,{status:approve?"approved":"rejected",decidedBy:auth.currentUser.uid,decidedAt:Date.now(),reason:approve?"":(reason||"")});
  });
  if(!tx.committed||!rq)throw new Error("الطلب اتحسم قبل كده");
  try{
    if(approve){
      const image=(await db.ref("roomBgShots/"+id).once("value")).val();
      if(!image)throw new Error("صورة الطلب مفقودة");
      await rbLive(rq.roomId,image,rq.days||15,{price:rq.price||0,source:"upload",approvedBy:auth.currentUser.uid});
    }else{
      const cap=Math.max(0,Number(rq.price)||0);let main=Math.min(Math.max(0,Number(rq.heldMain)||0),cap);const bonus=Math.min(Math.max(0,Number(rq.heldBonus)||0),cap-main);
      if(main+bonus>0)await db.ref("economy/wallets/"+rq.uid).transaction(w=>{
        const o=(w&&typeof w==="object")?w:{balance:Number(w||0)};
        const n=Object.assign({},o,{balance:Math.max(0,Number(o.balance!=null?o.balance:(o.coins||0))||0)+main,senderBonusBalance:Math.max(0,Number(o.senderBonusBalance||0)||0)+bonus});delete n.coins;return n});
      db.ref("roomBgShots/"+id).remove().catch(()=>{});
    }
    audit({action:approve?"approveRoomBg":"rejectRoomBg",targetUid:rq.uid,note:rq.roomId}).catch(()=>{});
  }catch(e){
    await db.ref("roomBgRequests/"+id).update({status:"pending",decidedBy:null,decidedAt:null,reason:null}).catch(()=>{});
    throw e;
  }
}
$("rb-body").onclick=async e=>{
  const v=e.target.closest("[data-rb-view]"),ok=e.target.closest("[data-rb-ok]"),no=e.target.closest("[data-rb-no]");
  try{
    if(v){const d=await callApi("/admin/roomBgShot",{id:v.dataset.rbView});if(!d.image)return toast("مفيش صورة");return rbShow(d.image)}
    if(ok){
      if(!await rbAsk("الموافقة على الصورة؟ هتظهر فوراً لكل اللي في الغرفة."))return;
      ok.disabled=true;toast("جاري التنفيذ...");
      await callApi("/admin/roomBgApprove",{id:ok.dataset.rbOk});
      toast("✅ تمت الموافقة والخلفية اتفعّلت في الغرفة");rbLoad();
    }
    if(no){
      const r=await rbAsk("رفض الصورة؟ العملات هترجع للمستخدم.",true);if(r===null)return;
      no.disabled=true;toast("جاري التنفيذ...");await callApi("/admin/roomBgReject",{id:no.dataset.rbNo,reason:r});toast("تم الرفض ورجوع العملات");rbLoad();
    }
  }catch(err){toast("❌ تعذر التنفيذ: "+(err.message||err.code));rbLoad()}
};
$("rb-set").onclick=async()=>{const btn=$("rb-set");btn.disabled=true;try{
  const room=$("rb-room").value.trim();if(!room)return toast("اكتب ID الغرفة");
  const image=await rbPickImage("rb-url","rb-file");
  toast("جاري التطبيق...");
  const d=await callApi("/admin/roomBgSet",{room,image,days:Number($("rb-days").value)||15});
  toast("تم تغيير خلفية «"+(d.roomName||d.roomId)+"» ✅");$("rb-file").value="";
}catch(e){toast("تعذر التنفيذ: "+(e.message||e.code))}finally{btn.disabled=false}};
$("rb-clear").onclick=async()=>{try{
  const room=$("rb-room").value.trim();if(!room)return toast("اكتب ID الغرفة");if(!await rbAsk("مسح خلفية الغرفة؟"))return;
  const d=await callApi("/admin/roomBgClear",{room});toast("تم مسح الخلفية من «"+(d.roomName||"الغرفة")+"»");
}catch(e){toast("تعذر التنفيذ: "+(e.message||e.code))}};
$("rbc-add").onclick=async()=>{const btn=$("rbc-add");btn.disabled=true;try{
  const image=await rbPickImage("rbc-url","rbc-file");
  toast("جاري الإضافة...");
  await callApi("/admin/roomBgCatalogAdd",{name:$("rbc-name").value.trim()||"خلفية جديدة",price:Math.max(0,Math.floor(Number($("rbc-price").value)||0)),days:Math.max(1,Math.floor(Number($("rbc-days").value)||15)),image});
  toast("تمت الإضافة للمعرض ✅");$("rbc-file").value="";$("rbc-url").value="";$("rbc-name").value="";rbLoad();
}catch(e){toast("تعذر التنفيذ: "+(e.message||e.code))}finally{btn.disabled=false}};
$("rbc-body").onclick=async e=>{
  const tg=e.target.closest("[data-rbc-tg]"),del=e.target.closest("[data-rbc-del]");
  try{
    if(tg){const c=(RBG_ADM.catalog||[]).find(x=>x.id===tg.dataset.rbcTg);await callApi("/admin/roomBgCatalogUpdate",{id:tg.dataset.rbcTg,active:!!(c&&c.active===false)});rbLoad()}
    if(del){if(!await rbAsk("حذف الخلفية من المعرض؟"))return;await callApi("/admin/roomBgCatalogDelete",{id:del.dataset.rbcDel});rbLoad()}
  }catch(err){toast("تعذر التنفيذ: "+(err.message||err.code))}
};

/* ===== 🔔 إشعارات النظام ===== */
const NF_TPL={
  welcome:{type:"welcome",title:"أهلاً بيك في REAL VOICE 👋",body:"نورتنا! استمتع بالغرف الصوتية وتعرّف على أصدقاء جدد. لو احتجت أي مساعدة تواصل مع الإدارة."},
  topup:{type:"topup",title:"تم شحن رصيدك 💰",body:"تم إضافة رصيد إلى حسابك بنجاح. استمتع بالهدايا والمتجر!"},
  alert:{type:"alert",title:"تنبيه من الإدارة ⚠️",body:"يرجى الالتزام بقوانين التطبيق وعدم نشر محتوى مخالف."}
};
function nfResolve(v){v=String(v||"").trim();if(!v)return null;if(P[v])return v;return Object.keys(P).find(u=>String((P[u]||{}).specialId)===v)||null}
document.querySelector('[data-sec="notif"]').addEventListener("click",e=>{
  const t=e.target.closest("[data-nf-tpl]");if(!t)return;
  const tp=NF_TPL[t.dataset.nfTpl],pre=t.dataset.nfPre;if(!tp)return;
  $(pre+"-t").value=tp.title;$(pre+"-b").value=tp.body;if($(pre==="nf"?"nf-ty":"bc-ty"))$(pre==="nf"?"nf-ty":"bc-ty").value=tp.type;
});
$("nf-send").onclick=async()=>{try{
  const uid=nfResolve($("nf-u").value);if(!uid)return toast("مفيش مستخدم بالـ ID ده");
  const title=$("nf-t").value.trim(),body=$("nf-b").value.trim();if(!title&&!body)return toast("اكتب عنوان أو نص الرسالة");
  await db.ref("systemMessages/"+uid).push({type:$("nf-ty").value,title:title.slice(0,80),body:body.slice(0,500),createdAt:Date.now(),by:auth.currentUser.uid});
  audit({action:"sendSystemMessage",targetUid:uid,note:title}).catch(()=>{});
  let pm="";try{const pr=await callApi("/admin/pushSend",{uid:uid,title:title,body:body});pm=pr.sent>0?" + إشعار جوال 📲":" (من غير إشعار جوال: الجهاز مش مسجّل)"}catch(e){pm=" (تعذر إشعار الجوال)"}
  toast("✅ اتبعتت لـ "+((P[uid]||{}).name||uid)+pm);$("nf-t").value="";$("nf-b").value="";
}catch(e){toast("❌ تعذر الإرسال: "+(e.message||e.code))}};
$("bc-send").onclick=async()=>{try{
  const title=$("bc-t").value.trim(),body=$("bc-b").value.trim();if(!title&&!body)return toast("اكتب عنوان أو نص الرسالة");
  if(!await rbAsk("إرسال الرسالة لكل المستخدمين؟"))return;
  await db.ref("systemBroadcast").push({type:$("bc-ty").value,title:title.slice(0,80),body:body.slice(0,500),createdAt:Date.now(),by:auth.currentUser.uid});
  audit({action:"sendBroadcast",note:title}).catch(()=>{});
  let pm2="";try{await callApi("/admin/pushSend",{all:true,title:title,body:body});pm2=" + إشعار جوال 📲"}catch(e){pm2=" (تعذر إشعار الجوال)"}
  toast("✅ اتبعتت للجميع"+pm2);$("bc-t").value="";$("bc-b").value="";nfLoad();
}catch(e){toast("❌ تعذر الإرسال: "+(e.message||e.code))}};
$("wl-save").onclick=async()=>{try{
  await db.ref("app_settings/welcomeMessage").set({enabled:$("wl-on").checked,title:$("wl-t").value.trim().slice(0,80),body:$("wl-b").value.trim().slice(0,500)});
  toast("✅ تم حفظ رسالة الترحيب");
}catch(e){toast("❌ تعذر الحفظ: "+(e.message||e.code))}};
$("bc-body").onclick=async e=>{const d=e.target.closest("[data-bc-del]");if(!d)return;
  try{if(!await rbAsk("حذف الرسالة الجماعية؟"))return;await db.ref("systemBroadcast/"+d.dataset.bcDel).remove();nfLoad()}catch(err){toast("❌ "+(err.message||err.code))}};
async function nfLoad(){
  try{
    const [b,w]=await Promise.all([db.ref("systemBroadcast").orderByChild("createdAt").limitToLast(20).once("value"),db.ref("app_settings/welcomeMessage").once("value")]);
    const bv=b.val()||{};
    $("bc-body").innerHTML=Object.keys(bv).map(id=>Object.assign({id},bv[id])).sort((x,y)=>(y.createdAt||0)-(x.createdAt||0)).map(m=>'<tr><td><b>'+esc(m.title||"")+'</b><div class="mut">'+esc(m.body||"")+'</div><div class="mut">'+new Date(m.createdAt||0).toLocaleString("ar-EG")+'</div></td><td><button class="btn bad sm" data-bc-del="'+esc(m.id)+'">حذف</button></td></tr>').join("")||'<tr><td colspan="2" class="mut">لا توجد رسائل جماعية</td></tr>';
    const wv=w.val()||{};$("wl-on").checked=!!wv.enabled;$("wl-t").value=wv.title||"";$("wl-b").value=wv.body||"";
  }catch(e){toast("تعذر تحميل الإشعارات — راجع قواعد Firebase")}
}
const TP_LABEL={pending:"⏳ قيد المراجعة",approved:"✅ تم الشحن",rejected:"❌ مرفوض"};
function topupRows(){
  const tb=$("tp-body");if(!tb)return;
  const rows=Object.keys(TP||{}).map(id=>Object.assign({id},TP[id])).sort((a,b)=>(a.status==="pending"?0:1)-(b.status==="pending"?0:1)||(b.createdAt||0)-(a.createdAt||0)).slice(0,100);
  tb.innerHTML=rows.map(t=>'<tr><td>'+esc(t.name||"مستخدم")+'<div class="mut">'+esc(t.uid)+'</div></td><td>🪙 '+num(t.coins)+'<div class="mut">'+esc(t.price)+' جنيه</div></td><td>'+new Date(t.createdAt||0).toLocaleString("ar-EG")+'</td><td>'+(TP_LABEL[t.status]||esc(t.status))+'</td><td>'+
    '<button class="btn ghost sm" data-tp-view="'+esc(t.id)+'">السكرين</button>'+
    (t.status==="pending"?' <button class="btn ok sm" data-tp-ok="'+esc(t.id)+'">موافق</button> <button class="btn bad sm" data-tp-no="'+esc(t.id)+'">رفض</button>':'')+'</td></tr>').join("")||'<tr><td colspan="5" class="mut">لا توجد طلبات</td></tr>';
}
$("tp-body").onclick=async e=>{
  const v=e.target.closest("[data-tp-view]"),ok=e.target.closest("[data-tp-ok]"),no=e.target.closest("[data-tp-no]");
  try{
    if(v){
      const s=await db.ref("topupShots/"+v.dataset.tpView).once("value");const img=s.val();
      if(!img)return toast("مفيش صورة لهذا الطلب");
      const o=document.createElement("div");o.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px";
      const im=document.createElement("img");im.src=img;im.style.cssText="max-width:100%;max-height:100%;border-radius:10px";
      o.appendChild(im);o.onclick=()=>o.remove();document.body.appendChild(o);return;
    }
    if(ok){const t=TP[ok.dataset.tpOk]||{};if(!confirm("تأكيد استلام "+t.price+" جنيه وشحن "+num(t.coins)+" عملة للمستخدم؟"))return;ok.disabled=true;await callApi("/admin/approveTopup",{id:ok.dataset.tpOk});toast("تم الشحن ✅ العملات وصلت للمستخدم")}
    if(no){if(!confirm("رفض هذا الطلب؟"))return;no.disabled=true;await callApi("/admin/rejectTopup",{id:no.dataset.tpNo});toast("تم رفض الطلب")}
  }catch(err){toast("تعذر التنفيذ: "+(err&&err.message||err))}
};
const DEF_PK=[[50000,50],[100000,100],[250000,250],[500000,500],[1000000,1000],[2500000,2500]];
function fillTopupSettings(){
  if(!$("tp-pay"))return;
  const ae=document.activeElement;if(ae&&["tp-pay","tp-pk","tp-dpct","tp-drate"].includes(ae.id))return;
  $("tp-pay").value=SET.payNumber||"01044049390";
  let arr=Array.isArray(SET.topupPackages)?SET.topupPackages:Object.values(SET.topupPackages||{});
  arr=arr.filter(p=>p&&Number(p.coins)>0&&Number(p.price)>0).map(p=>[Number(p.coins),Number(p.price)]);
  $("tp-pk").value=(arr.length?arr:DEF_PK).map(p=>p[0]+"="+p[1]).join("\n");
  $("tp-dpct").value=SET.diamondPct!=null?SET.diamondPct:10;
  $("tp-drate").value=SET.diamondToCoin!=null?SET.diamondToCoin:0.5;
}
$("tp-save").onclick=()=>run(async()=>{
  const pay=$("tp-pay").value.trim().replace(/\s+/g,"");
  if(!/^\d{8,15}$/.test(pay))return toast("رقم التحويل غير صحيح");
  const pk=[];const seen={};
  $("tp-pk").value.split("\n").forEach(l=>{const m=l.replace(/,/g,"").match(/(\d+)\s*[=:\-\s]\s*(\d+(?:\.\d+)?)/);if(m){const coins=Number(m[1]),price=Number(m[2]);if(coins>0&&price>0&&!seen[coins]){seen[coins]=1;pk.push({id:"p"+coins,coins,price})}}});
  if(!pk.length)return toast("اكتب باقة واحدة على الأقل مثل 50000=50");
  const pct=Number($("tp-dpct").value),rate=Number($("tp-drate").value);
  if(!(pct>=0&&pct<=100))return toast("نسبة الماسات من 0 إلى 100");
  if(!(rate>0))return toast("سعر تحويل الماسة لازم يكون أكبر من صفر");
  await db.ref("app_settings").update({payNumber:pay,topupPackages:pk,diamondPct:pct,diamondToCoin:rate});
  await audit({action:"updateTopupSettings",note:pk.length+" باقات — ماسات "+pct+"%"});
  toast("تم حفظ الإعدادات ✅");
});

function stStats(id,rows){
  const box=$(id);if(!box)return;const vis=rows.filter(r=>r.active!==false).length,avg=rows.length?Math.round(rows.reduce((s,r)=>s+Number(r.price||0),0)/rows.length):0;
  box.innerHTML=[["إجمالي العناصر",rows.length],["معروضة للمستخدمين",vis],["مخفية",rows.length-vis],["متوسط السعر 🪙",avg]].map(x=>'<div class="stat"><b>'+num(x[1])+'</b><span>'+x[0]+'</span></div>').join("");
}
function storeRows(){
  const tb=$("st-body");if(!tb)return;
  const rows=Object.keys(FR||{}).map(id=>Object.assign({id},FR[id])).filter(f=>f&&f.forSale===true).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  stStats("st-stats-frame",rows);
  tb.innerHTML=rows.map(f=>'<tr><td><img class="thumb" style="width:50px;height:50px;object-fit:contain" src="'+esc(f.imageUrl)+'" alt=""></td><td>'+esc(f.name||"إطار")+'</td><td>'+num(f.price)+'</td><td>'+(Number(f.days)?esc(f.days)+" يوم":"دائم")+'</td><td>'+(f.active===false?"⏸️ مخفي":"✅ معروض")+'</td><td>'+
    '<button class="btn ghost sm" data-st-price="'+esc(f.id)+'">السعر</button> <button class="btn ghost sm" data-st-tog="'+esc(f.id)+'">'+(f.active===false?"إظهار":"إخفاء")+'</button> <button class="btn bad sm" data-st-del="'+esc(f.id)+'">حذف</button></td></tr>').join("")||'<tr><td colspan="6" class="mut">المتجر فاضي — أضف أول إطار من الأعلى</td></tr>';
}
$("st-add").onclick=()=>run(async()=>{
  const imageUrl=$("st-url").value.trim(),name=$("st-name").value.trim(),price=Math.floor(Number($("st-price").value)),days=Math.floor(Number($("st-days").value)||0);
  if(!/^https:\/\//i.test(imageUrl)||!/(\.gif|\.png|\.webp)(\?|$)/i.test(imageUrl))return toast("أدخل رابط HTTPS مباشر ينتهي بـ GIF أو PNG");
  if(!name)return toast("اكتب اسم الإطار");
  if(!(price>=0))return toast("السعر غير صحيح");
  const id=db.ref("profileFrames/catalog").push().key;
  await db.ref("profileFrames/catalog/"+id).set({id,name,imageUrl,price,days:Math.max(0,days),forSale:true,active:true,createdAt:Date.now()});
  await saAutoSend("frame",id);
  await audit({action:"addStoreFrame",note:name+" — "+price});
  $("st-url").value="";$("st-name").value="";toast("تمت إضافة الإطار للمتجر 🛍️");
});
$("st-body").onclick=e=>{
  const p=e.target.closest("[data-st-price]"),t=e.target.closest("[data-st-tog]"),d=e.target.closest("[data-st-del]");
  run(async()=>{
    if(p){const id=p.dataset.stPrice,v=prompt("السعر الجديد (عملات):",(FR[id]||{}).price);if(v===null)return;const n=Math.floor(Number(v));if(!(n>=0))return toast("سعر غير صحيح");await db.ref("profileFrames/catalog/"+id+"/price").set(n);await audit({action:"storeFramePrice",note:id+" → "+n});toast("تم تعديل السعر")}
    if(t){const id=t.dataset.stTog;await db.ref("profileFrames/catalog/"+id+"/active").set((FR[id]||{}).active===false);toast("تم التحديث")}
    if(d){const id=d.dataset.stDel;if(!confirm("حذف الإطار من المتجر؟ (اللي اشتراه يفضل معاه)"))return;await db.ref("profileFrames/catalog/"+id).remove();await audit({action:"deleteStoreFrame",note:id});toast("تم الحذف")}
  });
};

/* ===== لوحة الألوان ===== */
const TH_ROLES=[
 ["bg","الخلفية الأساسية","خلفية التطبيق والغرف"],
 ["card","الأسطح والبطاقات","الشريط العلوي والبطاقات"],
 ["brand","اللون الأساسي","الأزرار والتبويبات"],
 ["brand2","اللون الثانوي","التدرّج والتمييز"],
 ["cream","الكريمي","النصوص الفاتحة واللمعة"],
 ["accent","لون التمييز","الهدايا والذهبي"]
];
const TH_PRESETS=[
 {n:"REAL VOICE (الافتراضي)",c:{bg:"#1A1A1F",card:"#2D2B55",brand:"#6A5ACD",brand2:"#A678B9",cream:"#F0D9B5",accent:"#F4A62A"}},
 {n:"أزرق ليلي",c:{bg:"#0B1220",card:"#16294A",brand:"#3B82F6",brand2:"#38BDF8",cream:"#E0F2FE",accent:"#FACC15"}},
 {n:"زمردي",c:{bg:"#06130D",card:"#112A1E",brand:"#1FB26A",brand2:"#5EE3A1",cream:"#F3FFF8",accent:"#F5C24A"}},
 {n:"وردي ملكي",c:{bg:"#1B0F1E",card:"#42214D",brand:"#C026D3",brand2:"#F472B6",cream:"#FCE7F3",accent:"#FBBF24"}}
];
let thCur=Object.assign({},TH_PRESETS[0].c);
const hexOk=v=>/^#[0-9a-fA-F]{6}$/.test(v);
const h2r=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const r2h=a=>"#"+a.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,"0")).join("");
const mix=(a,b,t)=>{const x=h2r(a),y=h2r(b);return r2h(x.map((v,i)=>v*(1-t)+y[i]*t))};
function thFull(c){return{bg:c.bg,bg2:mix(c.bg,c.card,.45),card:c.card,card2:mix(c.card,c.brand,.25),ink:mix(c.cream,"#ffffff",.6),muted:mix(c.cream,c.card,.38),brand:c.brand,brand2:c.brand2,cyan:c.brand2,gold:c.accent,accent:c.accent,cream:c.cream}}
function thPaint(){
  const f=thFull(thCur),pv=$("th-prev");
  [["bg","bg"],["bg2","bg2"],["card","card"],["card2","card2"],["ink","ink"],["muted","muted"],["brand","brand"],["brand2","brand2"],["accent","accent"],["cream","cream"]].forEach(k=>pv.style.setProperty("--p-"+k[0],f[k[1]]));
  pv.style.setProperty("--p-line",mix(f.brand2,f.card,.65));
  TH_ROLES.forEach(r=>{const sw=document.querySelector('[data-sw="'+r[0]+'"]');if(sw)sw.style.background=thCur[r[0]];const t=document.querySelector('[data-hex="'+r[0]+'"]');if(t&&document.activeElement!==t)t.value=thCur[r[0]].toUpperCase()});
}
function thBuild(){
  $("th-presets").innerHTML=TH_PRESETS.map((p,i)=>`<button class="th-preset" type="button" data-p="${i}"><span class="th-dots">${Object.values(p.c).map(c=>`<i style="background:${c}"></i>`).join("")}</span><span style="font-size:12px">${p.n}</span></button>`).join("");
  $("th-grid").innerHTML=TH_ROLES.map(r=>`<div class="th-item"><div class="th-sw"><span data-sw="${r[0]}"></span><input type="color" data-col="${r[0]}" value="${thCur[r[0]].toLowerCase()}"></div><div class="th-txt"><b>${r[1]}</b><small>${r[2]}</small><input data-hex="${r[0]}" maxlength="7" value="${thCur[r[0]].toUpperCase()}"></div></div>`).join("");
  thPaint();
}
function themeFill(){
  const c=(TH&&TH.colors)||null;
  if(c&&c.bg&&c.card&&c.brand&&c.brand2&&c.cream&&c.accent){thCur={bg:c.bg,card:c.card,brand:c.brand,brand2:c.brand2,cream:c.cream,accent:c.accent}}
  else thCur=Object.assign({},TH_PRESETS[0].c);
  if($("th-grid"))thBuild();
}
$("th-presets").onclick=e=>{const b=e.target.closest("[data-p]");if(!b)return;thCur=Object.assign({},TH_PRESETS[+b.dataset.p].c);thBuild()};
$("th-grid").addEventListener("input",e=>{
  const col=e.target.dataset.col,hx=e.target.dataset.hex;
  if(col){thCur[col]=e.target.value;thPaint()}
  else if(hx){let v=e.target.value.trim();if(v[0]!=="#")v="#"+v;if(hexOk(v)){thCur[hx]=v;thPaint();const ci=document.querySelector('[data-col="'+hx+'"]');if(ci)ci.value=v.toLowerCase()}}
});
$("th-save").onclick=()=>run(async()=>{
  const f=thFull(thCur);
  await db.ref("appConfig/theme/colors").set(f);
  await audit({action:"updateTheme",note:JSON.stringify(thCur)});
  toast("تم حفظ الألوان وتطبيقها ✅");
});
$("th-reset").onclick=()=>{if(!confirm("الرجوع للألوان الافتراضية (لوحة REAL VOICE)؟"))return;run(async()=>{
  await db.ref("appConfig/theme/colors").remove();
  await audit({action:"resetTheme"});
  thCur=Object.assign({},TH_PRESETS[0].c);thBuild();toast("تم الرجوع للألوان الافتراضية");
})};
thBuild();
;
/* ===== block 2 ===== */
/* ===== 🎮 الألعاب + LUCKY 77 ===== */
const GM_DEF={name:"LUCKY 77",weights:{cherry:36,watermelon:36,seven:9},mult:{cherry:2,seven:8,watermelon:2},inner:{x1:84,x12:9,x15:4,x2:3},chips:[500,1500,3500,10000],maxBox:2000000};
const GM_IV={x1:1,x12:1.2,x15:1.5,x2:2};
let GM={};
function gmArr(v){return Array.isArray(v)?v:(v&&typeof v==="object"?Object.values(v):[])}
async function gmLoad(){
  try{
    const snap=await db.ref("app_settings/games").once("value");GM=snap.val()||{};
    if(!GM.lucky77)GM.lucky77={};if(!GM.greedylion)GM.greedylion={};if(!GM.crash)GM.crash={name:"ROCKET CRASH",order:3};if(!GM.teenpatti)GM.teenpatti={name:"TEEN PATTI",order:4};
    gmRender();gmFillCfg();l7Stats();gdFill();gdStats();crFill();if(typeof tptFill==="function"){tptFill();tptStats()}
  }catch(e){toast("تعذر تحميل الألعاب — تحقق من الصلاحيات")}
}
function gmRender(){
  const ids=Object.keys(GM).filter(k=>GM[k]&&typeof GM[k]==="object");
  ids.sort((a,b)=>(Number(GM[a].order)||99)-(Number(GM[b].order)||99));
  $("gm-body").innerHTML=ids.map((id,i)=>{const g=GM[id],built=id==="lucky77"||id==="greedylion"||id==="crash"||id==="teenpatti";
    return `<tr data-id="${esc(id)}"><td>${id==="greedylion"?"🐱":id==="teenpatti"?"🃏":built?"🎰":"🎮"} <small class="mut">${esc(id)}</small></td>
      <td><input data-f="name" value="${esc(g.name||(id==="teenpatti"?"TEEN PATTI":id==="crash"?"ROCKET CRASH":id==="greedylion"?"GREEDYLION":built?"LUCKY 77":id))}" ${built?"":""}></td>
      <td><div class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn sm ghost" data-mv="-1" ${i===0?"disabled":""}>▲</button><input data-f="order" type="number" min="1" step="1" value="${i+1}" style="width:64px"><button class="btn sm ghost" data-mv="1" ${i===ids.length-1?"disabled":""}>▼</button></div></td>
      <td><input data-f="enabled" type="checkbox" style="width:auto" ${g.enabled!==false?"checked":""}></td>
      <td>${built?`<span class="mut">${g.enabled===false?"مخفية":"ظاهرة"}</span>`:`<button class="btn bad sm" data-del="${esc(id)}">حذف</button>`}</td></tr>`}).join("")||`<tr><td colspan="5" class="mut">لا توجد ألعاب</td></tr>`;
}
function gmRows(){return Array.from($("gm-body").querySelectorAll("tr[data-id]"))}
$("gm-body").onclick=e=>{
  const mv=e.target.closest("[data-mv]"),del=e.target.closest("[data-del]");
  if(mv){const rows=gmRows(),tr=mv.closest("tr"),i=rows.indexOf(tr),j=i+Number(mv.dataset.mv);
    if(j<0||j>=rows.length)return;
    const ord=rows.map(r=>r.dataset.id);ord.splice(j,0,ord.splice(i,1)[0]);
    ord.forEach((id,k)=>{GM[id].order=k+1});
    gmRows().forEach(r=>{GM[r.dataset.id].name=r.querySelector('[data-f="name"]').value.trim()||GM[r.dataset.id].name;GM[r.dataset.id].enabled=r.querySelector('[data-f="enabled"]').checked});
    gmRender();return}
  if(del){if(!confirm("حذف اللعبة دي نهائياً من القائمة؟"))return;run(async()=>{await db.ref("app_settings/games/"+del.dataset.del).remove();audit({action:"gameDelete",note:del.dataset.del});toast("تم الحذف ✅");gmLoad()})}
};
$("gm-save").onclick=()=>run(async()=>{
  const rows=gmRows(),upd={};
  const arr=rows.map(r=>({id:r.dataset.id,order:Number(r.querySelector('[data-f="order"]').value)||99,name:r.querySelector('[data-f="name"]').value.trim(),enabled:r.querySelector('[data-f="enabled"]').checked}));
  arr.sort((a,b)=>a.order-b.order||0);
  arr.forEach((g,i)=>{upd[g.id+"/order"]=i+1;upd[g.id+"/enabled"]=g.enabled;if(g.name)upd[g.id+"/name"]=g.name.slice(0,30);if(g.id!=="lucky77"&&g.id!=="greedylion"&&g.id!=="crash"&&g.id!=="teenpatti"&&!(GM[g.id]&&GM[g.id].soon))upd[g.id+"/soon"]=true});
  await db.ref("app_settings/games").update(upd);audit({action:"gamesSave",note:arr.map(g=>g.id+":"+g.order+(g.enabled?"":"(off)")).join(" ")});
  toast("تم حفظ الترتيب والظهور ✅");gmLoad();
});
$("gm-add").onclick=()=>run(async()=>{
  const name=$("gm-new-name").value.trim();if(!name)return toast("اكتب اسم اللعبة");
  const icon=$("gm-new-icon").value.trim();if(icon&&!/^https:\/\//.test(icon))return toast("رابط الأيقونة لازم يبدأ بـ https://");
  const id="g"+Date.now().toString(36);
  const max=Math.max(0,...Object.values(GM).map(g=>Number(g&&g.order)||0));
  await db.ref("app_settings/games/"+id).set({id,name:name.slice(0,30),icon,soon:true,enabled:true,order:max+1});
  $("gm-new-name").value="";$("gm-new-icon").value="";toast("تمت الإضافة ✅");gmLoad();
});
function l7v(id){return Number($(id).value)}
function gmFillCfg(){
  const c=GM.lucky77||{},w=c.weights||{},m=c.mult||{},iw=c.v===2?(c.inner||{}):{};
  $("l7-on").checked=c.enabled!==false;
  ["cherry","watermelon","seven"].forEach(k=>$("l7-w-"+k).value=w[k]!=null?w[k]:GM_DEF.weights[k]);
  ["cherry","seven","watermelon"].forEach(k=>$("l7-m-"+k).value=m[k]!=null?m[k]:GM_DEF.mult[k]);
  Object.keys(GM_IV).forEach(k=>$("l7-i-"+k).value=iw[k]!=null?iw[k]:GM_DEF.inner[k]);
  const ch=gmArr(c.chips);$("l7-chips").value=(ch.length?ch:GM_DEF.chips).join(",");
  $("l7-max").value=c.maxBox!=null?c.maxBox:GM_DEF.maxBox;
  l7Rtp();
}
function l7Rtp(){
  const W=["cherry","watermelon","seven"].map(k=>Math.max(0,l7v("l7-w-"+k)||0)),tot=W.reduce((a,b)=>a+b,0);
  const IW=Object.keys(GM_IV).map(k=>Math.max(0,l7v("l7-i-"+k)||0)),it=IW.reduce((a,b)=>a+b,0);
  if(!tot||!it){$("l7-rtp").textContent="الأوزان لازم يكون مجموعها أكبر من صفر";return}
  const avg=Object.keys(GM_IV).reduce((a,k,i)=>a+GM_IV[k]*IW[i],0)/it;
  const p={cherry:W[0]/tot,watermelon:W[1]/tot,seven:W[2]/tot};
  const row=(n,k)=>{const r=p[k]*Math.max(1,l7v("l7-m-"+k)||1)*avg*100;return `${n}: احتمال ${(p[k]*100).toFixed(1)}% × مضاعف ${l7v("l7-m-"+k)} × متوسط العجلة الداخلية ${avg.toFixed(3)} = <b style="color:${r>100?"#ff6b6b":"#4ade80"}">${r.toFixed(1)}%</b>`};
  $("l7-rtp").innerHTML=row("🍒 كرز","cherry")+"<br>"+row("7️⃣ سبعة","seven")+"<br>"+row("🍉 بطيخ","watermelon")+`<br><span class="mut">أقل من 100% = الربح لصالح التطبيق · أكتر من 100% = اللاعبين هيكسبوا في المتوسط (احذر!)</span>`;
}
document.querySelector('[data-sec="games"]').addEventListener("input",e=>{if(e.target.id&&e.target.id.startsWith("l7-"))l7Rtp()});
$("l7-save").onclick=()=>run(async()=>{
  const W={},M={},I={};
  ["cherry","watermelon","seven"].forEach(k=>W[k]=Math.max(0,l7v("l7-w-"+k)||0));
  if(!Object.values(W).some(v=>v>0))return toast("لازم وزن واحد على الأقل أكبر من صفر");
  ["cherry","seven","watermelon"].forEach(k=>M[k]=Math.min(100,Math.max(1,l7v("l7-m-"+k)||1)));
  Object.keys(GM_IV).forEach(k=>I[k]=Math.max(0,l7v("l7-i-"+k)||0));
  if(!Object.values(I).some(v=>v>0))return toast("لازم وزن واحد على الأقل في العجلة الداخلية");
  const chips=Array.from(new Set($("l7-chips").value.split(/[,،\s]+/).map(Number).filter(n=>Number.isFinite(n)&&n>=1&&n<=10000000).map(Math.floor))).sort((a,b)=>a-b).slice(0,6);
  if(!chips.length)return toast("اكتب قيمة رقاقة واحدة على الأقل");
  const maxBox=Math.max(1000,Math.floor(l7v("l7-max")||GM_DEF.maxBox));
  await db.ref("app_settings/games/lucky77").update({v:2,enabled:$("l7-on").checked,weights:W,mult:M,inner:I,chips,maxBox});
  audit({action:"lucky77Save",note:JSON.stringify({W,M,I,chips,maxBox})});
  toast("تم حفظ إعدادات LUCKY 77 ✅ (بتتطبق من الجولة الجاية)");gmLoad();
});
$("l7-reset").onclick=()=>{if(!confirm("الرجوع للإعدادات الافتراضية؟"))return;run(async()=>{
  await db.ref("app_settings/games/lucky77").update({v:2,weights:GM_DEF.weights,mult:GM_DEF.mult,inner:GM_DEF.inner,chips:GM_DEF.chips,maxBox:GM_DEF.maxBox});
  audit({action:"lucky77Reset"});toast("تم الرجوع للافتراضي ✅");gmLoad()})};
async function l7Stats(){
  try{const d=await callApi("/admin/lucky77Stats");
    const rtp=d.bets?(d.paid/d.bets*100).toFixed(1)+"%":"—";
    $("l7-stats").innerHTML=[["🎲 جولات فيها رهان",num(d.rounds)],["💸 إجمالي الرهانات",num(d.bets)],["🏆 إجمالي الجوائز",num(d.paid)],["💰 صافي ربح التطبيق",num(d.bets-d.paid)],["📈 RTP الفعلي",rtp]].map(s=>`<div class="stat"><small>${s[0]}</small><b>${s[1]}</b></div>`).join("")}
  catch(e){$("l7-stats").innerHTML=`<div class="mut">${esc(e.message||"تعذر تحميل الإحصائيات")}</div>`}
}
$("l7-refresh").onclick=l7Stats;
/* ===== 🚀 ROCKET CRASH ===== */
const CR_F=[["min","minBet",1000],["mx","maxBet",1000000000],["bt","betSec",15],["sp","speed",8],["rtp","rtp",96],["mm","maxMult",1000]];
function crFill(){const c=GM.crash||{};$("cr-on").checked=c.enabled!==false;CR_F.forEach(f=>{$("cr-"+f[0]).value=c[f[1]]||f[2]});$("cr-ch").value=Object.values(c.chips||[50000,300000,1500000,3000000]).join(",")}
$("cr-save").onclick=()=>run(async()=>{
  const d={enabled:$("cr-on").checked};CR_F.forEach(f=>{d[f[1]]=Number($("cr-"+f[0]).value)||f[2]});
  d.chips=$("cr-ch").value.split(/[,،]/).map(Number).filter(x=>x>0);
  if(d.chips.length!==4)return toast("اكتب 4 قيم للأزرار");
  await db.ref("app_settings/games/crash").update(d);audit({action:"crashSave",note:JSON.stringify(d)});
  toast("تم الحفظ ✅ (بيتطبق من الجولة الجاية)");gmLoad();
});
/* ===== 🐱 GREEDYLION ===== */
const GD_FOODS=[["strawberry","🍓 الفراولة"],["chicken","🍗 الدجاج"],["octopus","🐙 الأخطبوط"],["fish","🐟 السمك"],["meat","🥩 اللحم"],["grapes","🍇 العنب"],["salad","🥗 السلطة"],["corn","🌽 الذرة"]];
const GD_DEF={mult:{strawberry:5,chicken:45,octopus:25,fish:15,meat:10,grapes:5,salad:5,corn:5},weights:{strawberry:90,chicken:10,octopus:18,fish:30,meat:45,grapes:90,salad:90,corn:90},minBet:1,maxBet:1000000,maxRound:2000000,chips:[10000,50000,100000,1000000]};
function gdV(id){return Number($(id).value)}
function gdBuild(){
  if($("gd-foods").dataset.b)return;$("gd-foods").dataset.b="1";
  $("gd-foods").innerHTML='<table><thead><tr><th>الطعام</th><th>الوزن</th><th>المضاعف ×</th></tr></thead><tbody>'+GD_FOODS.map(f=>`<tr><td>${f[1]}</td><td><input id="gd-w-${f[0]}" type="number" min="0" step="1" style="width:90px"></td><td><input id="gd-m-${f[0]}" type="number" min="1" step="0.5" style="width:90px"></td></tr>`).join("")+'</tbody></table>';
}
function gdFill(){
  gdBuild();const c=GM.greedylion||{},w=c.weights||{},m=c.mult||{};
  $("gd-on").checked=c.enabled!==false;
  GD_FOODS.forEach(f=>{$("gd-w-"+f[0]).value=w[f[0]]!=null?w[f[0]]:GD_DEF.weights[f[0]];$("gd-m-"+f[0]).value=m[f[0]]!=null?m[f[0]]:GD_DEF.mult[f[0]]});
  $("gd-min").value=c.minBet!=null?c.minBet:GD_DEF.minBet;$("gd-max").value=c.maxBet!=null?c.maxBet:GD_DEF.maxBet;$("gd-round").value=c.maxRound!=null?c.maxRound:GD_DEF.maxRound;
  const ch=gmArr(c.chips);$("gd-chips").value=(ch.length?ch:GD_DEF.chips).join(",");
  gdRtp();
}
function gdRtp(){
  const W=GD_FOODS.map(f=>Math.max(0,gdV("gd-w-"+f[0])||0)),tot=W.reduce((a,b)=>a+b,0);
  if(!tot){$("gd-rtp").textContent="الأوزان لازم يكون مجموعها أكبر من صفر";return}
  $("gd-rtp").innerHTML=GD_FOODS.map((f,i)=>{const p=W[i]/tot,mu=Math.max(1,gdV("gd-m-"+f[0])||1),r=p*mu*100;return `${f[1]}: احتمال ${(p*100).toFixed(1)}% × مضاعف ${mu} = <b style="color:${r>100?"#ff6b6b":"#4ade80"}">${r.toFixed(1)}%</b>`}).join("<br>")+'<br><span class="mut">أقل من 100% = الربح لصالح التطبيق · أكتر من 100% = اللاعبين هيكسبوا في المتوسط (احذر!)</span>';
}
document.querySelector('[data-sec="games"]').addEventListener("input",e=>{if(e.target.id&&e.target.id.startsWith("gd-"))gdRtp()});
$("gd-save").onclick=()=>run(async()=>{
  const W={},M={};
  GD_FOODS.forEach(f=>{W[f[0]]=Math.min(100000,Math.max(0,gdV("gd-w-"+f[0])||0));M[f[0]]=Math.min(1000,Math.max(1,gdV("gd-m-"+f[0])||1))});
  if(!Object.values(W).some(v=>v>0))return toast("لازم وزن واحد على الأقل أكبر من صفر");
  const minBet=Math.max(1,Math.floor(gdV("gd-min")||1)),maxBet=Math.max(minBet,Math.floor(gdV("gd-max")||GD_DEF.maxBet)),maxRound=Math.max(maxBet,Math.floor(gdV("gd-round")||GD_DEF.maxRound));
  const chips=Array.from(new Set($("gd-chips").value.split(/[,،\s]+/).map(Number).filter(n=>Number.isFinite(n)&&n>=1&&n<=1000000000).map(Math.floor))).sort((a,b)=>a-b).slice(0,5);
  if(!chips.length)return toast("اكتب قيمة رقاقة واحدة على الأقل");
  await db.ref("app_settings/games/greedylion").update({enabled:$("gd-on").checked,weights:W,mult:M,minBet,maxBet,maxRound,chips});
  audit({action:"greedylionSave",note:JSON.stringify({on:$("gd-on").checked,W,M,minBet,maxBet,maxRound})});
  toast("تم حفظ إعدادات GREEDYLION ✅ (بتتطبق من الجولة الجاية)");gmLoad();
});
$("gd-reset").onclick=()=>{if(!confirm("الرجوع للإعدادات الافتراضية؟"))return;run(async()=>{
  await db.ref("app_settings/games/greedylion").update({weights:GD_DEF.weights,mult:GD_DEF.mult,minBet:GD_DEF.minBet,maxBet:GD_DEF.maxBet,maxRound:GD_DEF.maxRound,chips:GD_DEF.chips});
  audit({action:"greedylionReset"});toast("تم الرجوع للافتراضي ✅");gmLoad()})};
async function gdStats(){
  try{const d=await callApi("/admin/greedylionStats");
    const rtp=d.bets?(d.paid/d.bets*100).toFixed(1)+"%":"—";
    $("gd-stats").innerHTML=[["🎲 جولات فيها رهان",num(d.rounds)],["💸 إجمالي الرهانات",num(d.bets)],["🏆 إجمالي الجوائز",num(d.paid)],["💰 صافي ربح التطبيق",num(d.bets-d.paid)],["📈 RTP الفعلي",rtp]].map(s=>`<div class="stat"><small>${s[0]}</small><b>${s[1]}</b></div>`).join("")}
  catch(e){$("gd-stats").innerHTML=`<div class="mut">${esc(e.message||"تعذر تحميل الإحصائيات")}</div>`}
}
$("gd-refresh").onclick=gdStats;
;
/* ===== block 3 ===== */
/* ===== 🃏 TEEN PATTI ===== */
const TPT_DEF={mult:3,chips:[50,500,2000,10000],maxBox:5000000};
function tptRtp(){const m=Number($("tpt-mult").value)||0;$("tpt-rtp").innerHTML=`<b style="color:${m>3?"#ff6b6b":"#4ade80"}">${(m/3*100).toFixed(1)}%</b> <span class="mut">(المضاعف ÷ 3 — أقل من 100% = الربح لصالح التطبيق)</span>`}
function tptFill(){const c=GM.teenpatti||{};$("tpt-on").checked=c.enabled!==false;$("tpt-mult").value=c.mult!=null?c.mult:TPT_DEF.mult;const ch=gmArr(c.chips);$("tpt-chips").value=(ch.length?ch:TPT_DEF.chips).join(",");$("tpt-max").value=c.maxBox!=null?c.maxBox:TPT_DEF.maxBox;tptRtp()}
$("tpt-mult").addEventListener("input",tptRtp);
$("tpt-save").onclick=()=>run(async()=>{
  const mult=3;
  const chips=Array.from(new Set($("tpt-chips").value.split(/[,،\s]+/).map(Number).filter(n=>Number.isFinite(n)&&n>=1&&n<=100000000).map(Math.floor))).sort((a,b)=>a-b).slice(0,6);
  if(!chips.length)return toast("اكتب قيمة رقاقة واحدة على الأقل");
  const maxBox=Math.max(1000,Math.floor(Number($("tpt-max").value)||TPT_DEF.maxBox));
  await db.ref("app_settings/games/teenpatti").update({enabled:$("tpt-on").checked,mult,chips,maxBox});
  audit({action:"teenpattiSave",note:JSON.stringify({mult,chips,maxBox,on:$("tpt-on").checked})});toast("تم حفظ إعدادات TEEN PATTI ✅ (من الجولة الجاية)");gmLoad()});
$("tpt-reset").onclick=()=>{if(!confirm("الرجوع للإعدادات الافتراضية؟"))return;run(async()=>{await db.ref("app_settings/games/teenpatti").update({mult:TPT_DEF.mult,chips:TPT_DEF.chips,maxBox:TPT_DEF.maxBox});audit({action:"teenpattiReset"});toast("تم ✅");gmLoad()})};
async function tptStats(){try{const d=await callApi("/admin/teenpattiStats");
  $("tpt-stats").innerHTML=[["🎲 جولات فيها رهان",num(d.rounds)],["💸 إجمالي الرهانات",num(d.bets)],["🏆 إجمالي الجوائز",num(d.paid)],["💰 صافي ربح التطبيق",num(d.bets-d.paid)],["📈 RTP الفعلي",d.bets?(d.paid/d.bets*100).toFixed(1)+"%":"—"]].map(s=>`<div class="stat"><small>${s[0]}</small><b>${s[1]}</b></div>`).join("")}
  catch(e){$("tpt-stats").innerHTML=`<div class="mut">${esc(e.message||"تعذر تحميل الإحصائيات")}</div>`}}
$("tpt-refresh").onclick=tptStats;
;
/* ===== block 4 ===== */
(function(){
var box=document.getElementById("rfa"),cfg={},ref=function(p){return firebase.database().ref("app_settings/roomFrames"+(p?"/"+p:""))};
var say=function(){alert("تعذر الحفظ — تأكد إنك داخل كأدمن")};
function read(file,cb){if(!file)return;var im=new Image();im.onload=function(){var c=document.createElement("canvas");c.width=c.height=600;c.getContext("2d").drawImage(im,0,0,600,600);URL.revokeObjectURL(im.src);cb(c.toDataURL("image/webp",.86))};im.src=URL.createObjectURL(file)}
var pic=function(s){return /^(data:image\/|https:\/\/)/.test(s||"")?'<img src="'+String(s).replace(/"/g,"")+'" style="width:90px;height:90px;background:#333;border-radius:8px">':""};
function draw(){
 var h='<label><input type="checkbox" id="rfa-on" style="width:auto"'+(cfg.enabled!==false?" checked":"")+'> تشغيل الإطارات</label>';
 [1,2,3].forEach(function(p){var r=cfg["r"+p]||{};h+='<div class="row">'+pic(r.img||window.RVRoomFrames.defaults[p])+'<label class="grow">مركز '+p+': ثبّت ID (فاضي = حسب عدد المتواجدين)<input data-pin="'+p+'" dir="ltr" value="'+String(r.id||"").replace(/[^\w-]/g,"")+'"></label><label class="grow">تصميم جديد<input type="file" accept="image/*" data-file="'+p+'"></label><button class="btn" type="button" data-reset="'+p+'">الأصلي</button></div>'});
 var q=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return "&#"+c.charCodeAt(0)+";"})};
 var rooms=typeof R!=="undefined"?R:{},prof=typeof P!=="undefined"?P:{};
 var name=function(k){var id=Object.keys(rooms).filter(function(x){return rooms[x]&&rooms[x].owner===k})[0],u=prof[k]||{};return id?(rooms[id].name||u.name||k)+(u.specialId?" — "+u.specialId:""):"ID: "+k};
 h+='<h3>🎁 منح إطار لغرفة</h3><label>1) اختار الغرفة<select id="rfa-room"><option value="">— اختار —</option>'+Object.keys(rooms).map(function(x){var o=(rooms[x]||{}).owner;return o?'<option value="'+q(o)+'">'+q(name(o))+'</option>':""}).join("")+'</select></label><label>أو اكتب ID صاحب الغرفة<input id="rfa-id" dir="ltr"></label><label>2) اختار الإطار<select id="rfa-design"><option value="1">إطار 1 الذهبي</option><option value="2">إطار 2 الفضي</option><option value="3">إطار 3 البرونزي</option><option value="0">تصميم جديد (ارفع صورة)</option></select></label><label>صورة التصميم الجديد<input id="rfa-file" type="file" accept="image/*"></label><button class="btn ok" type="button" id="rfa-add">3) منح الإطار ✅</button>';
 h+='<h3>📌 تثبيت غرفة فوق</h3><label>ID صاحب الغرفة<input id="rfa-top" dir="ltr" value="'+q(cfg.top||"")+'"></label><div class="row"><button class="btn ok" type="button" id="rfa-pin">تثبيت</button><button class="btn bad" type="button" id="rfa-unpin">إلغاء التثبيت</button></div>';
 var c=cfg.custom||{};Object.keys(c).forEach(function(k){h+='<div class="row">'+pic(c[k].img||window.RVRoomFrames.defaults[c[k].p])+'<b class="grow">'+q(name(k))+'</b><button class="btn bad" type="button" data-del="'+q(k)+'">سحب الإطار</button></div>'});
 box.innerHTML=h;
}
box.addEventListener("change",function(e){var t=e.target,p;
 if(t.id==="rfa-on")ref("enabled").set(t.checked).catch(say);
 if((p=t.getAttribute("data-pin")))ref("r"+p+"/id").set(t.value.trim()).catch(say);
 if((p=t.getAttribute("data-file")))read(t.files[0],function(d){ref("r"+p+"/img").set(d).catch(say)});
});
box.addEventListener("click",function(e){var t=e.target,p;
 if((p=t.getAttribute("data-reset")))ref("r"+p+"/img").remove().catch(say);
 if((p=t.getAttribute("data-del")))ref("custom/"+p).remove().catch(say);
 if(t.id==="rfa-pin"){var v=document.getElementById("rfa-top").value.trim();if(!/^[\w-]+$/.test(v))return alert("اكتب ID صحيح");ref("top").set(v).then(function(){alert("تم التثبيت 📌")}).catch(say)}
 if(t.id==="rfa-unpin")ref("top").remove().catch(say);
 if(t.id==="rfa-add"){var $v=function(x){return document.getElementById(x).value.trim()},id=$v("rfa-room")||$v("rfa-id"),d=Number($v("rfa-design")),f=document.getElementById("rfa-file").files[0];
  if(!/^[\w-]+$/.test(id))return alert("اختار الغرفة أو اكتب الـ ID");if(!d&&!f)return alert("ارفع صورة التصميم");
  var give=function(v){ref("custom/"+id).set(v).then(function(){alert("تم منح الإطار ✅")}).catch(say)};if(d)give({p:d});else read(f,function(img){give({img:img})})}
});
document.addEventListener("click",function(e){var n=e.target.closest&&e.target.closest("button,a");if(n&&!box.contains(n))setTimeout(draw,80)});
firebase.auth().onAuthStateChanged(function(u){if(u)ref().on("value",function(s){cfg=s.val()||{};draw()},function(){})});
})();
;
/* ===== block 5 ===== */
(function(){
window.BAN_TYPES=["ترويج لتطبيق آخر","شتم أو إساءة","محتوى غير لائق","احتيال أو نصب","أخرى"];
window.BANS={};
window.BAN_DURS=[["دائم",0],["ساعة",3600000],["يوم",86400000],["3 أيام",259200000],["أسبوع",604800000],["شهر",2592000000]];
window.banActive=function(b){return !(b.until>0&&b.until<=Date.now())};
var ek=function(e){return String(e||"").toLowerCase().trim().replace(/[.#$\[\]\/]/g,",")};
function draw(){
  var tb=document.getElementById("bn-body");if(!tb)return;
  var ids=Object.keys(window.BANS).sort(function(a,b){return (window.BANS[b].at||0)-(window.BANS[a].at||0)});
  tb.innerHTML=ids.length?ids.map(function(u){var b=window.BANS[u];
    return '<tr><td><b>'+esc(b.name||u)+'</b><div class="mut">'+esc(b.email||"")+'</div><div class="mut"><code>'+esc(u)+'</code></div></td><td>'+esc(b.reason||b.reasonType||"-")+'</td><td>'+(b.until>0?(window.banActive(b)?'حتى '+new Date(b.until).toLocaleString("ar-EG"):'<span class="mut">منتهي</span>'):'دائم')+'<div class="mut">'+new Date(b.at||0).toLocaleString("ar-EG")+'</div></td><td><button class="btn ok sm" data-unban="'+esc(u)+'">فك الحظر</button></td></tr>'}).join(""):'<tr><td colspan="4" class="mut">لا يوجد محظورون ✅</td></tr>';
}
async function ban(uid,type,details,ms){
  var d=firebase.database(),me=firebase.auth().currentUser;
  var u=(await d.ref("users/"+uid).once("value")).val()||{};
  if(u.isAdmin===true)return toast("لا يمكن حظر أدمن");
  var reason=type+(details?" — "+details:"");
  var now=Date.now(),until=ms>0?now+ms:0;
  var devs={};if(u.deviceId)devs[u.deviceId]=1;
  (await d.ref("userDevices/"+uid).once("value")).forEach(function(c){devs[c.key]=1});
  var linked={};
  for(var dv in devs){(await d.ref("deviceUsers/"+dv).once("value")).forEach(function(c){if(c.key!==uid)linked[c.key]=1})}
  var devList=Object.keys(devs),up={};
  var mk=function(id,usr,why,isLinked){return {uid:id,name:usr.name||"",email:String(usr.email||"").toLowerCase(),devices:devList,reasonType:type,reason:why,at:now,until:until,by:me.uid,linked:!!isLinked}};
  var rec=mk(uid,u,reason,false);
  up["bans/"+uid]=rec;
  if(rec.email)up["bannedEmails/"+ek(rec.email)]={uid:uid,reasonType:type,reason:reason,at:now,until:until};
  devList.forEach(function(x){up["bannedDevices/"+x]={uid:uid,reasonType:type,reason:reason,at:now,until:until}});
  var n=0;
  for(var lu in linked){
    var lv=(await d.ref("users/"+lu).once("value")).val()||{};
    if(lv.isAdmin===true)continue;
    var r2=mk(lu,lv,reason+" (حساب على نفس الجهاز المحظور)",true);
    up["bans/"+lu]=r2;
    if(r2.email)up["bannedEmails/"+ek(r2.email)]={uid:lu,reasonType:type,reason:r2.reason,at:now,until:until};
    n++;
  }
  await d.ref().update(up);
  try{await audit({action:"banUser",targetUid:uid,note:reason})}catch(e){}
  toast("تم الحظر ✅ "+(devList.length?("الأجهزة: "+devList.length):"⚠️ مفيش جهاز مسجّل للحساب ده لسه")+(n?(" + حسابات مرتبطة: "+n):""));
}
async function unban(uid){
  var d=firebase.database(),b=window.BANS[uid]||{},up={};
  up["bans/"+uid]=null;
  if(b.email)up["bannedEmails/"+ek(b.email)]=null;
  (b.devices||[]).forEach(function(x){up["bannedDevices/"+x]=null});if(b.deviceId)up["bannedDevices/"+b.deviceId]=null;
  await d.ref().update(up);
  try{await audit({action:"unbanUser",targetUid:uid})}catch(e){}
  toast("تم فك الحظر ✅");
}
document.addEventListener("click",function(e){
  var bb=e.target.closest&&e.target.closest("[data-ban]"),ub=e.target.closest&&e.target.closest("[data-unban]");
  if(bb){var u=bb.dataset.ban,t=document.getElementById("bt_"+u),dd=document.getElementById("bd_"+u),bl=document.getElementById("bl_"+u);
    if(!confirm("تأكيد حظر هذا المستخدم؟"))return;
    ban(u,t?t.value:"أخرى",dd?dd.value.trim():"",bl?Number(bl.value):0).catch(function(){toast("تعذر الحظر — انشر قواعد Firebase الجديدة")})}
  if(ub){if(!confirm("فك الحظر؟"))return;unban(ub.dataset.unban).catch(function(){toast("تعذر فك الحظر")})}
});
firebase.auth().onAuthStateChanged(function(u){if(!u)return;
  firebase.database().ref("bans").on("value",function(s){window.BANS=s.val()||{};draw();try{users()}catch(e){}},function(){toast("تعذر قراءة المحظورين — انشر قواعد Firebase الجديدة")});
});
})();
;
/* ===== block 6 ===== */
/* ===== 🏅 الشارات المخصصة ===== */
const BD_DEF=[{name:"وكيل شحن",url:"",size:22},{name:"وكيل مضيفين",url:"",size:22},{name:"مضيف",url:"",size:22},{name:"أدمن",url:"",size:22},{name:"BD",url:"",size:22}];
let BD_TYPES=BD_DEF.map(x=>({...x}));
async function bdLoad(){
  try{
    const snap=await db.ref("app_settings/badgeTypes").once("value");const v=snap.val()||{};
    BD_TYPES=BD_DEF.map((d,i)=>({...d,...(v[i+1]||{})}));
    $("bd-types").innerHTML=BD_TYPES.map((t,i)=>`<div class="row" style="align-items:flex-end;margin-bottom:8px"><b style="min-width:26px">${i+1}</b><label class="grow">الاسم<input data-bd="name" data-i="${i}" type="text" value="${esc(t.name)}"></label><label class="grow">رابط الصورة<input data-bd="url" data-i="${i}" type="text" dir="ltr" placeholder="https://…" value="${esc(t.url||"")}"></label><label style="width:90px">الحجم px<input data-bd="size" data-i="${i}" type="number" min="12" max="64" value="${Number(t.size)||22}"></label></div>`).join("");
  }catch(e){toast("تعذر تحميل الشارات")}
}
$("bd-save-types").onclick=()=>run(async()=>{
  const out={};
  for(let i=0;i<5;i++){
    const get=k=>document.querySelector(`[data-bd="${k}"][data-i="${i}"]`).value.trim();
    const url=get("url");
    if(url&&!/^https:\/\//.test(url))return toast(`رابط شارة ${i+1} لازم يبدأ بـ https://`);
    out[i+1]={name:get("name").slice(0,30)||BD_DEF[i].name,url,size:Math.min(64,Math.max(12,Number(get("size"))||22))};
  }
  await db.ref("app_settings/badgeTypes").set(out);
  audit({action:"badgeTypesSave",note:JSON.stringify(out)});toast("تم حفظ الأنواع ✅");bdLoad();
});
$("bd-assign").onclick=()=>run(async()=>{
  const user=$("bd-user").value.trim();if(!user)return toast("اكتب ID المستخدم");
  const type=Number($("bd-type").value);
  const d=await callApi("/admin/badgeSet",{user,type});
  toast(type?`تم تعيين الشارة للمستخدم ✅`:"تم إزالة الشارة ✅");
});
/* ===== 📊 تقرير الهيكل: مدير عام ← سوبر أدمن ← BD ← وكالات ===== */
const orgChips=s=>`<span class="mut">🏢 مفتوحة <b>${num(s.open)}</b> • 🔒 مقفولة <b>${num(s.closed)}</b> • 👥 مضيفين <b>${num(s.hosts)}</b> • 🎯 تحقق ${num(s.month)} / ${num(s.need)} • باقي <b>${num(s.left)}</b></span>`;
const orgWho=b=>`${esc(b.name||"—")} <span class="mut">${esc(b.specialId||b.uid||"")}</span>`;
const orgBd=b=>`<div style="margin-inline-start:16px;padding:4px 0">👤 BD ${orgWho(b)} — ${orgChips(b.stats)} <button class="btn sm" data-org-ag="${esc(b.specialId||b.uid)}">الوكالات</button><div data-org-out="${esc(b.specialId||b.uid)}"></div></div>`;
const orgSa=sa=>`<details style="margin-inline-start:12px"><summary>🛡️ سوبر أدمن ${orgWho(sa)} — 👤 BD <b>${num(sa.bdCount)}</b><br><span style="margin-inline-start:18px">${orgChips(sa.total)}</span><br><span class="mut" style="margin-inline-start:18px">فتح بنفسه: 🏢 ${num(sa.own.open)} مفتوحة / 🔒 ${num(sa.own.closed)} مقفولة • فريقه: 🏢 ${num(sa.team.open)} / 🔒 ${num(sa.team.closed)}</span></summary>
  <div style="margin-inline-start:12px"><div>🛡️ وكالاته المباشرة <button class="btn sm" data-org-ag="${esc(sa.specialId||sa.uid)}">عرض</button><div data-org-out="${esc(sa.specialId||sa.uid)}"></div></div>${(sa.bds||[]).map(orgBd).join("")||'<div class="mut">مفيش BD في فريقه</div>'}</div></details>`;
async function orgLoad(){
  try{
    const d=await callApi("/admin/orgReport");
    let h=`<div style="margin-bottom:10px">📌 الإجمالي (الشهر ${esc(d.month||"")}): ${orgChips(d.all)}</div>`;
    h+=(d.gms||[]).map(g=>`<details open style="margin-bottom:10px"><summary>🏛️ مدير عام ${orgWho(g)} — 🛡️ سوبر أدمن <b>${num(g.saCount)}</b> • 👤 BD <b>${num(g.bdCount)}</b><br><span style="margin-inline-start:18px">${orgChips(g.total)}</span></summary>${(g.sas||[]).map(orgSa).join("")||'<div class="mut" style="margin-inline-start:12px">مفيش سوبر أدمن معيّن منه</div>'}</details>`).join("")||'<div class="mut">🏛️ مفيش مدير عام</div>';
    if((d.freeSas||[]).length)h+=`<details style="margin-bottom:10px"><summary>🛡️ سوبر أدمن (من الأدمن أو من قبل التحديث) <b>${num(d.freeSas.length)}</b></summary>${d.freeSas.map(orgSa).join("")}</details>`;
    if((d.orphanBds||[]).length)h+=`<details><summary>👤 BD من غير سوبر أدمن <b>${num(d.orphanBds.length)}</b></summary>${d.orphanBds.map(orgBd).join("")}</details>`;
    $("org-box").innerHTML=h;
  }catch(e){toast(e.message||"تعذر تحميل التقرير")}
}
$("org-box").onclick=async e=>{
  const b=e.target.closest("[data-org-ag]");if(!b)return;
  const out=b.parentNode.querySelector('[data-org-out="'+b.dataset.orgAg+'"]');if(!out)return;
  if(out.innerHTML){out.innerHTML="";return}
  b.disabled=true;
  try{
    const d=await callApi("/admin/orgAgencies",{user:b.dataset.orgAg});
    out.innerHTML=`<div class="scroll"><table><thead><tr><th>الوكالة</th><th>الحالة</th><th>مضيفين</th><th>التارجت</th><th>باقي</th></tr></thead><tbody>${(d.agencies||[]).map(a=>`<tr><td>${esc(a.name||"—")} <span class="mut">${esc(a.specialId||a.uid)}</span></td><td>${a.active?"✅ مفتوحة":"🔒 مقفولة"}</td><td>${num(a.hosts)}</td><td>${num(a.month)} / ${num(a.need)}</td><td><b>${num(a.left)}</b></td></tr>`).join("")||'<tr><td colspan="5" class="mut">مفيش وكالات</td></tr>'}</tbody></table></div>`;
  }catch(err){toast(err.message||"تعذر التحميل")}
  b.disabled=false;
};

/* ===== إصلاح الـ IDs الناقصة ===== */
(function(){
  const out=m=>{$("fid-out").textContent=m};
  const fmt=d=>"إجمالي: "+(d.total!=null?d.total:d.fixed)+" — نسخ لـ publicProfiles: "+d.summary.copyToPublic+" • نسخ لـ users: "+d.summary.copyToUser+" • ID جديد: "+d.summary.assign;
  $("fid-prev").onclick=async()=>{try{out("جاري الفحص...");const d=await callApi("/admin/fillMissingIds",{dryRun:true});out(d.total?fmt(d):"✅ كل المستخدمين عندهم ID")}catch(e){out("❌ "+(e.message||e))}};
  $("fid-run").onclick=async()=>{try{if(!await rbAsk("تنفيذ إصلاح الـ IDs الناقصة لكل المستخدمين؟"))return;out("جاري التنفيذ...");const d=await callApi("/admin/fillMissingIds",{dryRun:false});out("✅ تم — "+fmt(d));toast("تم إصلاح "+d.fixed+" ID ✅")}catch(e){out("❌ "+(e.message||e))}};
})();
