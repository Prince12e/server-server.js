(function(){
var B=window.RV_BRIDGE,S,off=0,on=false,el,T=[],chip=50000,last={},auto={},busy={},done=0,lift=0,ac,mute=false;
var $=function(i){return document.getElementById("cr-"+i)};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return "&#"+c.charCodeAt(0)+";"})};
var fm=function(n){return n>=1e6?+(n/1e6).toFixed(2)+"M":n>=1e3?+(n/1e3).toFixed(1)+"K":String(n)};
var col=function(x){return x>=20?"#ffc933":x>=10?"#b18cff":x>=2?"#35e0a1":"#38b6ff"};
var pill=function(x){return '<b class="p" style="color:'+col(x)+'">'+x.toFixed(2)+'</b>'};
function snd(f,t,d,to){if(mute||!ac)return;var o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=t;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+d);g.gain.setValueAtTime(.12,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(n+d)}
var CSS="#cr{position:fixed;inset:18% 0 0;z-index:99999;background:radial-gradient(circle at 50% 0,#1b2a55,#0b0f1e 70%);color:#fff;border-radius:20px 20px 0 0;display:flex;flex-direction:column;direction:rtl;font-family:inherit}#cr button,#cr input{font:inherit;color:#fff;background:#26304f;border:0;border-radius:10px;padding:7px 9px}#cr .row{display:flex;gap:6px;align-items:center;padding:5px 8px;justify-content:space-between}#cr-sky{flex:1;position:relative;overflow:hidden;min-height:150px}#cr-rk{position:absolute;left:50%;width:70px;transform:translateX(-50%)}#cr-bm{position:absolute;left:50%;top:50%;width:80%;transform:translate(-50%,-50%);display:none;animation:crb .5s}@keyframes crb{from{width:10%}}#cr-x{position:absolute;right:12px;top:40%;font:900 34px sans-serif;text-shadow:0 2px 8px #000}#cr-pl{position:absolute;left:6px;top:4px;font-size:11px;max-height:95%;overflow:hidden}#cr .p{display:inline-block;border:1px solid;border-radius:9px;padding:1px 7px;margin:2px;font-size:12px}#cr-his{overflow-x:auto;white-space:nowrap;padding:3px 8px;min-height:28px}#cr .slot button{flex:1;background:#e8a317;font-weight:900}#cr .slot input{width:58px}#cr .on{background:#1faa6a!important}#cr-pop{position:absolute;inset:10% 4% 4%;background:#1a2038;border-radius:16px;overflow:auto;padding:10px;display:none;text-align:center}#cr table{width:100%;font-size:12px}";
function build(){
 var st=document.createElement("style");st.textContent=CSS;document.head.appendChild(st);
 el=document.createElement("div");el.id="cr";
 var slot=function(i){return '<div class="row slot"><button id="cr-go'+i+'">رهان</button><button id="cr-ab'+i+'">AUTO BET</button><label>AUTO ESC <input id="cr-es'+i+'" type="number" step="0.1" min="1.02" placeholder="2.00"></label></div>'};
 el.innerHTML='<div class="row"><button id="cr-close">✕</button><button id="cr-help">؟</button><button id="cr-stats">📊</button><button id="cr-cup">🏆</button><button id="cr-mute">🔊</button><span id="cr-rd"></span><b>🪙 <span id="cr-bal"></span></b></div><div id="cr-sky"><div id="cr-pl"></div><img id="cr-rk" src="./games/crash-rocket.webp" alt=""><img id="cr-bm" src="./games/crash-boom.webp" alt=""><div id="cr-x"></div></div><div id="cr-his"></div><div class="row">'+[10000,50000,100000,1000000].map(function(c){return '<button data-c="'+c+'">'+fm(c)+'</button>'}).join("")+'</div>'+slot(0)+slot(1)+'<div id="cr-pop"></div>';
 document.body.appendChild(el);
 el.onclick=function(e){var c=e.target.getAttribute("data-c"),r=e.target.getAttribute("data-r");if(c){chip=+c;chips()}if(r)cup(r);if(e.target.id==="cr-px")$("pop").style.display="none"};
 $("close").onclick=function(){on=false;auto={};T.forEach(clearInterval);el.style.display="none"};
 $("mute").onclick=function(){mute=!mute;this.textContent=mute?"🔇":"🔊"};
 $("help").onclick=function(){pop("تعليمات","<p>راهن قبل الإقلاع، واسحب قبل انفجار الصاروخ. ربحك = الرهان × المعامل.</p><p>أقل سحب 1.02x وأقصى معامل 1000x. العائد المتوقع للاعب 96%.</p><p>لو خرجت من غير AUTO ESC ولم تسحب، تخسر الرهان. تأخر الإنترنت قد يُفشل السحب.</p>")};
 $("stats").onclick=stats;$("cup").onclick=function(){cup("day")};
 [0,1].forEach(function(i){$("go"+i).onclick=function(){act(i)};$("ab"+i).onclick=function(){auto[i]=!auto[i];this.classList.toggle("on",auto[i]);if(auto[i])last[i]=chip}});
 chips();
}
function chips(){[].forEach.call(el.querySelectorAll("[data-c]"),function(b){b.classList.toggle("on",+b.getAttribute("data-c")===chip)})}
function pop(t,h){var p=$("pop");p.innerHTML='<button id="cr-px">✕</button><h3>'+t+'</h3>'+h;p.style.display="block"}
function stats(){var h=(S&&S.history)||[],N=[10,20,30,50,100];pop("نقطة الانفجار",'<div>'+h.slice(0,50).map(pill).join("")+'</div><table><tr><th>الارتفاع</th>'+N.map(function(n){return '<th>آخر '+n+'</th>'}).join("")+'</tr>'+[1,2,3,4,5,10].map(function(x){return '<tr><td dir="ltr">&gt;'+x+'x</td>'+N.map(function(n){return '<td>'+h.slice(0,n).filter(function(v){return v>x}).length+'</td>'}).join("")+'</tr>'}).join("")+'</table>')}
function cup(r){B.api("crash/leaderboard",{range:r}).then(function(d){pop("لوحة الصدارة",'<button data-r="day">يومي</button> <button data-r="week">أسبوعي</button>'+((d.list||[]).map(function(u,i){return '<div class="row"><b>'+(["🥇","🥈","🥉"][i]||i+1)+'</b>'+(/^https?:/.test(u.photo)?'<img width="30" height="30" style="border-radius:50%" src="'+esc(u.photo)+'">':'👤')+'<span>'+esc(u.name)+'</span><b>🪙 '+fm(u.win)+'</b></div>'}).join("")||"<p>لا يوجد فائزون بعد</p>"))})}
function mine(i){return S&&S.players.filter(function(p){return p.me&&p.slot===(i?"b":"a")})[0]}
function mult(){return Math.floor(Math.exp(.1*Math.max(0,Date.now()+off-S.betEnd)/1000)*100)/100}
function send(path,body,i){busy[i]=true;B.api(path,body).then(function(r){if(!r.ok){B.toast(r.error||"تعذر التنفيذ")}else if(r.win){B.toast("🎉 ربحت "+fm(r.win));snd(500,"triangle",.4,1500)}poll()}).catch(function(){B.toast("تعذر الاتصال")}).then(function(){busy[i]=false})}
function act(i){if(!S||busy[i])return;var b=mine(i),fly=Date.now()+off>S.betEnd;if(b&&fly&&!b.out&&!S.point)return send("crash/cashout",{id:S.id,slot:i},i);if(!b&&!fly){last[i]=chip;send("crash/bet",{slot:i,amount:chip,auto:+$("es"+i).value},i)}}
function poll(){B.api("crash/state",{}).then(function(r){if(!on||!r.ok||(S&&r.now<S.now))return;S=r;off=r.now-Date.now();
 if(B.setWallet)B.setWallet(r.balance,r.senderBonusBalance);else B.setCoins(r.balance);
 $("bal").textContent=(r.balance+(r.senderBonusBalance||0)).toLocaleString("en-US");$("rd").textContent="جولة: "+r.id;
 $("his").innerHTML=r.history.slice(0,12).map(function(v,i){return (i?"":"<small>NEW</small>")+pill(v)}).join("");
 [0,1].forEach(function(i){if(auto[i]&&!busy[i]&&!mine(i)&&r.betEnd-(Date.now()+off)>1000)send("crash/bet",{slot:i,amount:last[i],auto:+$("es"+i).value},i)})}).catch(function(){})}
