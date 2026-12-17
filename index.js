{
const MAPS=[
 {name:'周邊遺跡群',mode:'陣地戰',desc:'佔領據點、擊倒敵人獲取戰術值。',c:'var(--m0)'},
 {name:'塵封秘岩',mode:'爭奪戰',desc:'佔領隨機啟動的亞拉戈石文獲取情報值。',c:'var(--m1)'},
 {name:'榮譽野',mode:'碎冰戰',desc:'破壞場上冰封的石文獲取情報值。',c:'var(--m2)'},
 {name:'昂薩哈凱爾',mode:'競爭戰',desc:'與隨機出現的「無垢的大地」簽訂契約獲取戰略值。',c:'var(--m3)'}
];
// kind: win = counts wins, play = counts matches, none = no estimate
const ACH=[
 {id:'sr_win',map:1,kind:'win',t:'塵封秘岩勝場',n:'秘岩戰役、英雄武勳',u:'勝',tiers:[[1,'野戰指揮官盔帽'],[10,'野戰指揮官筒靴'],[30,'野戰指揮官手套'],[50,'野戰指揮官工作褲'],[100,'野戰指揮官外套'],[300,'']],tip:'野戰指揮官套裝五件都來自這個系列。'},
 {id:'sr_tome',map:1,kind:'none',t:'塵封秘岩佔領石文',n:'解密塵封之謎',u:'塊',tiers:[[1,''],[30,''],[100,''],[300,'稱號「塵謎守護者」'],[500,'']]},
 {id:'fg_win',map:2,kind:'win',t:'榮譽野勝場',n:'榮譽之戰',u:'勝',tiers:[[1,''],[10,''],[30,''],[50,''],[100,'浮空系統'],[300,'稱號「榮譽騎士」']],tip:'100 勝可拿到坐騎「浮空系統」。'},
 {id:'oh_win',map:3,kind:'win',t:'昂薩哈凱爾勝場',n:'那達慕勇士',u:'勝',tiers:[[1,''],[10,''],[30,''],[50,''],[100,'建築7號'],[300,'稱號「百戰鍛鑄」']],tip:'100 勝可拿到坐騎「建築7號」。'},
 {id:'fl_win',map:-1,kind:'win',t:'紛爭前線勝場',n:'常在戰場',u:'勝',tiers:[[1,''],[10,''],[30,''],[50,''],[100,'護送系統'],[300,'稱號「先鋒」']],tip:'每日輪替的紛爭前線勝場，100 勝可拿到坐騎「護送系統」。'},
 {id:'gc_win',map:-1,kind:'win',t:'所屬軍團勝場',n:'',u:'勝',tiers:[[1,''],[30,''],[50,''],[100,'戰馬'],[300,'先驅者'],[1000,'']],tip:'黑渦團、雙蛇黨、不滅隊各自計算，切換軍團會分別記錄。100 勝可拿到該軍團的戰馬：黑渦戰馬、雙蛇戰馬、不滅戰馬；300 勝可拿到稱號：黑渦團「碧海先驅者」、雙蛇黨「密林先驅者」、不滅隊「黃沙先驅者」。'},
 {id:'bel',map:-1,kind:'win',t:'三軍合計勝場',n:'英雄凱旋、霸者凱旋',u:'勝',tiers:[[200,'騎乘系統'],[300,'']],tip:'200 勝可拿到坐騎「騎乘系統」。'},
 {id:'fl_join',map:-1,kind:'play',t:'參加場數',n:'紛爭不斷',u:'場',tiers:[[1,''],[30,''],[50,''],[100,''],[300,'稱號「前線先驅者」'],[1000,'']]},
 {id:'fl_kill',map:-1,kind:'none',t:'擊倒敵人',n:'戰果輝煌',u:'人',tiers:[[1,''],[100,''],[500,''],[1000,'稱號「主宰」'],[5000,'稱號「大慈大悲」']]}
];
const DAY=864e5,H=36e5,TZ=8*H,D0=Date.UTC(2026,11,17)/DAY,I0=2;
const idxOf=d=>(((I0+d-D0)%4)+4)%4, mapOf=d=>MAPS[idxOf(d)];
const $=id=>document.getElementById(id);
const WD='日一二三四五六';
const fmt=d=>{const t=new Date(d*DAY);return `${t.getUTCMonth()+1}/${t.getUTCDate()}`};
const fmtW=d=>`${fmt(d)}（${WD[new Date(d*DAY).getUTCDay()]}）`;
const num=n=>n.toLocaleString('en-US');
const curDay=()=>Math.floor((Date.now()+TZ+H)/DAY);

/* ---------- state ---------- */
const GCS=['黑渦團','雙蛇黨','不滅隊'];
const DEF={ach:{},perDay:5,rate:33,gc:'黑渦團',notes:['','','',''],s:{lv:1,exp:0,place:'1250',daily:true,end:'',target:30},filter:null};
let S=JSON.parse(JSON.stringify(DEF));
function fixGc(){if(S.gc==='恆輝隊')S.gc='不滅隊';if(!GCS.includes(S.gc))S.gc=GCS[0];if('gc_win' in S.ach){if(!(('gc_win:'+S.gc) in S.ach))S.ach['gc_win:'+S.gc]=S.ach.gc_win;delete S.ach.gc_win}}
const key=a=>a.id==='gc_win'?'gc_win:'+S.gc:a.id;
const merge=o=>{if(!o||typeof o!=='object')return;S={...S,...o,s:{...S.s,...(o.s||{})},ach:{...S.ach,...(o.ach||{})},notes:Array.isArray(o.notes)?o.notes.slice(0,4).concat(['','','','']).slice(0,4):S.notes}};
try{merge(JSON.parse(localStorage.getItem('ffpvp-state')||'null'))}catch(e){}
fixGc();
try{const f=localStorage.getItem('ffpvp-filter');if(f!==null&&MAPS[+f]&&S.filter===null)S.filter=+f}catch(e){}
let dbDoc=null,dirty=false,wt=null,writing=false,again=false;
const syncTxt=t=>$('sync').textContent=t;
function save(){
  dirty=true;
  try{localStorage.setItem('ffpvp-state',JSON.stringify(S))}catch(e){}
  if(!dbDoc)return;
  clearTimeout(wt);wt=setTimeout(push,800);
}
async function push(){
  if(writing){again=true;return}
  writing=true;syncTxt('儲存中…');
  try{await dbDoc.set(JSON.parse(JSON.stringify(S)));syncTxt('已存到你的帳號')}
  catch(e){syncTxt('無法存到帳號，暫存在這個瀏覽器')}
  writing=false;if(again){again=false;push()}
}

/* ---------- rotation, hero, calendar ---------- */
function tick(){
  const now=Date.now(),cur=curDay(),m=mapOf(cur);
  $('hero').style.setProperty('--now',m.c);
  document.title=`${m.mode}・${m.name}｜紛爭前線輪替`;
  {const b=$('nowMap');b.dataset.map=MAPS.indexOf(m);b.querySelector('img').src=`maps/${MAPS.indexOf(m)}.webp`;}$('nowName').textContent=m.name;$('nowMode').textContent=m.mode;$('nowDesc').textContent=m.desc;
  const left=Math.max(0,(cur+1)*DAY-TZ-H-now),p=n=>String(n).padStart(2,'0');
  $('count').textContent=`${p(Math.floor(left/H))}:${p(Math.floor(left%H/6e4))}:${p(Math.floor(left%6e4/1e3))}`;
  const nx=mapOf(cur+1);
  $('nextTxt').textContent=`${fmt(cur)} 23:00 換成 ${nx.mode}・${nx.name}`;
  if(tick.last!==cur){tick.last=cur;strip(cur);drawCal();headers();calcAll()}
}
function strip(cur){
  $('strip').innerHTML=Array.from({length:7},(_,i)=>{const d=cur+1+i,m=mapOf(d);
    return `<div class="day" style="--c:${m.c}"><small>${fmtW(d)}</small><b>${m.mode}</b><span>${m.name}</span></div>`}).join('');
}
let view=null;
function drawCal(){
  const todayD=Math.floor((Date.now()+TZ)/DAY);
  if(!view){const t=new Date(todayD*DAY);view={y:t.getUTCFullYear(),m:t.getUTCMonth()}}
  $('month').textContent=`${view.y} 年 ${view.m+1} 月`;
  const first=Date.UTC(view.y,view.m,1)/DAY,start=first-new Date(first*DAY).getUTCDay(),last=Date.UTC(view.y,view.m+1,1)/DAY;
  let h=[...WD].map(w=>`<div class="wd">${w}</div>`).join('');
  for(let d=start;d<start+Math.ceil((last-start)/7)*7;d++){
    const i=idxOf(d),m=MAPS[i];
    const cls=['cell',(d<first||d>=last)&&'out',d===todayD&&'today',S.filter!==null&&S.filter!==i&&'dim'].filter(Boolean).join(' ');
    h+=`<div class="${cls}" style="--c:${m.c}" title="${fmt(d-1)} 23:00 – ${fmt(d)} 23:00 ${m.mode}・${m.name}"><span class="d">${new Date(d*DAY).getUTCDate()}</span><span class="n"><span class="ln">${m.mode}</span><span class="sh">${m.mode.slice(0,2)}</span></span><span class="s">${m.name}</span></div>`;
  }
  $('grid').innerHTML=h;
  $('chips').innerHTML=MAPS.map((m,i)=>`<button class="chip" style="--c:${m.c}" data-i="${i}" aria-pressed="${S.filter===i}">${m.mode}・${m.name}</button>`).join('');
}

/* ---------- achievements ---------- */
const achHTML=a=>`<div class="ach" data-a="${a.id}">
  ${a.id==='gc_win'?`<div class="seg" role="group" aria-label="選擇軍團">${GCS.map(g=>`<button type="button" data-gc="${g}">${g}</button>`).join('')}</div>`:''}
  <div class="row"><b>${a.id==='gc_win'?'<span id="gcName"></span>勝場':a.t}<small class="an" ${a.id==='gc_win'?'id="gcAch"':''}>${a.n?'成就：'+a.n:''}</small></b><label>目前<input type="number" min="0" inputmode="numeric" id="a-${a.id}">${a.u}</label></div>
  <div class="meter"><i id="m-${a.id}"></i></div>
  <div class="tiers" id="t-${a.id}"></div>
  <p class="est" id="e-${a.id}"></p>
  ${a.tip?`<p class="none">${a.tip}</p>`:''}
</div>`;
$('cards').innerHTML=MAPS.map((m,i)=>{const list=ACH.filter(a=>a.map===i);
  return `<article class="mc" style="--c:${m.c}"><header><h3>${m.mode}・${m.name}</h3><span id="h-${i}"></span></header><div class="body">
  <button type="button" class="mapthumb" data-map="${i}" aria-label="放大${m.name}小地圖"><img src="maps/${i}.webp" alt="${m.name}小地圖" loading="lazy"><span>點一下放大</span></button>
  <a class="maprule" href="guide/#map-${i}">看完整玩法 →</a>
  ${list.length?list.map(achHTML).join(''):'<p class="none">這張圖沒有地圖限定的勝場成就，打這張圖的勝場會算進下方的一般成就。</p>'}
  <label class="nl">我的筆記<textarea id="n-${i}" maxlength="3000" placeholder="例如：開場先往哪裡走、適合帶的職業、要注意的時間點"></textarea></label>
  </div></article>`}).join('');
$('gcards').innerHTML=ACH.filter(a=>a.map===-1).map(a=>`<article class="mc" style="--c:var(--red)"><div class="body">${achHTML(a)}</div></article>`).join('');

function nthOccur(i,n){ // date of the n-th day (1-based) that map i is up, counting today
  let d=curDay(),k=0;
  for(;;d++){if(idxOf(d)===i&&++k>=n)return d}
}
function headers(){
  const cur=curDay();
  MAPS.forEach((m,i)=>{const d=nthOccur(i,1);$('h-'+i).textContent=d===cur?'今天開放':`下次 ${fmtW(d)}・${d-cur} 天後`});
}
const GC_TITLE={黑渦團:'碧海先驅者',雙蛇黨:'密林先驅者',不滅隊:'黃沙先驅者'};
const gcLabel=x=>x==='戰馬'?S.gc.slice(0,2)+'戰馬':x==='先驅者'?`稱號「${GC_TITLE[S.gc]}」`:x;
function calcAch(a){
  const v=Math.max(0,+S.ach[key(a)]||0);
  const nx=a.tiers.find(t=>v<t[0]),prev=[...a.tiers].reverse().find(t=>v>=t[0]);
  const lo=prev?prev[0]:0,hi=nx?nx[0]:lo;
  $('m-'+a.id).style.width=(nx?Math.min(100,(v-lo)/(hi-lo)*100):100)+'%';
  $('t-'+a.id).innerHTML=a.tiers.map(t=>`<span class="${v>=t[0]?'ok':t===nx?'nx':''}">${v>=t[0]?'✓ ':''}${num(t[0])}${t[1]?` <em>${gcLabel(t[1])}</em>`:''}</span>`).join('');
  const e=$('e-'+a.id);
  if(S.ach[key(a)]===''||S.ach[key(a)]==null){e.textContent='填入目前的數字，就會算出下一階還差多少和預估日期。';return}
  if(!nx){e.innerHTML='<strong>這個系列全部完成！</strong>';return}
  const r=nx[0]-v,label=nx[1]?`（${gcLabel(nx[1])}）`:'';
  let s=`下一階 ${num(nx[0])} ${a.u}${label}，還差 <strong>${num(r)}</strong> ${a.u}`;
  const per=Math.max(1,+S.perDay||1),rate=Math.min(100,Math.max(1,+S.rate||1))/100;
  if(a.kind!=='none'){
    const matches=a.kind==='win'?Math.ceil(r/rate):r,days=Math.ceil(matches/per);
    if(a.map>=0){const d=nthOccur(a.map,days);s+=`。約需 ${num(matches)} 場，再輪到 ${days} 次，預估 <strong>${fmtW(d)}</strong>`}
    else s+=`。約需 ${num(matches)} 場，每天打的話預估 <strong>${fmtW(curDay()+days-1)}</strong>`;
  }
  e.innerHTML=s;
}

/* ---------- series malmstones ---------- */
const STEP=[0,0,2000,2000,2000,2000,3000,3000,3000,3000,3000,4000,4000,4000,4000,4000,5500,5500,5500,5500,5500,7500,7500,7500,7500,7500,10000,10000,10000,10000,10000];
const CUM=[0,0];for(let l=2;l<=30;l++)CUM[l]=CUM[l-1]+STEP[l];
const totOf=(lv,exp)=>lv>30?CUM[30]+(lv-30)*20000+exp:CUM[lv]+exp;
const lvOf=t=>{if(t>=CUM[30])return 30+Math.floor((t-CUM[30])/20000);let l=1;while(l<30&&CUM[l+1]<=t)l++;return l};
function calcSeries(){
  const lv=Math.min(99,Math.max(1,Math.floor(+S.s.lv||1))),exp=Math.max(0,+S.s.exp||0);
  const tot=totOf(lv,exp),T=25;
  const avg=+S.s.place||1250,bonus=S.s.daily?1500:0,first=avg+bonus;
  $('sTot').textContent=num(tot);
  const step=lv>=30?20000:STEP[lv+1],need=Math.max(0,totOf(lv+1,0)-tot);
  $('sNext').textContent=num(need);
  $('sNextSub').textContent=`升到 ${lv+1} 級，約 ${Math.ceil(need/avg)} 場`;
  const r=Math.max(0,CUM[T]-tot);
  $('s30L').textContent=`到 ${T} 級還差`;
  const pct=Math.min(100,tot/CUM[25]*100);$('sBar').style.width=pct+'%';$('sPct').textContent=pct.toFixed(0)+'%';
  $('s30').textContent=num(r);
  $('s30Sub').textContent=r?`約 ${num(Math.ceil(r/avg))} 場紛爭前線`:'已達成';
  const cur=curDay(),end=S.s.end?Date.UTC(...S.s.end.split('-').map((x,i)=>i===1?x-1:+x))/DAY:null;
  const N=end===null?0:end-cur;
  let h='';
  if(!r)h=`<div class="goal"><b>已經到 ${T} 級了</b><p>這一季的賽季獎勵都拿完了。</p></div>`;
  else if(end===null)h=`<div class="goal"><b>填上賽季結束日，就能算出每天要打幾場</b><p>參考：每天只打 1 場${bonus?'每日挑戰':''}（每天約 ${num(first)} 經驗），要 ${Math.ceil(r/first)} 天到 ${T} 級。</p></div>`;
  else if(N<1)h=`<div class="goal"><b class="warn">賽季結束日已經過了或就是今天</b><p>請確認日期。</p></div>`;
  else{
    const D=Math.ceil(r/first);
    if(D<=N)h=`<div class="goal"><b>每天打 1 場就夠</b><p>到 ${fmt(end)} 前還有 ${N} 天。每天 1 場${bonus?'（當天第一場有每日挑戰加成）':''}，只要打 <strong>${D} 天</strong>就能到 ${T} 級，還可以休息 ${N-D} 天。</p></div>`;
    else{const k=Math.ceil((r/N-bonus)/avg);
      h=`<div class="goal"><b>每天要打 ${k} 場</b><p>到 ${fmt(end)} 前還有 ${N} 天，每天打 ${k} 場${bonus?'（含每日挑戰）':''}，總共約 ${num(k*N)} 場就能到 ${T} 級。${k>12?'<span class="warn">每天場數偏多，可以考慮把目標調低。</span>':''}</p></div>`}
    const reach=Math.min(25,lvOf(tot+N*first));
    if(D>N)h+=`<div class="goal"><b>如果每天只打 1 場</b><p>到賽季結束大約可以到 <strong>${reach} 級</strong>。</p></div>`;
  }
  $('goals').innerHTML=h;
}
function calcAll(){ACH.forEach(calcAch);calcSeries();$('gcName').textContent=S.gc;$('gcAch').textContent='成就：'+{黑渦團:'海都的凱旋',雙蛇黨:'森都的凱旋',不滅隊:'沙都的凱旋'}[S.gc];document.querySelectorAll('[data-gc]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.gc===S.gc))}

/* ---------- bind inputs ---------- */
function fill(){
  $('perDay').value=S.perDay;$('rate').value=S.rate;
  ACH.forEach(a=>$('a-'+a.id).value=S.ach[key(a)]??'');
  MAPS.forEach((m,i)=>$('n-'+i).value=S.notes[i]||'');
  $('sLv').value=S.s.lv;$('sExp').value=S.s.exp;$('sPlace').value=S.s.place;$('sDaily').checked=!!S.s.daily;$('sEnd').value=S.s.end||'';
}
document.addEventListener('input',e=>{
  const t=e.target,id=t.id;if(!id)return;
  if(id.startsWith('a-'))S.ach[key(ACH.find(a=>a.id===id.slice(2)))]=t.value===''?'':Math.max(0,Math.floor(+t.value));
  else if(id.startsWith('n-'))S.notes[+id.slice(2)]=t.value;
  else if(id==='perDay')S.perDay=t.value;
  else if(id==='rate')S.rate=t.value;
  else if(id==='sLv')S.s.lv=t.value;
  else if(id==='sExp')S.s.exp=t.value;
  else if(id==='sPlace')S.s.place=t.value;
  else if(id==='sDaily')S.s.daily=t.checked;
  else if(id==='sEnd')S.s.end=t.value;
  else return;
  if(!id.startsWith('n-'))calcAll();
  save();
});
document.addEventListener('change',e=>{if(['sPlace','sDaily','sEnd'].includes(e.target.id))e.target.dispatchEvent(new Event('input',{bubbles:true}))});
document.addEventListener('click',e=>{const b=e.target.closest('[data-gc]');if(!b)return;S.gc=b.dataset.gc;$('a-gc_win').value=S.ach[key({id:'gc_win'})]??'';calcAll();save()});
$('chips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const i=+b.dataset.i;S.filter=S.filter===i?null:i;drawCal();save()});
const move=n=>{const t=new Date(Date.UTC(view.y,view.m+n,1));view={y:t.getUTCFullYear(),m:t.getUTCMonth()};drawCal()};
$('prev').onclick=()=>move(-1);$('nextM').onclick=()=>move(1);$('today').onclick=()=>{view=null;drawCal()};
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select'))return;if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)});

/* ---------- boot ---------- */
const start=d=>{if(d&&d.S){merge(d.S);fixGc();dirty=!!d.dirty}fill();tick();setInterval(tick,1000)};
start(null);

syncTxt('進度和筆記存在這個瀏覽器');
// 小地圖放大
document.addEventListener('click',e=>{const b=e.target.closest('[data-map]');if(!b)return;const i=+b.dataset.map,m=MAPS[i];
  $('mapboxT').textContent=`${m.mode}・${m.name}`;$('mapboxI').src=`maps/${i}.webp`;$('mapboxI').alt=m.name+'小地圖';$('mapbox').showModal()});
$('mapboxX').addEventListener('click',()=>$('mapbox').close());
$('mapbox').addEventListener('click',e=>{if(e.target===$('mapbox'))$('mapbox').close()});
}
