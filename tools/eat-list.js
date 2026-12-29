/* Restaurant lists from official tourism data (tools/tourapi-data.json), used by build-regions.js.
   Shows a food-type filter, Korean and English. Places with no official English name get a
   romanised name (Revised Romanization, simple rules) and a plain English food type.
   Nothing is invented: no prices, ratings or opening hours. */
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// Food type from the KTO classification code (lclsSystm3)
const GROUPS=[
 ['korean','Korean','한식',c=>/^FD01/.test(c)],
 ['chinese','Chinese','중식',c=>/^FD0201/.test(c)],
 ['japanese','Japanese','일식',c=>/^FD0202/.test(c)],
 ['western','Western','양식',c=>/^FD0203/.test(c)],
 ['world','Other world food','기타 외국식',c=>/^FD020[4-9]/.test(c)],
 ['snack','Bakery & quick bites','빵·분식·간편식',c=>/^FD03/.test(c)],
 ['cafe','Cafés & tea','카페·찻집',c=>/^FD05/.test(c)],
 ['bar','Bars & pubs','주점',c=>/^FD04/.test(c)],
];
const group=c=>GROUPS.find(g=>g[3](c||''))||null;

// Hangul -> Latin (Revised Romanization, syllable by syllable with basic linking)
const I=['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
const V=['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
const F=['','k','k','k','n','n','n','t','l','k','m','l','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t'];
// final consonant spoken before a vowel (next syllable starts with ㅇ)
const FL=['','g','kk','gs','n','nj','nh','d','r','lg','lm','lb','ls','lt','lp','lh','m','b','bs','s','ss','ng','j','ch','k','t','p','h'];
function roman(str){
 const ch=[...String(str)],syl=ch.map(c=>{const n=c.charCodeAt(0)-0xAC00;return n>=0&&n<11172?[Math.floor(n/588),Math.floor(n%588/28),n%28]:null;});
 let r='';
 for(let i=0;i<ch.length;i++){const s=syl[i];if(!s){r+=ch[i];continue;}
  const p=syl[i-1],nx=syl[i+1];
  let ini=I[s[0]];
  if(p&&s[0]===11&&p[2]&&p[2]!==21)ini=FL[p[2]];          // linking: 음악 -> eumak
  else if(p&&s[0]===5&&(p[2]===8||p[2]===4))ini='l';                   // ㄹ+ㄹ -> ll
  let fin=F[s[2]];
  if(nx&&nx[0]===5&&s[2]===4)fin='l';                     // ㄴ+ㄹ -> ll (신라 -> Silla)
  if(nx&&nx[0]===11&&s[2]&&s[2]!==21)fin='';               // moved to next syllable
  r+=ini+V[s[1]]+fin;}
 return r.replace(/(^|[\s(\[\/·-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
}

/* list: [{ko,en,addr,addrEn,c,town,townKo}], opts: {id, GM, NV, near, nearKo, max}
   Returns '' when the list is empty. */
function eatBlock(list,o){
 if(!list.length)return '';
 const max=o.max||40,seen=new Set();
 const items=list.filter(x=>{const k=x.ko.replace(/\s/g,'');if(seen.has(k))return false;seen.add(k);return true;}).slice(0,max);
 const used=GROUPS.filter(g=>items.some(x=>group(x.c)===g));
 const li=x=>{const g=group(x.c),en=x.en||roman(x.ko),gEn=g?g[1]:'Restaurant',gKo=g?g[2]:'식당';
  const whereEn=x.town?esc(x.town):(x.addrEn?esc(x.addrEn):''),whereKo=x.townKo?esc(x.townKo):esc(x.addr||'');
  return `<li data-g="${g?g[0]:'other'}"><b><span class="xe">${esc(en)} <span class="ko">${esc(x.ko)}</span></span><span class="xk" lang="ko">${esc(x.ko)}</span></b><small><span class="xe">${gEn}${whereEn?' · '+whereEn:''}</span><span class="xk" lang="ko">${gKo}${whereKo?' · '+whereKo:''}</span></small><a href="${o.GM(x.ko+' '+(x.townKo||o.nearKo||''))}" rel="noopener" target="_blank" style="font-size:13px">Google Maps</a> · <a href="${o.NV(x.ko+' '+(x.townKo||o.nearKo||''))}" rel="noopener" target="_blank" style="font-size:13px"><span class="xe">Naver Map</span><span class="xk" lang="ko">네이버 지도</span></a></li>`;};
 const chips=used.length>1?`<div class="fg" role="group" aria-label="Food type"><button type="button" data-f="" aria-pressed="true"><span class="xe">All ${items.length}</span><span class="xk" lang="ko">전체 ${items.length}</span></button>${used.map(g=>`<button type="button" data-f="${g[0]}" aria-pressed="false"><span class="xe">${g[1]} ${items.filter(x=>group(x.c)===g).length}</span><span class="xk" lang="ko">${g[2]} ${items.filter(x=>group(x.c)===g).length}</span></button>`).join('')}</div>`:'';
 return `<div class="eatl" id="${o.id}">${chips}<ul class="l">${items.map(li).join('')}</ul>`+
  `<p class="ko" style="font-size:12px"><span class="xe">Names without an official English name are romanised from Korean. Check opening hours on Naver Map before you go.</span><span class="xk" lang="ko">공식 영문명이 없는 곳은 한글 이름을 로마자로 적었어요. 가기 전에 네이버 지도에서 영업시간을 확인하세요.</span></p></div>`;
}
const EATCSS='.fg{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px}.fg button{font:inherit;font-size:14px;padding:6px 12px;border-radius:999px;border:1px solid #c9cfe0;background:#fff;color:inherit;cursor:pointer}.fg button[aria-pressed=true]{background:#1b2a6b;color:#fff;border-color:#1b2a6b}.eatl li[hidden]{display:none}';
const EATJS='<script>document.querySelectorAll(".eatl").forEach(function(w){w.querySelectorAll(".fg button").forEach(function(b){b.onclick=function(){var f=b.dataset.f;w.querySelectorAll(".fg button").forEach(function(x){x.setAttribute("aria-pressed",x===b);});w.querySelectorAll("li[data-g]").forEach(function(li){li.hidden=!!f&&li.dataset.g!==f;});};});});</script>';
module.exports={eatBlock,roman,group,GROUPS,EATCSS,EATJS};