function tick(){if(!S)return;var left=S.betEnd-Date.now()-off,boom=!!S.point,m=boom?S.point:mult(),fly=left<=0;
 if(fly&&!boom&&lift!==S.id){lift=S.id;snd(80,"sawtooth",1.5,400)}
 if(boom&&done!==S.id){done=S.id;snd(200,"square",.9,30)}
 $("bm").style.display=boom?"block":"none";$("rk").style.display=boom?"none":"block";
 $("rk").style.bottom=(fly?Math.min(55,Math.log(m)*45):0)+"%";
 $("x").style.color=boom?"#ff5252":"#ffd23f";$("x").textContent=fly?m.toFixed(2)+"x":Math.ceil(left/1000)+"s";
 $("pl").innerHTML=S.players.slice().sort(function(a,b){return b.amt-a.amt}).slice(0,10).map(function(p){var w=p.out?'<b style="color:#35e0a1">+'+fm(Math.floor(p.amt*p.out))+' @'+p.out+'x</b>':boom?'<b style="color:#ff5252">خسر</b>':fly?fm(Math.floor(p.amt*m)):"";return '<div>'+esc(p.name)+' · '+fm(p.amt)+' '+w+'</div>'}).join("");
 [0,1].forEach(function(i){var b=mine(i),g=$("go"+i);g.textContent=b?(b.out?"✅ +"+fm(Math.floor(b.amt*b.out)):boom?"خسرت":fly?"اسحب "+fm(Math.floor(b.amt*m)):"تم الرهان "+fm(b.amt)):fly?"انتظر الجولة":"رهان "+fm(chip);g.classList.toggle("on",!!b&&fly&&!boom&&!b.out)})}
window.openRocketCrash=function(){if(B.isGuest&&B.isGuest())return B.toast("سجّل الدخول أولاً للعب");if(on)return;if(!el)build();el.style.display="flex";on=true;S=null;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)()}catch(e){}poll();T=[setInterval(poll,1000),setInterval(tick,80)]};
})();
