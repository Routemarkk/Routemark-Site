/* Builds static, crawlable region guide pages (/<region>/index.html) from the data in index.html.
   Run from the repo root:  node tools/build-regions.js
   Needs Playwright (headless Chromium) to read the data exactly as the site defines it. */
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),SITE='https://routemark.kr';
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const hook='\nwindow.__DF=()=>({R,SPOTS,STAY,SD,SK,META,T,PROJ,SIG,GOVD,GOVID,GOVTOUR,order,REG,SPOTSIG,I18N,SDKO,MKO,STAYKO,PROJKO,PROJKO2,XKO,GL,ST,KT});\n';
const at=src.indexOf('\nconst order=');const end=src.indexOf('\n',at+1);
if(at<0)throw new Error('order not found');
const patched=src.slice(0,end)+hook+src.slice(end);
const money=(src.match(/<script id="rm-money">[\s\S]*?<\/script>/)||[''])[0];
const form=(src.match(/https:\/\/docs\.google\.com\/forms\/[^"'\s<]+/)||[''])[0];
const icon=(src.match(/<link rel="icon"[^>]*>/)||[''])[0];
const SHORTS={};{const m=src.match(/const SHORTS=window\.RM_SHORTS=\{([\s\S]*?)\};/);if(m)for(const x of m[1].matchAll(/"([a-z-]+)":"(https:\/\/www\.youtube\.com\/shorts\/[A-Za-z0-9_-]+)"/g))SHORTS[x[1]]=x[2];}
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=encodeURIComponent;
const PHOTOS=(()=>{const m=src.match(/window\.RM_PHOTOS=(\{.*?\});/);return m?JSON.parse(m[1]):{};})();
const FEST=require('./festivals-data.js');
const FD=require('./festival-details.js');
const TD=Object.assign({},require('./town-details-1.js'),require('./town-details-2.js'),require('./town-details-3.js'));
// Official tourism data (tools/tourapi-import.js). Optional: pages build without it.
const {eatBlock,EATCSS,EATJS,roman}=require('./eat-list.js');
const {autoDetails,skippedTowns,notMed}=require('./town-auto.js');
const SIGHTPH=(()=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,'sight-photos.json'),'utf8'));}catch(e){return {};}})();
const TA=(()=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,'tourapi-data.json'),'utf8')).towns||{};}catch(e){return {};}})();
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const festSearch=f=>'https://www.google.com/search?q='+enc(f.ko+' 2027');
const KOS={gyeonggi:'경기',gangwon:'강원','north-chungcheong':'충북','south-chungcheong':'충남','north-jeolla':'전북','south-jeolla':'전남','north-gyeongsang':'경북','south-gyeongsang':'경남',jeju:'제주',seoul:'서울',busan:'부산',daegu:'대구',incheon:'인천',gwangju:'광주',daejeon:'대전',ulsan:'울산',sejong:'세종','ulleung-dokdo':'울릉·독도'};
const TOWNKO={'Ulju':'울주','Hwacheon':'화천','Taebaek':'태백','Pyeongchang':'평창','Gwangyang':'광양','Gurye':'구례','Changwon (Jinhae)':'창원 진해','Jindo':'진도','Yeouido':'여의도','Seogwipo':'서귀포','Jeonju':'전주','Hampyeong':'함평','Damyang':'담양','Boseong':'보성','Jongno':'종로','Namwon':'남원','Haeundae':'해운대','Chuncheon':'춘천','Gokseong':'곡성','Pohang':'포항','Gangneung':'강릉','Daegu':'대구','Boryeong':'보령','Songdo':'송도','Tongyeong':'통영','Daejeon':'대전','Muju':'무주','Andong':'안동','Gongju':'공주','Cheongju':'청주','Jinju':'진주','Suwon':'수원','Gapyeong':'가평','Gimje':'김제','Gwangju':'광주','Boeun':'보은','Jeju City':'제주시','Gwangalli':'광안리'};
// bilingual text: English shows unless <html lang="ko"> (only /festivals/ switches; region pages stay English)
const BI=(en,ko)=>`<span class="xe">${en}</span><span class="xk" lang="ko">${ko}</span>`;
const FEAT={daegu:['/daegu/markets/','Daegu traditional markets, area by area','대구 전통시장 구역별 안내'],gokseong:['/gokseong/','Gokseong by area: station, river and what’s coming','곡성 구역별 안내: 역 주변·섬진강·새로 생기는 곳'],'seomun-market':0,'pyeonghwa-market':0,yangnyeongsi:0};
FEAT['seomun-market']=FEAT['pyeonghwa-market']=FEAT.yangnyeongsi=FEAT.daegu;
const FEATBOX=k=>FEAT[k]?`<section><p><a class="btn" style="background:var(--card)" href="${FEAT[k][0]}">${BI(FEAT[k][1],FEAT[k][2])} →</a></p></section>\n`:'';
const BICSS='html:not([lang=ko]) .xk,html[lang=ko] .xe{display:none}';
// EN / 한국어 switch shared by region pages and /festivals/. English is the default; ?lang= or the homepage choice (rm-lang) picks Korean.
const LT='<div class="lt" role="group" aria-label="Language"><button type="button" data-set="en" aria-pressed="true">EN</button><button type="button" data-set="ko" aria-pressed="false">한국어</button></div>';
const LTCSS='.hero{position:relative}.lt{display:flex;gap:4px;align-items:center}.lt button{font:inherit;font-size:14px;font-weight:700;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;border-radius:999px;padding:6px 12px;cursor:pointer;white-space:nowrap}.lt button[aria-pressed=true]{background:#fff;color:#081243}.hdr-r{display:flex;gap:8px;align-items:center}.hdr-r .btn{white-space:nowrap;margin:0}@media(max-width:520px){.hdr-r .btn{display:none}}';
const langJS=koTitle=>`<script>(function(){var T={en:document.title,ko:${JSON.stringify(koTitle).replace(/</g,'\\u003c')}};function setLang(l){document.documentElement.lang=l;document.title=T[l];document.querySelectorAll('[data-set]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.set===l);});}document.querySelectorAll('[data-set]').forEach(function(b){b.onclick=function(){try{localStorage.setItem('rm-lang',b.dataset.set);}catch(e){}setLang(b.dataset.set);/* booking buttons added by the rm-money script are labelled at load, so reload to relabel them */location.replace(location.pathname+'?lang='+b.dataset.set+location.hash);};});var l=(location.search.match(/[?&]lang=(ko|en)/)||[])[1];if(!l){try{l=localStorage.getItem('rm-lang');}catch(e){}}setLang(l==='ko'?'ko':'en');})();</script>`;
// Korean for restaurant locations that are not a listed town (region pages, Korean mode)
const LOCKO={"Andong Old Market": "안동구시장", "Beopseongpo, Yeonggwang": "영광 법성포", "Byeongcheon, Cheonan": "천안 병천", "Cheongdam": "청담", "Chinatown, Choryang": "초량 차이나타운", "Choryang": "초량", "Daecheon Port, Boryeong": "보령 대천항", "Daeheung-dong": "대흥동", "Dalmaji-gil": "달맞이길", "Dodong": "도동", "Dong-gu": "동구", "Dongdaemun": "동대문", "Dongmun-gil": "동문길", "Dongseong-ro": "동성로", "Dunsan-dong": "둔산동", "Euljiro": "을지로", "Eurwangni, Yeongjong": "영종도 을왕리", "Gaegun-myeon, Yangpyeong": "양평 개군면", "Gaeksa-gil": "객사길", "Ganggu Port, Yeongdeok": "영덕 강구항", "Gangneung Chodang": "강릉 초당", "Gwangalli (Millak)": "광안리(민락)", "Gwangju": "경기 광주", "Gyochon, Gyeongju": "경주 교촌", "Hanok Village": "한옥마을", "Jeju City noodle street": "제주시 국수거리", "Jeon-dong": "전동", "Jinju Central Market": "진주중앙시장", "Jonggak": "종각", "Jung-gu": "중구", "Jungang-dong": "중앙동", "Jungheung-dong": "중흥동", "Masan, Changwon": "창원 마산", "Munsan, Paju": "파주 문산", "Myeongdong": "명동", "Nam-gu": "남구", "Nambu Market": "남부시장", "Namdaemun Market": "남대문시장", "Nampo-dong": "남포동", "Near Daejeon Station": "대전역 근처", "Nohyeong-dong": "노형동", "Pohang Jukdo Market": "포항 죽도시장", "Punggi, Yeongju": "영주 풍기", "Samdo-dong": "삼도동", "Samnam": "삼남", "Samseong-dong": "삼성동", "Seochon": "서촌", "Seoho Market, Tongyeong": "통영 서호시장", "Seonhwa-dong": "선화동", "Seonsu Port, Ganghwa": "강화 선수포구", "Sinpo Market": "신포시장", "Sinpo-dong": "신포동", "Sinsa": "신사", "Sokcho Abai Village": "속초 아바이마을", "Songjeong-dong": "송정동", "Sunheung, Yeongju": "영주 순흥", "Suseong": "수성", "Suwon chicken street": "수원 통닭거리", "Yeon-dong": "연동", "Yeongdo": "영도", "Yeonnam-dong, Hongdae": "홍대 연남동", "Yeonseo": "연서", "Yongdu-dong": "용두동", "Yu-dong duck street": "유동 오리거리"};
const popKo=v=>{const m=/^([\d.]+) million$/.exec(v||'');return m?Math.round(+m[1]*100).toLocaleString('en-US')+'만 명':v;};
// Hides festivals whose dates have passed (Korea time) and shows the "ended" note on festival pages, so static pages stay right between rebuilds
const PASTJS=`<script>(function(){var t=new Date(Date.now()+324e5).toISOString().slice(0,10);document.querySelectorAll('li[data-e]').forEach(function(li){if(li.dataset.e<t){li.hidden=true;li.dataset.past='1';}});document.querySelectorAll('[data-fe]').forEach(function(m){if(m.dataset.fe<t)m.hidden=false;});var fs=document.getElementById('festivals');if(fs&&!fs.querySelector('li:not([hidden])'))fs.hidden=true;})();</script>`;
// ended festivals (KST) are hidden in the HTML at build time too, so crawlers and no-JS readers don't see them as upcoming; PASTJS hides the ones that end between builds
const TODAY_KST=new Date(Date.now()+324e5).toISOString().slice(0,10);
const festLi=(f,withRegion)=>`<li${f.e?` data-e="${f.e}"`:''}${f.e&&f.e<TODAY_KST?' data-past="1" hidden':''}><b>${BI(esc(f.en)+` <span class="ko">${esc(f.ko)}</span>`,esc(f.ko))}</b><small>${f.status==='confirmed'?BI('<span class="ok">2027 dates confirmed</span>','<span class="ok">2027 날짜 확정</span>'):BI('<span class="tba">Expected</span>','<span class="tba">예상</span>')} ${BI(esc(f.when),esc(f.whenKo||f.when))} · ${BI(esc(f.town),esc(TOWNKO[f.town]||f.town))}${withRegion?` · <a href="/${f.r}/">${BI(esc(withRegion),esc(KOS[f.r]||withRegion))}</a>`:''}</small><p>${BI(esc(f.d),esc(f.dKo||f.d))}</p><p class="fl">${FD[f.ko]?`<a href="/festivals/${FD[f.ko].slug}/"><b>${BI('Full guide: what to do, getting there, tips','상세 안내: 즐길 거리, 가는 법, 팁')} →</b></a> · `:''}${f.src?`<a href="${esc(f.src)}" rel="noopener" target="_blank">${f.status==='confirmed'?BI('Date source','날짜 출처'):BI('Source','출처')} ↗</a> · `:''}<a href="${festSearch(f)}" rel="noopener" target="_blank">${BI('Check latest dates','최신 날짜 확인')} ↗</a></p></li>`;
(async()=>{
 // Sitemap lastmod = the day the page file last changed: today if it differs from the last commit, else that commit's date (Google trusts lastmod only when it is accurate)
 const {execFileSync}=require('child_process');
 const lastmod=(f,today)=>{try{const g=a=>execFileSync('git',a,{cwd:ROOT,encoding:'utf8'}).trim();if(g(['status','--porcelain','--',f]))return today;return g(['log','-1','--format=%cs','--',f])||today;}catch(e){return today;}};
 const tmp=path.join(require('os').tmpdir(),'rm-build-'+process.pid+'.html');fs.writeFileSync(tmp,patched);
 const b=await chromium.launch();const p=await b.newPage();
 await p.route(/^https?:/,r=>r.abort());
 await p.goto('file://'+tmp);await p.waitForFunction(()=>window.__DF&&document.readyState==='complete');
 const D=await p.evaluate(()=>JSON.parse(JSON.stringify(window.__DF())));
 await b.close();fs.unlinkSync(tmp);
 const {R,SPOTS,STAY,SD,SK,META,T,PROJ,SIG,GOVD,GOVID,GOVTOUR,order,REG,SPOTSIG,I18N,SDKO,MKO,STAYKO,PROJKO,PROJKO2,XKO,GL,ST}=D;
 for(const k of ['REG','SPOTSIG','I18N','SDKO','MKO','STAYKO','PROJKO','XKO','GL','ST'])if(!D[k])throw new Error('missing '+k);
 const GLK=GL.ko||GL.en;
 // Auto guide pages from official data for map towns with no hand-written guide (tools/town-auto.js)
 Object.assign(TD,autoDetails(t=>((SPOTSIG.ko&&SPOTSIG.ko[t.r])||[])[t.i],r=>r==='north-jeolla'?'Jeonbuk':R[r].en,r=>((REG[r]&&REG[r].ko)||[])[0]||R[r].ko));
 const name=id=>id==='north-jeolla'?'Jeonbuk':R[id].en;
 const KL=q=>'https://www.klook.com/search/result/?query='+enc(q);
 const BK=q=>'https://www.booking.com/searchresults.html?ss='+enc(q);
 /* Booking free-text search for an area or town: one place name ("Jongno & Bukchon" -> "Jongno"), the city for neighborhoods in big cities and Jeju, then the country */
 const CITYQ={seoul:'Seoul',busan:'Busan',daegu:'Daegu',incheon:'Incheon',gwangju:'Gwangju',daejeon:'Daejeon',ulsan:'Ulsan',jeju:'Jeju'};
 const stayQ=(nm,id)=>{const a=nm.split(' & ')[0],c=CITYQ[id];return a+', '+(c&&c!==a?c+', ':'')+'South Korea';};
 const NV=q=>'https://map.naver.com/p/search/'+enc(q);
 const GM=q=>'https://www.google.com/maps/search/?api=1&query='+enc(q);
 const ck=id=>R[id].ko;
 /* map search for a restaurant: its town ("Byeongcheon, Cheonan" -> 병천) when the town is on the map, else the region */
 const eatQ=(e,id)=>{const f=String(e[2]||'').split(',')[0].trim(),t=(SPOTS[id]||[]).find(x=>x[0]===f);return e[1]+' '+(t?t[1]:ck(id));};
 const pages=[];
 for(const id of order){const r=R[id],n=name(id),g=GOVD[(GOVID&&GOVID[id])||id];
  const q=r.q+', South Korea';
  const title=`${n} travel guide: what to eat, see & where to stay | Routemark Korea`;
  const desc=(r.why||'').slice(0,155).replace(/\s+\S*$/,'')+'…';
  const ktx=id==='jeju'?['Flights to Jeju','https://www.google.com/travel/flights?q=Flights%20to%20Jeju','제주 항공편']:id==='ulleung-dokdo'?['Ferry info','https://www.ulleungdo.go.kr','여객선 안내']:['Book KTX (Korail)','https://www.letskorail.com/ebizbf/EbizbfForeign_pr16100.do?gubun=1','KTX 예매 (코레일)'];
  const RK=(REG[id]&&REG[id].ko)||[],nk=RK[0]||r.ko,TK=(I18N.ko&&I18N.ko.T)||{},SG=(SPOTSIG.ko&&SPOTSIG.ko[id])||[];
  const townKo=x=>{const t=(SPOTS[id]||[]).find(s=>s[0]===x);return t?t[1]:(x==='Gwangju'&&id==='gwangju'?'광주':LOCKO[x]||x);};
  const sights=(r.see||[]).map(s=>`<li><b>${BI(esc(s)+(SK[s]?` <span class="ko">${esc(SK[s])}</span>`:''),esc(SK[s]||s))}</b>${SD[s]?`<p>${BI(esc(SD[s]),esc(SDKO[s]||SD[s]))}</p>`:''}</li>`).join('');
  const towns=(SPOTS[id]||[]).map((s,i)=>`<li><b>${(t=>t?`<a href="/${id}/${t.slug}/">`:'')(TD[s[0]]&&TD[s[0]].r===id&&TD[s[0]])}${BI(esc(s[0])+` <span class="ko">${esc(s[1])}</span>`,esc(s[1]))}${TD[s[0]]&&TD[s[0]].r===id?` →</a>`:''}</b><p>${BI(esc(s[2]),esc(SG[i]||s[2]))}</p></li>`).join('');
  const eat=(r.eat||[]).map(e=>{const m=META[e[1]]||[];return `<li><a href="${GM(eatQ(e,id))}" rel="noopener" target="_blank"><b>${BI(esc(e[0]),esc(e[1]))}</b></a>${BI(` <span class="ko">${esc(e[1])}</span>`,'')}<small>${BI(esc(e[2])+(m[0]&&T[m[0]]?' · '+esc(T[m[0]]):''),esc(townKo(e[2]))+(m[0]&&(TK[m[0]]||T[m[0]])?' · '+esc(TK[m[0]]||T[m[0]]):''))}</small><p>${BI(esc(m[1]||e[3]||''),esc(MKO[e[1]]||m[1]||e[3]||''))}</p><a href="${NV(eatQ(e,id))}" rel="noopener" target="_blank" style="font-size:13px">${BI('Naver Map','네이버 지도')}</a></li>`;}).join('');
  // Restaurants across the region from official tourism data, taking turns town by town for variety
  const rl=(SPOTS[id]||[]).map(s=>((TA[id+'|'+s[0]]||{}).eat||[]).map(x=>Object.assign({},x,{town:s[0],townKo:s[1]})));const rmix=[];
  for(let i=0;rl.some(a=>a[i]);i++)for(const a of rl)if(a[i])rmix.push(a[i]);
  const regionEat=eatBlock(rmix,{id:'eat-'+id,GM,NV,nearKo:ck(id),max:80});
  const stays=(STAY[id]||[]).map(a=>{const k=STAYKO[a[0]]||[a[0],a[1]];return `<li><a href="${BK(stayQ(a[0],id))}" rel="noopener sponsored" target="_blank"><b>${BI(esc(a[0]),esc(k[0]))}</b><span>${BI(esc(a[1]),esc(k[1]))}</span><i>${BI('Find hotels','숙소 찾기')} ↗</i></a></li>`;}).join('');
  const proj=(PROJ[id]||[]).map(x=>{const k=PROJKO[x[0]];const tx=(i,v)=>k?(PROJKO2[v]||k[i]):v;return `<li><b>${BI(esc(x[0]),esc(k?k[0]:x[0]))}</b><small>${BI(esc(x[1])+' · '+esc(x[3]),esc(tx(1,x[1]))+' · '+esc(tx(3,x[3])))}</small><p>${BI(esc(x[2]),esc(tx(2,x[2])))}</p></li>`;}).join('');
  const fest=FEST.list.filter(f=>f.r===id).sort((a,b)=>a.m-b.m).map(f=>festLi(f)).join('');
  const others=order.filter(o=>o!==id).map(o=>`<a href="/${o}/">${BI(esc(name(o)),KOS[o]||esc(name(o)))}</a>`).join('');
  const ld=[{"@context":"https://schema.org","@type":"TouristDestination","name":n+', South Korea',"alternateName":r.ko,"description":r.why,"url":`${SITE}/${id}/`,"touristType":["Food lovers","Culture","Sightseeing"],"includesAttraction":(r.see||[]).slice(0,8).map(s=>({"@type":"TouristAttraction","name":s}))},
   {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Korea","item":SITE+'/'},{"@type":"ListItem","position":2,"name":n,"item":`${SITE}/${id}/`}]}];
  const html=`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}/${id}/">
<meta property="og:title" content="${esc(n)} travel guide · Routemark Korea">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${SITE}/${id}/">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/og.png">
<meta name="theme-color" content="#081243">
${icon}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap"></noscript>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>
<style>${BICSS}${LTCSS}${EATCSS}
:root{--ink:#0f1630;--mute:#5d6680;--line:#e4e8f2;--card:#f3f5fb;--blue:#1F3FD1;--red:#D63E28;color-scheme:light}
*{box-sizing:border-box}body{margin:0;font:16px/1.6 Inter,"Noto Sans KR",system-ui,sans-serif;color:var(--ink);background:#eef1f8}
a{color:var(--blue)}
header{background:#081243;color:#fff}header .w{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px}
.logo{font:700 22px "Inter Tight",sans-serif;color:#fff;text-decoration:none}.logo span{background:var(--red);font-size:12px;padding:3px 8px;border-radius:999px;margin-left:6px;vertical-align:middle}
.w{max-width:920px;margin:0 auto;padding:0 20px}
.hero{background:linear-gradient(140deg,#ff6b4a 0%,#D63E28 38%,#7d1f6e 75%,#1F3FD1 120%);color:#fff;padding:40px 0 48px}
.crumb{font-size:14px;color:#ffe7df}.crumb a{color:#fff}
h1{font:700 clamp(40px,7vw,64px)/1.05 "Inter Tight",sans-serif;letter-spacing:-.04em;margin:10px 0 6px}h1 .ko{font-size:.45em;font-weight:600;color:#ffe0d6;margin-left:8px}
.sig{display:inline-block;background:rgba(255,255,255,.18);padding:4px 12px;border-radius:999px;font-weight:600;font-size:14px}
.hero p{max-width:640px;font-size:18px;color:#fff1ec}
.btn{display:inline-block;padding:11px 18px;border-radius:999px;font-weight:600;text-decoration:none;margin:6px 8px 0 0}
.b1{background:#fff;color:var(--red)}.b2{background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.5)}
main{padding:24px 0 40px}
section{background:#fff;border:1px solid var(--line);border-radius:20px;padding:22px;margin:16px 0}
h2{font:700 24px "Inter Tight",sans-serif;margin:0 0 10px;letter-spacing:-.02em}
ul.l{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}.l li,main b{overflow-wrap:anywhere}ul.l li p{margin:2px 0 0;color:var(--mute)}ul.l li{display:flow-root}ul.l img.st{float:right;width:112px;height:84px;object-fit:cover;border-radius:10px;margin:2px 0 6px 12px;background:var(--card)}ul.l small{display:block;color:var(--mute)}
.ko{font-family:"Noto Sans KR",sans-serif;color:var(--mute);font-size:.92em}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
.stay a,.kit a{display:flex;flex-direction:column;gap:2px;padding:14px;border:1px solid var(--line);border-radius:16px;background:var(--card);text-decoration:none;color:inherit}
.stay a:hover,.kit a:hover{border-color:var(--blue)}.stay span,.kit small{color:var(--mute);font-size:14px}.stay i,.kit i{font-style:normal;font-weight:600;color:var(--blue);font-size:14px}
.otas a{display:inline-block;margin:4px 6px 0 0;padding:8px 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none;font-weight:600;background:var(--card)}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin:0}.facts div{background:var(--card);border-radius:12px;padding:10px 12px}.facts dt{font-size:13px;color:var(--mute)}.facts dd{margin:0;font-weight:600}
.partner{border-top:4px solid var(--red)}.partner .btn{background:var(--red);color:#fff}
.others{display:flex;flex-wrap:wrap;gap:8px}.others a{padding:6px 12px;background:var(--card);border-radius:999px;text-decoration:none;font-weight:500}
footer{color:var(--mute);font-size:14px;padding:20px 0 40px}
.ok,.tba{display:inline-block;font-size:12px;font-weight:700;padding:1px 8px;border-radius:999px;margin-right:4px}.ok{background:#e3f6e9;color:#17703a}.tba{background:#fff2d9;color:#8a5a00}.fl{font-size:14px}
</style>
</head>
<body>
<header><div class="w"><a class="logo" href="/">Routemark<span>Korea</span></a><div class="hdr-r">${LT}<a class="btn b2" href="/#${id}">${BI('Open the map','지도 열기')}</a></div></div></header>
<div class="hero"><div class="w">
<div class="crumb"><a href="/">${BI('Korea','한국')}</a> › ${BI(esc(n),esc(nk))}</div>
<h1>${BI(`${esc(n)}<span class="ko">${esc(r.ko)}</span>`,esc(nk))}</h1>
<span class="sig">${BI(esc(SIG[id]||''),esc(RK[1]||SIG[id]||''))}</span>
<p>${BI(esc(r.why),esc(RK[2]||r.why))}</p>
<a class="btn b1" href="/#${id}">${BI(`Explore ${esc(n)} on the interactive map`,`지도에서 ${esc(nk)} 둘러보기`)}</a><a class="btn b2" href="${BK(q)}" rel="noopener sponsored" target="_blank">${BI(`Hotels in ${esc(n)}`,`${esc(nk)} 숙소`)} ↗</a>${SHORTS[id]?`<a class="btn b2" href="${SHORTS[id]}" rel="noopener" target="_blank">▶ ${BI(`Watch the ${esc(n)} Short`,`${esc(nk)} 쇼츠 보기`)}</a>`:''}
</div></div>
<main class="w">
${FEATBOX(id)}
${towns?`<section><h2>${BI(`Towns to know in ${esc(n)}`,`${esc(nk)}의 주요 동네`)}</h2><ul class="l">${towns}</ul></section>`:''}
<section><h2>${BI('Top things to see','꼭 가 볼 곳')}</h2><ul class="l">${sights}</ul>${(r.do||[]).length?`<h3>${BI('Don’t miss','놓치지 마세요')}</h3><ul>${r.do.map(d=>`<li>${BI(esc(d),esc(XKO[d]||d))}</li>`).join('')}</ul>`:''}<p><a class="btn" style="background:var(--card)" href="${KL(r.q)}" rel="noopener sponsored" target="_blank">${BI(`Tours &amp; tickets in ${esc(n)}`,`${esc(nk)} 투어·입장권`)} ↗</a></p></section>
${fest?`<section id="festivals"><h2>${BI(`Festivals in ${esc(n)} (2027)`,`${esc(nk)} 축제 (2027)`)}</h2><ul class="l">${fest}</ul><p class="ko" style="font-size:13px">${BI('“Expected” means the 2027 dates are not announced yet; timing is based on past years. <a href="/festivals/">See the full 2027 festival calendar</a>','“예상”은 2027년 날짜가 아직 발표되지 않아 예년 시기를 보여 준다는 뜻이에요. <a href="/festivals/">2027 전국 축제 달력 보기</a>')}</p></section>${PASTJS}`:''}
<section><h2>${BI(`What to eat in ${esc(n)}`,`${esc(nk)} 먹거리`)}</h2>${(r.food||[]).length?`<p>${BI(`<b>Local specialties:</b> ${r.food.map(esc).join(' · ')}`,`<b>지역 명물:</b> ${r.food.map(x=>esc(XKO[x]||x)).join(' · ')}`)}</p>`:''}${eat?`<ul class="l">${eat}</ul><p class="ko" style="font-size:14px">${BI('Names open Google Maps. Use Naver Map for walking and driving directions in Korea.','이름을 누르면 구글 지도가 열려요. 한국 안에서 걷기·운전 길찾기는 네이버 지도를 쓰세요.')}</p>`:''}${regionEat?`<h3>${BI(`More places to eat across ${esc(n)}`,`${esc(nk)} 곳곳의 식당`)}</h3>${regionEat}<p class="ko" style="font-size:12px">${BI('Source: Korea Tourism Organization (TourAPI)','출처: 한국관광공사(TourAPI)')}</p>`:''}</section>
<section><h2>${BI(`Where to stay in ${esc(n)}`,`${esc(nk)} 숙소`)}</h2><p>${BI(esc(r.stay||''),esc(RK[4]||r.stay||''))}</p>${stays?`<div class="grid stay">${stays}</div>`:''}<p class="otas"><a href="${BK(q)}" rel="noopener sponsored" target="_blank">Booking.com</a><a href="https://www.expedia.com/Hotel-Search?destination=${enc(q)}" rel="noopener sponsored" target="_blank">Expedia</a><a href="https://www.hotels.com/Hotel-Search?destination=${enc(q)}" rel="noopener sponsored" target="_blank">Hotels.com</a></p></section>
<section><h2>${BI(`Getting to ${esc(n)}`,`${esc(nk)} 가는 법`)}</h2><p>${BI(esc(r.go||''),esc(RK[3]||r.go||''))}</p><p><a class="btn" style="background:var(--blue);color:#fff" href="${ktx[1]}" rel="noopener" target="_blank">${BI(ktx[0],ktx[2])} ↗</a></p></section>
<section><h2>${BI('Before you go','떠나기 전에')}</h2><div class="grid kit">
<a href="${KL('Korea eSIM')}" rel="noopener sponsored" target="_blank"><b>📶 ${BI('Korea eSIM &amp; data','한국 eSIM·데이터')}</b><small>${BI('Maps and translation work the moment you land.','도착하자마자 지도와 번역 앱을 쓸 수 있어요.')}</small><i>${BI('See options','상품 보기')} ↗</i></a>
<a href="${KL('WOWPASS T-money card')}" rel="noopener sponsored" target="_blank"><b>💳 ${BI('T-money / WOWPASS','티머니 / 와우패스')}</b><small>${BI('One card for subway, buses and taxis.','지하철, 버스, 택시를 카드 한 장으로.')}</small><i>${BI('See options','상품 보기')} ↗</i></a>
<a href="${KL('Korea Rail Pass')}" rel="noopener sponsored" target="_blank"><b>🚄 ${BI('Korea Rail Pass','코레일 패스')}</b><small>${BI('Unlimited KTX for foreign visitors.','외국인 여행자용 KTX 자유 이용권.')}</small><i>${BI('See options','상품 보기')} ↗</i></a>
<a href="${KL('Incheon airport transfer')}" rel="noopener sponsored" target="_blank"><b>🚐 ${BI('Airport pickup','공항 픽업')}</b><small>${BI('For late arrivals or lots of luggage.','늦게 도착하거나 짐이 많을 때.')}</small><i>${BI('See options','상품 보기')} ↗</i></a>
</div></section>
${proj?`<section><h2>${BI(`What ${esc(n)} is building`,`${esc(nk)}의 역점사업`)}</h2><ul class="l">${proj}</ul></section>`:''}
${g?`<section><h2>${BI('Official info',GLK[0])}</h2><dl class="facts"><div><dt>${BI('Government',GLK[1])}</dt><dd>${BI(esc(g[0]),esc(g[1]))}</dd></div><div><dt>${BI('Leader',GLK[2])}</dt><dd>${BI(esc(g[4]),esc(g[5]))}</dd></div><div><dt>${BI('Population',GLK[3])}</dt><dd>${BI(esc(g[6]),esc(popKo(g[6])))}</dd></div><div><dt>${BI('Area',GLK[4])}</dt><dd>${BI(esc(g[7]),esc(String(g[7]).replace(/^about /,'약 ')))}</dd></div></dl><p>${BI(esc(g[12]||''),esc(g[13]||g[12]||''))}</p><p>${g[10]?`<a href="${esc(g[10])}" rel="noopener" target="_blank">${BI('Official website',GLK[6])} ↗</a>${/ulleung\.go\.kr/.test(g[10])?' <small>'+BI('(this site may block visitors outside Korea)','(해외에서는 접속이 막힐 수 있어요)')+'</small>':''}`:''} ${GOVTOUR[id]||g[11]?` · <a href="${esc(GOVTOUR[id]||g[11])}" rel="noopener" target="_blank">${BI('Tourism site',GLK[7])} ↗</a>`:''}</p><p class="ko" style="font-size:13px">${BI('Leaders elected June 2026; population rounded (2025). Checked December 2026.','단체장은 2026년 6월 지방선거 당선자, 인구는 2025년 기준 반올림입니다. 2026년 12월 확인.')}</p></section>`:''}
<section class="partner"><h2>${BI(`Represent ${esc(n)}?`,`${esc(nk)} 담당자이신가요?`)}</h2><p>${BI(`Feature ${esc(n)}’s flagship projects, local products, companies and investment opportunities in clear English, with Shorts on Routemark’s channels.`,`${esc(nk)}의 역점사업, 특산품, 기업, 투자 기회를 쉬운 영어와 루트마크 채널의 쇼츠로 해외에 소개해요.`)}</p><a class="btn" href="/advertise/?region=${id}">${BI('Advertise or partner','광고·제휴 안내')}</a>${form?` <a class="btn" style="background:var(--card);color:var(--red)" href="${esc(form)}" rel="noopener" target="_blank">${BI('English Shorts pack · $490','영어 쇼츠 패키지 · $490')} ↗</a>`:''}</section>
<section><h2>${BI('Traveler reviews','여행 후기')}</h2><p>${BI(`Been to ${esc(n)}? Read honest notes from other travelers or leave your own. Reviews are checked before they appear.`,`${esc(nk)}에 다녀오셨나요? 다른 여행자의 솔직한 후기를 읽거나 직접 남겨 보세요. 후기는 확인 뒤에 공개돼요.`)} <a href="/reviews/?kind=trip&amp;region=${id}">${BI(`Reviews of ${esc(n)} →`,`${esc(nk)} 후기 보기 →`)}</a></p></section>
<section><h2>${BI('More of Korea','다른 지역')}</h2><nav class="others">${others}</nav></section>
</main>
<footer><div class="w">© 2027 Routemark Korea · <a href="mailto:info@routemark.kr">info@routemark.kr</a> · <a href="/guides/">${BI('Travel guides','여행 가이드')}</a> · <a href="/about/">${BI('About','소개')}</a><br>${BI('Some booking links are affiliate links: we may earn a commission at no extra cost to you. Bookings are made on the partner’s site. Info checked December 2026; confirm details before you travel.','일부 예약 링크는 제휴 링크로, 추가 비용 없이 루트마크에 수수료가 지급될 수 있어요. 예약은 제휴사 사이트에서 이뤄져요. 2026년 12월 확인 정보이니 떠나기 전에 다시 확인하세요.')}</div></footer>
${langJS(`${esc(nk)} 여행 가이드: 먹거리, 볼거리, 숙소 | 루트마크 코리아`)}
${regionEat?EATJS:''}
${money}
</body>
</html>
`;
  fs.mkdirSync(path.join(ROOT,id),{recursive:true});fs.writeFileSync(path.join(ROOT,id,'index.html'),html);pages.push(id);}
 // 2027 festival calendar page (/festivals/), same look as the region pages
 {const any=fs.readFileSync(path.join(ROOT,order[0],'index.html'),'utf8');
  const css=(any.match(/<style>[\s\S]*?<\/style>/)||[''])[0];
  const byM=MON.map((mn,i)=>[mn,FEST.list.filter(f=>f.m===i+1).sort((a,b)=>(a.s||'').localeCompare(b.s||'')||a.en.localeCompare(b.en))]);
  const nConf=FEST.list.filter(f=>f.status==='confirmed').length;
  // Summary page: link to the festival pages that carry the full Event markup (Google event "summary page" pattern)
  const listed=FEST.list.filter(f=>f.status==='confirmed'&&f.s&&FD[f.ko]&&f.e>=new Date(Date.now()+324e5).toISOString().slice(0,10)).sort((a,b)=>a.s.localeCompare(b.s));
  const ev=listed.length?[{"@context":"https://schema.org","@type":"ItemList","itemListElement":listed.map((f,i)=>({"@type":"ListItem","position":i+1,"url":`${SITE}/festivals/${FD[f.ko].slug}/`}))}]:[];
  // Confirmed festivals with no page of their own keep a short Event here, from the calendar data only (name, dates, town, source-checked)
  const kstToday=new Date(Date.now()+324e5).toISOString().slice(0,10);
  for(const f of FEST.list.filter(f=>f.status==='confirmed'&&f.s&&f.e&&!FD[f.ko]&&f.e>=kstToday).sort((a,b)=>a.s.localeCompare(b.s)))
   ev.push({"@context":"https://schema.org","@type":"Event","name":`${f.en} 2027`,"alternateName":f.ko,"description":f.d,"startDate":f.s,"endDate":f.e,"eventAttendanceMode":"https://schema.org/OfflineEventAttendanceMode","eventStatus":"https://schema.org/EventScheduled","image":[SITE+'/og.png'],"url":`${SITE}/festivals/`,"location":{"@type":"Place","name":`${f.town}, ${R[f.r].en}, South Korea`,"address":{"@type":"PostalAddress","addressLocality":f.town,"addressRegion":R[f.r].en,"addressCountry":"KR"}}});
  const title='Korea festivals 2027: month-by-month calendar | Routemark Korea';
  const desc='Korean festivals in 2027 by month, from ice fishing in January to lantern festivals in autumn. Confirmed dates are marked; the rest show when they are usually held.';
  // provinces first, then the big cities (Sam 2026-12-28: "큰 도가 먼저")
  const PROVS=['gyeonggi','gangwon','north-chungcheong','south-chungcheong','north-jeolla','south-jeolla','north-gyeongsang','south-gyeongsang','jeju'];
  const has=id=>FEST.list.some(f=>f.r===id);
  const pList=PROVS.filter(has),cList=order.filter(id=>!PROVS.includes(id)&&has(id));
  const opt=id=>`<option value="${id}" data-en="${esc(name(id))}" data-ko="${KOS[id]||''}">${esc(name(id))}</option>`;
  const regionOpts=`<optgroup label="Provinces" data-en="Provinces" data-ko="도">${pList.map(opt).join('')}</optgroup><optgroup label="Cities" data-en="Cities" data-ko="시">${cList.map(opt).join('')}</optgroup>`;
  const chip=id=>`<button type="button" class="rc" data-r="${id}">${BI(esc(name(id)),KOS[id]||'')}</button>`;
  const regionChips=`<div class="rchips"><button type="button" class="rc on" data-r="">${BI('All of Korea','전체')}</button></div><div class="rchips"><b>${BI('Provinces','도')}</b>${pList.map(chip).join('')}</div><div class="rchips"><b>${BI('Cities','시')}</b>${cList.map(chip).join('')}</div>`;
  const page=`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}/festivals/">
<meta property="og:title" content="Korea festivals 2027 · Routemark Korea">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${SITE}/festivals/">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/og.png">
<meta name="theme-color" content="#081243">
${icon}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap"></noscript>
${ev.length?`<script type="application/ld+json">${JSON.stringify(ev).replace(/</g,'\\u003c')}</script>`:''}
${css}
<style>.months{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 4px}.months a{padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.16);color:#fff;text-decoration:none;font-weight:600;font-size:14px;border:1px solid rgba(255,255,255,.4)}.months a.off{opacity:.45}
.flt{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:15px}.flt select{font:inherit;padding:7px 10px;border-radius:10px;border:1px solid var(--line)}.flt label{display:flex;gap:6px;align-items:center}
.rchips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}.rchips b{font-size:13px;color:var(--mute);margin-right:4px;min-width:96px}.rc{font:inherit;font-size:14px;font-weight:600;padding:6px 12px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}.rc .ko{font-size:12px}.rc.on{background:var(--blue);border-color:var(--blue);color:#fff}.rc.on .ko{color:#dfe5ff}
${BICSS}
.lt{display:flex;gap:4px;align-items:center}.lt button{font:inherit;font-size:14px;font-weight:700;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;border-radius:999px;padding:6px 12px;cursor:pointer}.lt button[aria-pressed=true]{background:#fff;color:#081243}.hdr-r{display:flex;gap:8px;align-items:center}.lt button,.hdr-r .btn{white-space:nowrap}.hdr-r .btn{margin:0}@media(max-width:520px){.hdr-r .btn{display:none}.rchips b{flex-basis:100%;min-width:0}}</style>
</head>
<body>
<header><div class="w"><a class="logo" href="/">Routemark<span>Korea</span></a><div class="hdr-r"><div class="lt" role="group" aria-label="Language"><button type="button" data-set="en" aria-pressed="true">EN</button><button type="button" data-set="ko" aria-pressed="false">한국어</button></div><a class="btn b2" href="/">${BI('Open the map','지도 열기')}</a></div></div></header>
<div class="hero"><div class="w">
<div class="crumb"><a href="/">${BI('Korea','한국')}</a> › ${BI('Festivals 2027','2027 축제')}</div>
<h1>${BI('Korea festivals 2027<span class="ko">2027 축제 달력</span>','2027 지역별 축제 달력')}</h1>
<p>${BI(`${FEST.list.length} festivals across Korea, month by month. Plan your trip around ice fishing, cherry blossoms, mud, lanterns and fireworks.`,`전국 축제 ${FEST.list.length}개를 달별로 모았어요. 얼음낚시, 벚꽃, 머드, 등불, 불꽃놀이에 맞춰 여행을 계획해 보세요.`)}</p>
<nav class="months">${byM.map(([mn,l],i)=>`<a href="#m${i+1}"${l.length?'':' class="off"'}>${BI(mn.slice(0,3),(i+1)+'월')}</a>`).join('')}</nav>
</div></div>
<main class="w">
<section><p style="margin:0 0 10px">${BI(`<span class="ok">2027 dates confirmed</span> ${nConf} festivals have announced their 2027 dates. <span class="tba">Expected</span> means the 2027 dates are not announced yet, so we show when the festival is usually held, based on past years. We update this page when dates are announced. Always check the latest dates before you book.`,`<span class="ok">2027 날짜 확정</span> ${nConf}개 축제가 2027년 날짜를 발표했어요. <span class="tba">예상</span>은 2027년 날짜가 아직 발표되지 않아 예년에 열린 시기를 보여 준다는 뜻이에요. 날짜가 발표되면 이 페이지를 고쳐요. 예약 전에 꼭 최신 날짜를 확인하세요.`)}</p>
<h2 style="font-size:20px;margin:6px 0 8px">${BI('Browse by region','지역별 축제')}</h2>${regionChips}<div class="flt"><label>${BI('Region','지역')} <select id="fr"><option value="" data-en="All of Korea" data-ko="전체">All of Korea</option>${regionOpts}</select></label><label><input type="checkbox" id="fc"> ${BI('Confirmed dates only','날짜 확정만')}</label></div></section>
${byM.filter(([,l])=>l.length).map(([mn,l])=>`<section id="m${MON.indexOf(mn)+1}" class="mon"><h2>${BI(mn,(MON.indexOf(mn)+1)+'월')}</h2><ul class="l">${l.map(f=>festLi(f,name(f.r)).replace(/^<li/,`<li data-r="${f.r}" data-c="${f.status==='confirmed'?1:0}"`)).join('')}</ul></section>`).join('\n')}
<p id="none" hidden>${BI('No festivals match this filter.','조건에 맞는 축제가 없어요.')}</p>
<section><h2>${BI('Plan the rest of your trip','다른 지역도 둘러보기')}</h2><nav class="others">${order.map(o=>`<a href="/${o}/">${BI(esc(name(o)),KOS[o]||esc(name(o)))}</a>`).join('')}</nav></section>
<section class="partner"><h2>${BI('Run a festival in Korea?','축제를 운영하시나요?')}</h2><p>${BI('Send us your 2027 dates and official page and we will update the listing.','2027년 축제 날짜와 공식 안내 페이지를 보내 주시면 반영할게요.')}</p><a class="btn" href="mailto:info@routemark.kr?subject=${enc('2027 festival dates')}">${BI('Send festival dates','축제 날짜 보내기')}</a></section>
</main>
<footer><div class="w">© 2027 Routemark Korea · <a href="mailto:info@routemark.kr">info@routemark.kr</a> · <a href="/guides/">${BI('Travel guides','여행 가이드')}</a> · <a href="/about/">${BI('About','소개')}</a><br>${BI(`Festival information checked ${new Date(FEST.checked+'T00:00:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'})}. Dates can change; confirm with the organizer before you travel.`,`축제 정보 확인일: ${FEST.checked.replace(/^(\d+)-0?(\d+)-0?(\d+)$/,'$1년 $2월 $3일')}. 날짜는 바뀔 수 있으니 떠나기 전에 주최 측에 확인하세요.`)}</div></footer>
${PASTJS}
<script>(function(){var r=document.getElementById('fr'),c=document.getElementById('fc');function go(){var any=0;document.querySelectorAll('.mon').forEach(function(s){var n=0;s.querySelectorAll('li[data-r]').forEach(function(li){var ok=!li.dataset.past&&(!r.value||li.dataset.r===r.value)&&(!c.checked||li.dataset.c==='1');li.hidden=!ok;if(ok)n++;});s.hidden=!n;any+=n;});document.getElementById('none').hidden=!!any;}var cs=document.querySelectorAll('.rc');function mark(){cs.forEach(function(b){b.classList.toggle('on',b.dataset.r===r.value);});}cs.forEach(function(b){b.onclick=function(){r.value=b.dataset.r;go();mark();var m=document.querySelector('.mon:not([hidden])');if(m&&b.dataset.r)m.scrollIntoView({behavior:'smooth',block:'start'});};});r.onchange=function(){go();mark();};c.onchange=go;function fromHash(){var h=(location.hash.match(/^#r=([a-z-]+)/)||[])[1];if(h&&r.querySelector('option[value="'+h+'"]')){r.value=h;go();mark();}}fromHash();window.addEventListener('hashchange',fromHash);var T={en:document.title,ko:'2027 지역별 축제 달력 | 루트마크 코리아'};function setLang(l){document.documentElement.lang=l;document.title=T[l];document.querySelectorAll('[data-set]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.set===l);});document.querySelectorAll('option[data-ko],optgroup[data-ko]').forEach(function(o){var t=o.dataset[l];if(o.tagName==='OPTGROUP')o.label=t;else o.textContent=t;});}document.querySelectorAll('[data-set]').forEach(function(b){b.onclick=function(){try{localStorage.setItem('rm-lang',b.dataset.set);}catch(e){}setLang(b.dataset.set);location.replace(location.pathname+'?lang='+b.dataset.set+location.hash);};});var l=(location.search.match(/[?&]lang=(ko|en)/)||[])[1];if(!l){try{l=localStorage.getItem('rm-lang');}catch(e){}}setLang(l==='ko'?'ko':'en');})();</script>
${money}
</body>
</html>
`;
  fs.mkdirSync(path.join(ROOT,'festivals'),{recursive:true});fs.writeFileSync(path.join(ROOT,'festivals','index.html'),page);}

 // One page per festival with confirmed 2027 dates (/festivals/<slug>/), Event markup for Google
 const festPages=[];
 {const any=fs.readFileSync(path.join(ROOT,order[0],'index.html'),'utf8');
  const css=(any.match(/<style>[\s\S]*?<\/style>/)||[''])[0];
  const fmt=(d,ko)=>{const x=new Date(d+'T00:00:00Z');return ko?`${x.getUTCFullYear()}년 ${x.getUTCMonth()+1}월 ${x.getUTCDate()}일`:x.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});};
  for(const f of FEST.list.filter(f=>f.status==='confirmed'&&f.s&&FD[f.ko])){const x=FD[f.ko],url=`${SITE}/festivals/${x.slug}/`,rn=name(f.r),rk=KOS[f.r]||rn;
   const title=`${f.en} 2027: dates, what to do & how to get there | Routemark Korea`;
   const koTitle=`2027 ${f.ko}: 일정, 즐길 거리, 가는 법 | 루트마크 코리아`;
   const desc=`${f.en} runs ${f.when}. ${f.d}`.slice(0,158).replace(/\s+\S*$/,'')+'…';
   const ev={"@context":"https://schema.org","@type":"Event","name":`${f.en} 2027`,"alternateName":f.ko,"description":x.intro,"startDate":f.s,"endDate":f.e,"eventAttendanceMode":"https://schema.org/OfflineEventAttendanceMode","eventStatus":x.cancelled?"https://schema.org/EventCancelled":"https://schema.org/EventScheduled","image":x.photo?[x.photo.src]:[SITE+'/og.png'],"url":url,
    "location":{"@type":"Place","name":x.venue,"address":{"@type":"PostalAddress","streetAddress":x.venue,"addressLocality":x.locality,"addressRegion":x.region,"addressCountry":"KR"}}};
   if(x.org)ev.organizer=x.org.map(([n])=>({"@type":"Organization","name":n}));
   // offers only where admission is confirmed (free); paid festivals are left out until an official price is published
   if(x.free){ev.isAccessibleForFree=true;ev.offers={"@type":"Offer","price":0,"priceCurrency":"KRW","availability":"https://schema.org/InStock","url":url,"validFrom":`${f.s}T00:00:00+09:00`};}
   const bc={"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Korea","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"Festivals 2027","item":SITE+'/festivals/'},{"@type":"ListItem","position":3,"name":f.en,"item":url}]};
   const li=a=>a.map(([e,k])=>`<li>${BI(esc(e),esc(k))}</li>`).join('');
   const sib=FEST.list.filter(o=>o!==f&&o.r===f.r).slice(0,6).map(o=>`<li><b>${BI(esc(o.en),esc(o.ko))}</b><small>${BI(esc(o.when),esc(o.whenKo||o.when))}</small></li>`).join('');
   const html=`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(f.en)} 2027 · Routemark Korea">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/og.png">
<meta name="theme-color" content="#081243">
${icon}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap"></noscript>
<script type="application/ld+json">${JSON.stringify([ev,bc]).replace(/</g,'\\u003c')}</script>
${css}
</head>
<body>
<header><div class="w"><a class="logo" href="/">Routemark<span>Korea</span></a><div class="hdr-r">${LT}<a class="btn b2" href="/#${f.r}">${BI('Open the map','지도 열기')}</a></div></div></header>
<div class="hero"${x.photo?` style="background:linear-gradient(rgba(8,18,67,.55),rgba(8,18,67,.75)),url('${esc(x.photo.src)}') center/cover"`:''}><div class="w">
<div class="crumb"><a href="/">${BI('Korea','한국')}</a> › <a href="/festivals/">${BI('Festivals 2027','2027 축제')}</a> › ${BI(esc(f.en),esc(f.ko))}</div>
<h1>${BI(`${esc(f.en)} 2027<span class="ko">${esc(f.ko)}</span>`,`2027 ${esc(f.ko)}`)}</h1>
${f.e?`<p class="past" data-fe="${f.e}" hidden><b>${BI('This edition has ended. We will post the next dates when they are announced.','올해 축제는 끝났어요. 다음 날짜가 발표되면 바로 올릴게요.')}</b></p>`:''}
${x.cancelled?`<p><b>${BI('Cancelled: '+esc(x.cancelled[0]),'취소: '+esc(x.cancelled[1]))}</b> <a href="${esc(x.cancelled[2])}" rel="noopener" target="_blank">${BI('Source','출처')} ↗</a></p>`:`<span class="sig">${BI('<span class="ok">2027 dates confirmed</span> '+esc(f.when),'<span class="ok">2027 날짜 확정</span> '+esc(f.whenKo||f.when))}</span>`}
<p>${BI(esc(x.intro),esc(x.introKo))}</p>
<a class="btn b1" href="/${f.r}/">${BI(`${esc(rn)} travel guide`,`${esc(rk)} 여행 가이드`)}</a><a class="btn b2" href="${BK(x.locality+', South Korea')}" rel="noopener sponsored" target="_blank">${BI('Hotels nearby','근처 숙소')} ↗</a>
</div></div>
<main class="w">
<section><h2>${BI('Dates and place','일정과 장소')}</h2><dl class="facts"><div><dt>${BI('Starts','시작')}</dt><dd>${BI(fmt(f.s),fmt(f.s,1))}</dd></div><div><dt>${BI('Ends','끝')}</dt><dd>${BI(fmt(f.e),fmt(f.e,1))}</dd></div><div><dt>${BI('Where','장소')}</dt><dd>${BI(esc(x.venue),esc(x.venueKo))}</dd></div>${x.org?`<div><dt>${BI('Organizer','주최')}</dt><dd>${BI(esc(x.org.map(o=>o[0]).join(', ')),esc(x.org.map(o=>o[1]).join(', ')))}</dd></div>`:''}${x.free?`<div><dt>${BI('Admission','입장료')}</dt><dd>${BI('Free','무료')}</dd></div>`:''}</dl><p><a href="${GM(x.venueKo)}" rel="noopener" target="_blank">Google Maps ↗</a> · <a href="${NV(x.venueKo)}" rel="noopener" target="_blank">${BI('Naver Map (best for directions in Korea)','네이버 지도')} ↗</a></p></section>
${x.photo?`<figure style="margin:0 0 18px"><img src="${esc(x.photo.src)}" alt="${esc(x.photo.en)}" width="800" height="533" fetchpriority="high" style="width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:14px;display:block;background:#e8ebf5"><figcaption style="font-size:13px;margin-top:6px">${BI(esc(x.photo.en),esc(x.photo.ko))} · ${BI('Photo: Korea Tourism Organization (TourAPI), KOGL Type 1','사진: 한국관광공사(TourAPI), 공공누리 제1유형')}</figcaption></figure>`:''}<section><h2>${BI('What to do','즐길 거리')}</h2><ul>${li(x.hi)}</ul></section>
<section><h2>${BI('Getting there','가는 법')}</h2><p>${BI(esc(x.go),esc(x.goKo))}</p>${x.rail===false?'':`<p><a class="btn" style="background:var(--blue);color:#fff" href="https://www.letskorail.com/ebizbf/EbizbfForeign_pr16100.do?gubun=1" rel="noopener" target="_blank">${BI('Book KTX / trains (Korail)','기차 예매 (코레일)')} ↗</a></p>`}</section>
<section><h2>${BI('Tips','알아 두면 좋은 점')}</h2><ul>${li(x.tips)}</ul></section>
${sib?`<section><h2>${BI(`More festivals in ${esc(rn)}`,`${esc(rk)}의 다른 축제`)}</h2><ul class="l">${sib}</ul><p><a href="/festivals/">${BI('See the full 2027 festival calendar','2027 축제 달력 전체 보기')} →</a></p></section>`:`<section><p><a href="/festivals/">${BI('See the full 2027 festival calendar','2027 축제 달력 전체 보기')} →</a></p></section>`}
<section class="partner"><h2>${BI('Run this festival?','이 축제 담당자이신가요?')}</h2><p>${BI('Send us updates or your official page and we will keep this guide current.','변경 사항이나 공식 안내 페이지를 보내 주시면 반영할게요.')}</p><a class="btn" href="mailto:info@routemark.kr?subject=${enc(f.en+' 2027')}">${BI('Send an update','정보 보내기')}</a></section>
</main>
${PASTJS}
<footer><div class="w">© 2027 Routemark Korea · <a href="mailto:info@routemark.kr">info@routemark.kr</a> · <a href="/guides/">${BI('Travel guides','여행 가이드')}</a> · <a href="/about/">${BI('About','소개')}</a><br>${BI('Sources','출처')}: ${x.srcs.map(([t,u])=>`<a href="${esc(u)}" rel="noopener" target="_blank">${esc(t)}</a>`).join(' · ')}<br>${BI('Checked December 28, 2026. Programs and dates can change; confirm with the organizer before you travel. Some booking links are affiliate links.','2026년 12월 28일 확인. 프로그램과 날짜는 바뀔 수 있으니 출발 전 주최 측 안내를 확인하세요. 일부 예약 링크는 제휴 링크예요.')}</div></footer>
${langJS(koTitle)}
${money}
</body>
</html>
`;
   fs.mkdirSync(path.join(ROOT,'festivals',x.slug),{recursive:true});fs.writeFileSync(path.join(ROOT,'festivals',x.slug,'index.html'),html);festPages.push(url);}}
 festPages.push(SITE+'/deals/');
festPages.push(SITE+'/daegu/markets/',SITE+'/gokseong/',SITE+'/about/'); // hand-written feature pages (tools/make-feature-pages.py)
festPages.push(SITE+'/guides/',SITE+'/guides/arriving-in-korea/',SITE+'/guides/getting-around-korea/'); // hand-written guide pages // hand-written page (deals/index.html), listed in the sitemap here

 // Town guide pages (/<region>/<town>/) for towns with written content in tools/town-details-*.js
 const townPages=[],townList=[];
 {const any=fs.readFileSync(path.join(ROOT,order[0],'index.html'),'utf8');
  const css=(any.match(/<style>[\s\S]*?<\/style>/)||[''])[0];
  const TK=(I18N.ko&&I18N.ko.T)||{};
  const KTXT=new Set();for(const k of (D.KT||[]))for(const t of (k[3]||[]))KTXT.add(t[0]);
  for(const [tn,x] of Object.entries(TD)){const id=x.r,sp=(SPOTS[id]||[]).find(s=>s[0]===tn);if(!sp)throw new Error('town not in SPOTS: '+tn);
   const i=(SPOTS[id]||[]).indexOf(sp),SG=(SPOTSIG.ko&&SPOTSIG.ko[id])||[],tk=sp[1],rn=name(id),rk=KOS[id]||rn,nk=((REG[id]&&REG[id].ko)||[])[0]||R[id].ko;
   const url=`${SITE}/${id}/${x.slug}/`;
   const title=x.auto?`${tn}, Korea: things to do, food & festivals | Routemark Korea`:`${tn}, Korea travel guide: things to do, food & getting there | Routemark Korea`;
   const koTitle=x.auto?`${tk} 볼거리, 먹거리, 축제 | 루트마크 코리아`:`${tk} 여행 가이드: 볼거리, 먹거리, 가는 법 | 루트마크 코리아`;
   const desc=x.intro.slice(0,158).replace(/\s+\S*$/,'')+'…';
   // Photo of the same place from this town's official data (same town only, exact Korean name), KOGL Type 1
   const taT=TA[id+'|'+tn]||{},nkS=v=>String(v||'').replace(/\s|\(.*?\)|\[.*?\]|·/g,''),usedPh=new Set();
   // Photos checked by eye 2027-01-02; these official photos don't show the place well, so none is shown
   const PH_SKIP=new Set(['위인더랜드','㈜희품씨','바우파머스몰','원주교육문화관독도체험관','알펜시아리조트대관령스키역사관']);
   // Extra photos found by name search for sights the town data lacked (tools/sight-photos.json: "region/town|name" -> {img,t,id}, KOGL Type 1, checked by eye)
   const phOf=(ak,lists)=>{const k=nkS(ak);const sx=!lists&&SIGHTPH[id+'/'+x.slug+'|'+ak];if(sx){usedPh.add(sx.img);return {img:sx.img};}if(!k||PH_SKIP.has(k))return null;
    const o=(lists||(taT.see||[]).concat(taT.pics||[])).find(o=>o.img&&!(o.kb>600)&&notMed(o)&&nkS(o.ko||o.t)===k);if(o)usedPh.add(o.img);return o;};
   // Small thumbnails: the official 300x200 version (_image3_1, about 20 KB) instead of the 940 px original
   // Old ids with no _image3_1 version (404, checked 2027-01-02): use the original there
   const NO3=['/2820600_','/2806423_','/2820791_','/2820771_'];
   const thumb=(ph,alt)=>ph?`<img class="st" src="${NO3.some(n=>ph.img.includes(n))?ph.img:ph.img.replace('_image2_1','_image3_1')}" alt="${esc(alt)}" width="300" height="200" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=this.src.replace('_image3_1','_image2_1')">`:'';
   const eats=(R[id].eat||[]).filter(e=>e[2]===tn).map(e=>{const m=META[e[1]]||[];return `<li>${thumb(phOf(e[1],taT.eat||[]),e[1])}<a href="${GM(e[1]+' '+R[id].ko)}" rel="noopener" target="_blank"><b>${BI(esc(e[0]),esc(e[1]))}</b></a>${BI(` <span class="ko">${esc(e[1])}</span>`,'')}<small>${BI(m[0]&&T[m[0]]?esc(T[m[0]]):'',m[0]&&(TK[m[0]]||T[m[0]])?esc(TK[m[0]]||T[m[0]]):'')}</small><p>${BI(esc(m[1]||e[3]||''),esc(MKO[e[1]]||m[1]||e[3]||''))}</p><a href="${NV(e[1]+' '+R[id].ko)}" rel="noopener" target="_blank" style="font-size:13px">${BI('Naver Map','네이버 지도')}</a></li>`;}).join('');
   const fests=FEST.list.filter(f=>f.r===id&&(f.town===tn||f.town.includes('('+tn+')'))).map(f=>`<li><b>${FD[f.ko]?`<a href="/festivals/${FD[f.ko].slug}/">`:''}${BI(esc(f.en),esc(f.ko))}${FD[f.ko]?' →</a>':''}</b><small>${f.status==='confirmed'?BI('<span class="ok">2027 dates confirmed</span>','<span class="ok">2027 날짜 확정</span>'):BI('<span class="tba">Expected</span>','<span class="tba">예상</span>')} ${BI(esc(f.when),esc(f.whenKo||f.when))}</small><p>${BI(esc(f.d),esc(f.dKo||f.d))}</p></li>`).join('');
   const ktx=x.rail!==undefined?x.rail:KTXT.has(tn);
   const see=x.see.map(([a,ak,d,dk])=>`<li>${thumb(phOf(ak),ak)}<b>${BI(esc(a||roman(ak))+` <span class="ko">${esc(ak)}</span>`,esc(ak))}</b>${d||dk?`<p>${BI(esc(d),esc(dk))}</p>`:'<br>'}<a href="${GM(ak+' '+tk)}" rel="noopener" target="_blank" style="font-size:13px">Google Maps</a> · <a href="${NV(ak)}" rel="noopener" target="_blank" style="font-size:13px">${BI('Naver Map','네이버 지도')}</a></li>`).join('');
   const dish=x.dish.map(([a,ak,d,dk])=>`<li><b>${BI(esc(a)+` <span class="ko">${esc(ak)}</span>`,esc(ak))}</b><p>${BI(esc(d),esc(dk))}</p></li>`).join('');
   const tips=x.tips.map(([e,k])=>`<li>${BI(esc(e),esc(k))}</li>`).join('');
   // Half-day route in walking order (optional field 'route': [[en, ko], ...])
   const route=(x.route||[]).map(([e,k])=>`<li>${BI(esc(e),esc(k))}</li>`).join('');
   // Official tourism data: KOGL Type 1 photos and more places nearby
   const ta0=TA[id+'|'+tn]||{},ta=Object.assign({},ta0,{see:(ta0.see||[]).filter(notMed)}),TAC=BI('Photos and places: Korea Tourism Organization (TourAPI), KOGL Type 1','사진·장소 출처: 한국관광공사(TourAPI), 공공누리 제1유형');
   const known=x.see.map(a=>a[1].replace(/\s/g,''));
   const isKnown=n=>{const c=n.replace(/\s|\(.*?\)/g,'');return known.some(k=>c.includes(k)||k.includes(c));};
   // Places with an official English name first, so both languages read well
   const enFirst=a=>a.slice().sort((p,q)=>(q.en?1:0)-(p.en?1:0));
   // Skip huge originals (some official photos are 10–20 MB); sizes come from tools/tourapi-photo-sizes.js
   // Extra photos of the same sights (tools/tourapi-more-photos.js) fill pages that have few
   const pics=enFirst((ta.see||[]).filter(o=>o.img&&!(o.kb>600)&&!usedPh.has(o.img))).concat((ta0.pics||[]).filter(o=>!(o.kb>600)&&!usedPh.has(o.img))).slice(0,9);
   // The page script shows the town's RM_PHOTOS photo in the hero (tools/town-photos.js); preload that same one
   const heroImg=PHOTOS[id+'|'+tn]?{img:PHOTOS[id+'|'+tn].src}:pics[0];
   // Gallery leaves out the photo already used as the hero
   const gal=pics.filter(o=>!heroImg||o.img!==heroImg.img).map((o,i)=>`<figure><img src="${esc(o.img)}" alt="${esc(o.en||o.ko)}" ${i<2?'fetchpriority="high"':'loading="lazy"'} decoding="async" width="400" height="300"><figcaption>${BI(esc(o.en||o.ko),esc(o.ko))}</figcaption></figure>`).join('');
   const placeLi=o=>`<li><b>${BI(esc(o.en||o.ko)+(o.en?` <span class="ko">${esc(o.ko)}</span>`:''),esc(o.ko))}</b><small>${BI(esc(o.addrEn||o.addr),esc(o.addr))}</small><a href="${GM(o.ko+' '+tk)}" rel="noopener" target="_blank" style="font-size:13px">Google Maps</a> · <a href="${NV(o.ko)}" rel="noopener" target="_blank" style="font-size:13px">${BI('Naver Map','네이버 지도')}</a></li>`;
   // English view lists only places that have an official English name; Korean view lists all
   const liEn=o=>`<li><b>${esc(o.en)} <span class="ko">${esc(o.ko)}</span></b><small>${esc(o.addrEn||o.addr)}</small><a href="${GM(o.ko+' '+tk)}" rel="noopener" target="_blank" style="font-size:13px">Google Maps</a> · <a href="${NV(o.ko)}" rel="noopener" target="_blank" style="font-size:13px">Naver Map</a></li>`;
   const liKo=o=>`<li><b>${esc(o.ko)}</b><small>${esc(o.addr)}</small><a href="${GM(o.ko+' '+tk)}" rel="noopener" target="_blank" style="font-size:13px">Google Maps</a> · <a href="${NV(o.ko)}" rel="noopener" target="_blank" style="font-size:13px">네이버 지도</a></li>`;
   const more=(a,hEn,hKo)=>{const en=a.filter(o=>o.en).slice(0,8),ko=a.slice(0,8);if(!ko.length)return '';
    return (en.length?`<h3 class="xe">${hEn}</h3><ul class="l xe">${en.map(liEn).join('')}</ul>`:'')+`<h3 class="xk" lang="ko">${hKo}</h3><ul class="l xk" lang="ko">${ko.map(liKo).join('')}</ul>`;};
   const moreSee=more(enFirst((ta.see||[]).filter(o=>!isKnown(o.ko))),'More places nearby','주변 다른 볼거리');
   const moreEat=eatBlock(ta.eat||[],{id:'eat-town',GM,NV,nearKo:tk,max:60});
   // "Near this town": the 4 closest other town guides by straight-line distance, any region
   const km=(a,b,c,d)=>{const r=Math.PI/180,h=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(h));};
   // Half-day plan from official locations when no hand-written route: up to 4 sights, nearest next
   let autoRoute='';
   if(!x.route){const nk2=v=>v.replace(/\s|\(.*?\)/g,'');const pool=(ta.see||[]).filter(o=>o.lat&&o.lng);
    const stops=[];for(const a of x.see){const o=pool.find(p=>nk2(p.ko)===nk2(a[1]))||pool.find(p=>nk2(p.ko).includes(nk2(a[1]))||nk2(a[1]).includes(nk2(p.ko)));if(o&&!stops.includes(o))stops.push(Object.assign({},o,{en:a[0]||o.en,ko:a[1]}));}
    for(const o of pool){if(stops.length>=4)break;if(!stops.some(q=>q.id===o.id))stops.push(o);}
    const ord=[];let rest=stops.slice(0,4);if(rest.length>=3){ord.push(rest.shift());while(rest.length){const l=ord[ord.length-1];rest.sort((a,b)=>km(l.lat,l.lng,a.lat,a.lng)-km(l.lat,l.lng,b.lat,b.lng));ord.push(rest.shift());}}
    const legs=ord.slice(1).map((o,i)=>km(ord[i].lat,ord[i].lng,o.lat,o.lng));
    if(ord.length>=3&&legs.reduce((a,b)=>a+b,0)<=25)autoRoute=ord.map((o,i)=>{const d=legs[i-1],nm=o.en||roman(o.ko);
     const leg=i?(d<=1.2?BI(`about ${Math.max(1,Math.round(d*1.3/4.5*60))} min on foot from the last stop`,`앞 장소에서 걸어서 약 ${Math.max(1,Math.round(d*1.3/4.5*60))}분`):BI(`about ${d.toFixed(1)} km from the last stop: take a taxi or bus`,`앞 장소에서 약 ${d.toFixed(1)}km, 택시나 버스 이용`)):BI('Start here','여기서 출발');
     return `<li><b>${BI(esc(nm)+` <span class="ko">${esc(o.ko)}</span>`,esc(o.ko))}</b><br><small>${leg}</small></li>`;}).join('');}
   const near=Object.entries(TD).filter(([n])=>n!==tn).map(([n,y])=>{const z=(SPOTS[y.r]||[]).find(s=>s[0]===n);return z&&z[3]?{n,y,z,d:km(sp[3],sp[4],z[3],z[4])}:null;}).filter(Boolean).sort((a,b)=>a.d-b.d).slice(0,4)
    .map(o=>{const d=o.d<10?o.d.toFixed(1):Math.round(o.d),rn2=name(o.y.r),rk2=((REG[o.y.r]&&REG[o.y.r].ko)||[])[0]||KOS[o.y.r]||rn2;return `<li><a href="/${o.y.r}/${o.y.slug}/"><b>${BI(esc(o.n)+` <span class="ko">${esc(o.z[1])}</span>`,esc(o.z[1]))}</b></a><small>${BI(`about ${d} km away`,`약 ${d}km`)}${o.y.r!==id?' · '+BI(esc(rn2),esc(rk2)):''}</small><p>${BI(esc(o.z[2]),esc(((SPOTSIG.ko&&SPOTSIG.ko[o.y.r])||[])[(SPOTS[o.y.r]||[]).indexOf(o.z)]||o.z[2]))}</p></li>`;}).join('');
   const sib=Object.entries(TD).filter(([n,y])=>y.r===id&&n!==tn).map(([n,y])=>{const z=(SPOTS[id]||[]).find(s=>s[0]===n);return `<a href="/${id}/${y.slug}/">${BI(esc(n),esc(z?z[1]:n))}</a>`;}).join('');
   const ld=[{"@context":"https://schema.org","@type":"TouristDestination","name":`${tn}, South Korea`,"alternateName":tk,"description":x.intro,"url":url,"geo":{"@type":"GeoCoordinates","latitude":sp[3],"longitude":sp[4]},"containedInPlace":{"@type":"AdministrativeArea","name":rn+', South Korea',"url":`${SITE}/${id}/`},"includesAttraction":x.see.map(a=>({"@type":"TouristAttraction","name":a[0],"alternateName":a[1]}))},
    {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Korea","item":SITE+'/'},{"@type":"ListItem","position":2,"name":rn,"item":`${SITE}/${id}/`},{"@type":"ListItem","position":3,"name":tn,"item":url}]}];
   const html=`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(tn)} travel guide · Routemark Korea">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/og.png">
<meta name="theme-color" content="#081243">
${icon}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap"></noscript>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>
${css}
${heroImg?`<link rel="preconnect" href="https://tong.visitkorea.or.kr"><link rel="preload" as="image" href="${esc(heroImg.img)}" fetchpriority="high">`:''}
<style>${EATCSS}.gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.gal figure{margin:0}.gal img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px;display:block;background:#e8ebf5}.gal figcaption{font-size:13px;margin-top:4px}ol.route{padding-left:22px}ol.route li{margin:8px 0}</style>
</head>
<body>
<header><div class="w"><a class="logo" href="/">Routemark<span>Korea</span></a><div class="hdr-r">${LT}<a class="btn b2" href="/#${id}">${BI('Open the map','지도 열기')}</a></div></div></header>
<div class="hero"${heroImg?` style="background:linear-gradient(rgba(8,18,67,.55),rgba(8,18,67,.75)),url('${esc(heroImg.img)}') center/cover"`:''}><div class="w">
<div class="crumb"><a href="/">${BI('Korea','한국')}</a> › <a href="/${id}/">${BI(esc(rn),esc(nk))}</a> › ${BI(esc(tn),esc(tk))}</div>
<h1>${BI(`${esc(tn)}<span class="ko">${esc(tk)}</span>`,esc(tk))}</h1>
<span class="sig">${BI(esc(sp[2]),esc(SG[i]||sp[2]))}</span>
<p>${BI(esc(x.intro),esc(x.introKo))}</p>
<a class="btn b1" href="${BK(stayQ(tn,id))}" rel="noopener sponsored" target="_blank">${BI(`Hotels in ${esc(tn)}`,`${esc(tk)} 숙소`)} ↗</a><a class="btn b2" href="/${id}/">${BI(`${esc(rn)} travel guide`,`${esc(nk)} 여행 가이드`)}</a>
</div></div>
<main class="w">
${FEATBOX(x.slug)}
${gal?`<section><h2>${BI(`${esc(tn)} in photos`,`사진으로 보는 ${esc(tk)}`)}</h2><div class="gal">${gal}</div><p class="ko" style="font-size:12px">${TAC}</p></section>`:''}
<section><h2>${BI(`Things to do in ${esc(tn)}`,`${esc(tk)} 볼거리`)}</h2><ul class="l">${see}</ul>${usedPh.size?`<p class="ko" style="font-size:12px">${BI('Photos: Korea Tourism Organization (TourAPI), KOGL Type 1','사진: 한국관광공사(TourAPI), 공공누리 제1유형')}</p>`:''}${x.auto?`<p class="ko" style="font-size:12px">${BI('Descriptions: Korea Tourism Organization (TourAPI). English names in plain letters are romanised from Korean.','설명 출처: 한국관광공사(TourAPI)')}</p>`:''}${moreSee}<p><a class="btn" style="background:var(--card)" href="${KL(tn+' Korea')}" rel="noopener sponsored" target="_blank">${BI(`Tours &amp; tickets in ${esc(tn)}`,`${esc(tk)} 투어·입장권`)} ↗</a></p></section>
${x.soon?`<section><h2>${BI(`Coming soon in ${esc(tn)}`,`${esc(tk)}에 새로 생기는 곳`)}</h2><p class="ko" style="font-size:13px">${BI('Funded leisure and culture projects. Dates are the county’s plan and may change.','예산이 잡힌 레저·문화시설 사업이에요. 시기는 군의 계획이라 바뀔 수 있어요.')}</p><ul class="l">${x.soon.map(([a,ak,d,dk,y,yk,src])=>`<li><b>${BI(esc(a)+` <span class="ko">${esc(ak)}</span>`,esc(ak))}</b> <small>${BI(esc(y),esc(yk))}</small><p>${BI(esc(d),esc(dk))}</p>${src?`<a href="${esc(src)}" rel="noopener" target="_blank" style="font-size:13px">${BI('Source (Korean news)','출처 (기사)')} ↗</a>`:''}</li>`).join('')}</ul></section>\n`:''}<section><h2>${BI(`What to eat in ${esc(tn)}`,`${esc(tk)} 먹거리`)}</h2>${dish?`<ul class="l">${dish}</ul>`:''}${eats?`<h3>${BI('Places to try','가 볼 만한 식당')}</h3><ul class="l">${eats}</ul>${eats.includes('class="st"')?`<p class="ko" style="font-size:12px">${BI('Photos: Korea Tourism Organization (TourAPI), KOGL Type 1','사진: 한국관광공사(TourAPI), 공공누리 제1유형')}</p>`:''}`:''}${moreEat?`<h3>${BI('More restaurants and cafés nearby','주변 식당·카페 더 보기')}</h3>${moreEat}<p class="ko" style="font-size:12px">${TAC}</p>`:''}</section>
${route?`<section><h2>${BI(`Half a day in ${esc(tn)}`,`${esc(tk)} 반나절 코스`)}</h2><p class="ko" style="font-size:13px">${BI('In walking order. Allow about 4 hours.','걷는 순서대로예요. 약 4시간 잡으세요.')}</p><ol class="route">${route}</ol></section>`:''}${autoRoute?`<section><h2>${BI(`Half a day in ${esc(tn)}`,`${esc(tk)} 반나절 코스`)}</h2><p class="ko" style="font-size:13px">${BI('Each stop is the nearest next one, using official locations. Distances are straight-line; check opening hours before you go.','공식 위치를 바탕으로 가장 가까운 곳부터 이었어요. 거리는 직선거리예요. 가기 전에 운영 시간을 확인하세요.')}</p><ol class="route">${autoRoute}</ol></section>`:''}
<section><h2>${BI('Traveler reviews','여행 후기')}</h2><p>${BI(`No reviews for ${esc(rn)} yet. Reviews come from Routemark members and are checked before they appear.`,`아직 ${esc(rk)} 후기가 없어요. 후기는 루트마크 회원이 쓰고, 확인을 거친 뒤에 보여요.`)}</p><p><a class="btn" style="background:var(--card)" href="/reviews/?kind=trip&amp;region=${id}#write">${BI('Write the first review','첫 후기 쓰기')}</a> <a href="/reviews/?kind=trip&amp;region=${id}" style="font-size:14px">${BI(`All ${esc(rn)} reviews`,`${esc(rk)} 후기 전체 보기`)}</a></p></section>
${fests?`<section><h2>${BI(`Festivals in ${esc(tn)}`,`${esc(tk)} 축제`)}</h2><ul class="l">${fests}</ul><p><a href="/festivals/">${BI('See the full 2027 festival calendar','2027 축제 달력 전체 보기')} →</a></p></section>`:''}
${x.go?`<section><h2>${BI(`Getting to ${esc(tn)}`,`${esc(tk)} 가는 법`)}</h2><p>${BI(esc(x.go),esc(x.goKo))}</p>${ktx?`<p><a class="btn" style="background:var(--blue);color:#fff" href="https://www.letskorail.com/ebizbf/EbizbfForeign_pr16100.do?gubun=1" rel="noopener" target="_blank">${BI('Book KTX / trains (Korail)','기차 예매 (코레일)')} ↗</a></p>`:''}</section>`:''}
${tips?`<section><h2>${BI('Tips','알아 두면 좋은 점')}</h2><ul>${tips}</ul></section>`:''}
${near?`<section><h2>${BI(`Near ${esc(tn)}`,`${esc(tk)} 근처`)}</h2><p class="ko" style="font-size:13px">${BI('Other town guides close by, straight-line distance. Combine them into one trip.','가까운 다른 동네 가이드예요. 직선거리 기준이니 한 번의 여행으로 묶어 보세요.')}</p><ul class="l">${near}</ul></section>`:''}
<section><h2>${BI(`More of ${esc(rn)}`,`${esc(nk)} 더 보기`)}</h2><nav class="others"><a href="/${id}/">${BI(`${esc(rn)} guide`,`${esc(nk)} 가이드`)}</a>${sib}<a href="/festivals/">${BI('Festivals 2027','2027 축제')}</a></nav></section>
<section class="partner"><h2>${BI(`Represent ${esc(tn)}?`,`${esc(tk)} 담당자이신가요?`)}</h2><p>${BI(`Feature ${esc(tn)}’s sights, local products and projects in clear English, with Shorts on Routemark’s channels.`,`${esc(tk)}의 명소, 특산품, 사업을 쉬운 영어와 루트마크 쇼츠로 해외에 소개해요.`)}</p><a class="btn" href="/advertise/">${BI('See partnership options','제휴 안내 보기')}</a></section>
</main>
<footer><div class="w">© 2027 Routemark Korea · <a href="mailto:info@routemark.kr">info@routemark.kr</a> · <a href="/guides/">${BI('Travel guides','여행 가이드')}</a> · <a href="/about/">${BI('About','소개')}</a><br>${BI('Travel times are typical and can change; check before you travel. Some booking links are affiliate links: we may earn a commission at no extra cost to you. Info checked December 2026.','이동 시간은 보통 기준이며 바뀔 수 있으니 출발 전 확인하세요. 일부 예약 링크는 제휴 링크로, 추가 비용 없이 루트마크에 수수료가 지급될 수 있어요. 2026년 12월 확인.')}</div></footer>
${langJS(koTitle)}
<script>window.RM_TOWN=${JSON.stringify([tn,sp[3],sp[4]])};</script>
${moreEat?EATJS:''}
${money}
</body>
</html>
`;
   fs.mkdirSync(path.join(ROOT,id,x.slug),{recursive:true});fs.writeFileSync(path.join(ROOT,id,x.slug,'index.html'),html);townPages.push(url);townList.push({r:id,s:x.slug,n:tn,k:tk});}}
 const today=new Date().toISOString().slice(0,10);
 // Town guide list for the homepage cards (window.RM_GUIDES in index.html)
 {const T3=require('./town-details-3.js'),G=Object.entries(TD).filter(([n,y])=>!y.auto).sort((a,b)=>(b[0] in T3)-(a[0] in T3)).map(([n,y])=>{const z=(SPOTS[y.r]||[]).find(q=>q[0]===n);return {r:y.r,s:y.slug,n,k:z?z[1]:n,rn:name(y.r),rk:((REG[y.r]&&REG[y.r].ko)||[])[0]||KOS[y.r]||R[y.r].ko};});
  const ip=path.join(ROOT,'index.html'),ix=fs.readFileSync(ip,'utf8'),re=/\/\*RM_GUIDES\*\/[\s\S]*?\/\*\/RM_GUIDES\*\//;
  let nx=re.test(ix)?ix.replace(re,()=>'/*RM_GUIDES*/window.RM_GUIDES='+JSON.stringify(G).replace(/</g,'\\u003c')+';/*/RM_GUIDES*/'):ix;
  // Crawlable links from the homepage to every town guide (the map itself is drawn by JavaScript)
  const tre=/<!--RM_TOWNNAV-->[\s\S]*?<!--\/RM_TOWNNAV-->/;
  const tnav='<!--RM_TOWNNAV--><nav id="tguides" aria-label="Town travel guides"><div class="wrap"><details><summary><b>Town guides · 동네 가이드</b> ('+townList.length+')</summary>'+order.map(id=>{const ts=townList.filter(t=>t.r===id);return ts.length?`<p><a href="/${id}/"><b>${esc(name(id))} <span lang="ko">${esc(KOS[id]||R[id].ko)}</span></b></a> ${ts.map(t=>`<a href="/${id}/${t.s}/">${esc(t.n)} <span lang="ko">${esc(t.k)}</span></a>`).join(' ')}</p>`:'';}).join('')+'</details></div></nav><!--/RM_TOWNNAV-->';
  if(tre.test(nx))nx=nx.replace(tre,()=>tnav);
  if(nx!==ix)fs.writeFileSync(ip,nx);}
 const urls=[SITE+'/'].concat(pages.map(id=>`${SITE}/${id}/`)).concat(townPages).concat([SITE+'/festivals/']).concat(festPages).concat([SITE+'/reviews/',SITE+'/advertise/',SITE+'/privacy/']);
 fs.writeFileSync(path.join(ROOT,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`  <url><loc>${u}</loc><lastmod>${lastmod(path.join(ROOT,u.slice(SITE.length+1),'index.html'),today)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
 console.log('built',pages.length,'region pages');
})().catch(e=>{console.error(e);process.exit(1);});
