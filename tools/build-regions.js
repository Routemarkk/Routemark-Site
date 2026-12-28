/* Builds static, crawlable region guide pages (/<region>/index.html) from the data in index.html.
   Run from the repo root:  node tools/build-regions.js
   Needs Playwright (headless Chromium) to read the data exactly as the site defines it. */
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),SITE='https://routemark.kr';
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const hook='\nwindow.__D={R,SPOTS,STAY,SD,SK,META,T,PROJ,SIG,GOVD,GOVID,GOVTOUR,order};\n';
const at=src.indexOf('\nconst order=');const end=src.indexOf('\n',at+1);
if(at<0)throw new Error('order not found');
const patched=src.slice(0,end)+hook+src.slice(end);
const money=(src.match(/<script id="rm-money">[\s\S]*?<\/script>/)||[''])[0];
const form=(src.match(/https:\/\/docs\.google\.com\/forms\/[^"'\s<]+/)||[''])[0];
const icon=(src.match(/<link rel="icon"[^>]*>/)||[''])[0];
const SHORTS={};{const m=src.match(/const SHORTS=window\.RM_SHORTS=\{([\s\S]*?)\};/);if(m)for(const x of m[1].matchAll(/"([a-z-]+)":"(https:\/\/www\.youtube\.com\/shorts\/[A-Za-z0-9_-]+)"/g))SHORTS[x[1]]=x[2];}
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=encodeURIComponent;
const FEST=require('./festivals-data.js');
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const festSearch=f=>'https://www.google.com/search?q='+enc(f.ko+' 2027');
const festLi=(f,withRegion)=>`<li><b>${esc(f.en)}</b> <span class="ko">${esc(f.ko)}</span><small>${f.status==='confirmed'?'<span class="ok">2027 dates confirmed</span>':'<span class="tba">Expected</span>'} ${esc(f.when)} · ${esc(f.town)}${withRegion?` · <a href="/${f.r}/">${esc(withRegion)}</a>`:''}</small><p>${esc(f.d)}</p><p class="fl">${f.src?`<a href="${esc(f.src)}" rel="noopener" target="_blank">${f.status==='confirmed'?'Date source':'Source'} ↗</a> · `:''}<a href="${festSearch(f)}" rel="noopener" target="_blank">Check latest dates ↗</a></p></li>`;
(async()=>{
 const tmp=path.join(require('os').tmpdir(),'rm-build-'+process.pid+'.html');fs.writeFileSync(tmp,patched);
 const b=await chromium.launch();const p=await b.newPage();
 await p.route(/^https?:/,r=>r.abort());
 await p.goto('file://'+tmp);await p.waitForFunction(()=>window.__D);
 const D=await p.evaluate(()=>JSON.parse(JSON.stringify(window.__D)));
 await b.close();fs.unlinkSync(tmp);
 const {R,SPOTS,STAY,SD,SK,META,T,PROJ,SIG,GOVD,GOVID,GOVTOUR,order}=D;
 const name=id=>id==='north-jeolla'?'Jeonbuk':R[id].en;
 const KL=q=>'https://www.klook.com/search/result/?query='+enc(q);
 const BK=q=>'https://www.booking.com/searchresults.html?ss='+enc(q);
 const NV=q=>'https://map.naver.com/p/search/'+enc(q);
 const GM=q=>'https://www.google.com/maps/search/?api=1&query='+enc(q);
 const ck=id=>R[id].ko;
 const pages=[];
 for(const id of order){const r=R[id],n=name(id),g=GOVD[(GOVID&&GOVID[id])||id];
  const q=r.q+', South Korea';
  const title=`${n} travel guide: what to eat, see & where to stay | Routemark Korea`;
  const desc=(r.why||'').slice(0,155).replace(/\s+\S*$/,'')+'…';
  const ktx=id==='jeju'?['Flights to Jeju','https://www.google.com/travel/flights?q=Flights%20to%20Jeju']:id==='ulleung-dokdo'?['Ferry info','https://www.ulleungdo.go.kr']:['Book KTX (Korail)','https://www.letskorail.com/ebizbf/EbizbfForeign_pr16100.do?gubun=1'];
  const sights=(r.see||[]).map(s=>`<li><b>${esc(s)}</b>${SK[s]?` <span class="ko">${esc(SK[s])}</span>`:''}${SD[s]?`<p>${esc(SD[s])}</p>`:''}</li>`).join('');
  const towns=(SPOTS[id]||[]).map(s=>`<li><b>${esc(s[0])}</b> <span class="ko">${esc(s[1])}</span><p>${esc(s[2])}</p></li>`).join('');
  const eat=(r.eat||[]).map(e=>{const m=META[e[1]]||[];return `<li><a href="${GM(e[1]+' '+ck(id))}" rel="noopener" target="_blank"><b>${esc(e[0])}</b></a> <span class="ko">${esc(e[1])}</span><small>${esc(e[2])}${m[0]&&T[m[0]]?' · '+esc(T[m[0]]):''}</small><p>${esc(m[1]||e[3]||'')}</p><a href="${NV(e[1]+' '+ck(id))}" rel="noopener" target="_blank" style="font-size:13px">Naver Map</a></li>`;}).join('');
  const stays=(STAY[id]||[]).map(a=>`<li><a href="${BK(a[0]+', '+q)}" rel="noopener sponsored" target="_blank"><b>${esc(a[0])}</b><span>${esc(a[1])}</span><i>Find hotels ↗</i></a></li>`).join('');
  const proj=(PROJ[id]||[]).map(x=>`<li><b>${esc(x[0])}</b><small>${esc(x[1])} · ${esc(x[3])}</small><p>${esc(x[2])}</p></li>`).join('');
  const fest=FEST.list.filter(f=>f.r===id).sort((a,b)=>a.m-b.m).map(f=>festLi(f)).join('');
  const others=order.filter(o=>o!==id).map(o=>`<a href="/${o}/">${esc(name(o))}</a>`).join('');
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
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>
<style>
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
ul.l{list-style:none;padding:0;margin:0;display:grid;gap:12px}ul.l li p{margin:2px 0 0;color:var(--mute)}ul.l small{display:block;color:var(--mute)}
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
<header><div class="w"><a class="logo" href="/">Routemark<span>Korea</span></a><a class="btn b2" href="/#${id}">Open the map</a></div></header>
<div class="hero"><div class="w">
<div class="crumb"><a href="/">Korea</a> › ${esc(n)}</div>
<h1>${esc(n)}<span class="ko">${esc(r.ko)}</span></h1>
<span class="sig">${esc(SIG[id]||'')}</span>
<p>${esc(r.why)}</p>
<a class="btn b1" href="/#${id}">Explore ${esc(n)} on the interactive map</a><a class="btn b2" href="${BK(q)}" rel="noopener sponsored" target="_blank">Hotels in ${esc(n)} ↗</a>${SHORTS[id]?`<a class="btn b2" href="${SHORTS[id]}" rel="noopener" target="_blank">▶ Watch the ${esc(n)} Short</a>`:''}
</div></div>
<main class="w">
${towns?`<section><h2>Towns to know in ${esc(n)}</h2><ul class="l">${towns}</ul></section>`:''}
<section><h2>Top things to see</h2><ul class="l">${sights}</ul>${(r.do||[]).length?`<h3>Don’t miss</h3><ul>${r.do.map(d=>`<li>${esc(d)}</li>`).join('')}</ul>`:''}<p><a class="btn" style="background:var(--card)" href="${KL(r.q)}" rel="noopener sponsored" target="_blank">Tours &amp; tickets in ${esc(n)} ↗</a></p></section>
${fest?`<section id="festivals"><h2>Festivals in ${esc(n)} (2027)</h2><ul class="l">${fest}</ul><p class="ko" style="font-size:13px">“Expected” means the 2027 dates are not announced yet; timing is based on past years. <a href="/festivals/">See the full 2027 festival calendar</a></p></section>`:''}
<section><h2>What to eat in ${esc(n)}</h2>${(r.food||[]).length?`<p><b>Local specialties:</b> ${r.food.map(esc).join(' · ')}</p>`:''}${eat?`<ul class="l">${eat}</ul><p class="ko" style="font-size:14px">Names open Google Maps. Use Naver Map for walking and driving directions in Korea.</p>`:''}</section>
<section><h2>Where to stay in ${esc(n)}</h2><p>${esc(r.stay||'')}</p>${stays?`<div class="grid stay">${stays}</div>`:''}<p class="otas"><a href="${BK(q)}" rel="noopener sponsored" target="_blank">Booking.com</a><a href="https://www.expedia.com/Hotel-Search?destination=${enc(q)}" rel="noopener sponsored" target="_blank">Expedia</a><a href="https://www.hotels.com/Hotel-Search?destination=${enc(q)}" rel="noopener sponsored" target="_blank">Hotels.com</a></p></section>
<section><h2>Getting to ${esc(n)}</h2><p>${esc(r.go||'')}</p><p><a class="btn" style="background:var(--blue);color:#fff" href="${ktx[1]}" rel="noopener" target="_blank">${ktx[0]} ↗</a></p></section>
<section><h2>Before you go</h2><div class="grid kit">
<a href="${KL('Korea eSIM')}" rel="noopener sponsored" target="_blank"><b>📶 Korea eSIM &amp; data</b><small>Maps and translation work the moment you land.</small><i>See options ↗</i></a>
<a href="${KL('WOWPASS T-money card')}" rel="noopener sponsored" target="_blank"><b>💳 T-money / WOWPASS</b><small>One card for subway, buses and taxis.</small><i>See options ↗</i></a>
<a href="${KL('Korea Rail Pass')}" rel="noopener sponsored" target="_blank"><b>🚄 Korea Rail Pass</b><small>Unlimited KTX for foreign visitors.</small><i>See options ↗</i></a>
<a href="${KL('Incheon airport transfer')}" rel="noopener sponsored" target="_blank"><b>🚐 Airport pickup</b><small>For late arrivals or lots of luggage.</small><i>See options ↗</i></a>
</div></section>
${proj?`<section><h2>What ${esc(n)} is building</h2><ul class="l">${proj}</ul></section>`:''}
${g?`<section><h2>Official info</h2><dl class="facts"><div><dt>Government</dt><dd>${esc(g[0])}</dd></div><div><dt>Leader</dt><dd>${esc(g[4])}</dd></div><div><dt>Population</dt><dd>${esc(g[6])}</dd></div><div><dt>Area</dt><dd>${esc(g[7])}</dd></div></dl><p>${esc(g[12]||'')}</p><p>${g[10]?`<a href="${esc(g[10])}" rel="noopener" target="_blank">Official website ↗</a>${/ulleung\.go\.kr/.test(g[10])?' <small>(this site may block visitors outside Korea)</small>':''}`:''} ${GOVTOUR[id]||g[11]?` · <a href="${esc(GOVTOUR[id]||g[11])}" rel="noopener" target="_blank">Tourism site ↗</a>`:''}</p><p class="ko" style="font-size:13px">Leaders elected June 2026; population rounded (2025). Checked December 2026.</p></section>`:''}
<section class="partner"><h2>Represent ${esc(n)}?</h2><p>Feature ${esc(n)}’s flagship projects, local products, companies and investment opportunities in clear English, with Shorts on Routemark’s channels. ${esc(r.ko)}의 역점사업·특산품·기업을 영어로 소개합니다.</p><a class="btn" href="mailto:info@routemark.kr?subject=${enc('Routemark partnership: '+n)}">Partner with Routemark</a>${form?` <a class="btn" style="background:var(--card);color:var(--red)" href="${esc(form)}" rel="noopener" target="_blank">English Shorts pack · $490 ↗</a>`:''}</section>
<section><h2>More of Korea</h2><nav class="others">${others}</nav></section>
</main>
<footer><div class="w">© 2026 Routemark Korea · <a href="mailto:info@routemark.kr">info@routemark.kr</a><br>Some booking links are affiliate links: we may earn a commission at no extra cost to you. Bookings are made on the partner’s site. Info checked December 2026; confirm details before you travel.</div></footer>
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
  const ev=FEST.list.filter(f=>f.s).map(f=>({"@context":"https://schema.org","@type":"Event","name":f.en,"alternateName":f.ko,"startDate":f.s,"endDate":f.e,"eventAttendanceMode":"https://schema.org/OfflineEventAttendanceMode","eventStatus":"https://schema.org/EventScheduled","location":{"@type":"Place","name":f.town+', South Korea',"address":{"@type":"PostalAddress","addressLocality":f.town,"addressCountry":"KR"}},"description":f.d}));
  const title='Korea festivals 2027: month-by-month calendar | Routemark Korea';
  const desc='Korean festivals in 2027 by month, from ice fishing in January to lantern festivals in autumn. Confirmed dates are marked; the rest show when they are usually held.';
  // provinces first, then the big cities (Sam 2026-12-28: "큰 도가 먼저")
  const PROVS=['gyeonggi','gangwon','north-chungcheong','south-chungcheong','north-jeolla','south-jeolla','north-gyeongsang','south-gyeongsang','jeju'];
  const KOS={gyeonggi:'경기',gangwon:'강원','north-chungcheong':'충북','south-chungcheong':'충남','north-jeolla':'전북','south-jeolla':'전남','north-gyeongsang':'경북','south-gyeongsang':'경남',jeju:'제주',seoul:'서울',busan:'부산',daegu:'대구',incheon:'인천',gwangju:'광주',daejeon:'대전',ulsan:'울산',sejong:'세종','ulleung-dokdo':'울릉·독도'};
  const has=id=>FEST.list.some(f=>f.r===id);
  const pList=PROVS.filter(has),cList=order.filter(id=>!PROVS.includes(id)&&has(id));
  const opt=id=>`<option value="${id}">${esc(name(id))} · ${KOS[id]||''}</option>`;
  const regionOpts=`<optgroup label="Provinces · 도">${pList.map(opt).join('')}</optgroup><optgroup label="Cities · 시">${cList.map(opt).join('')}</optgroup>`;
  const chip=id=>`<button type="button" class="rc" data-r="${id}">${esc(name(id))} <span class="ko">${KOS[id]||''}</span></button>`;
  const regionChips=`<div class="rchips"><button type="button" class="rc on" data-r="">All · 전체</button></div><div class="rchips"><b>Provinces · 도</b>${pList.map(chip).join('')}</div><div class="rchips"><b>Cities · 시</b>${cList.map(chip).join('')}</div>`;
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
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap" rel="stylesheet">
${ev.length?`<script type="application/ld+json">${JSON.stringify(ev).replace(/</g,'\\u003c')}</script>`:''}
${css}
<style>.months{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 4px}.months a{padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.16);color:#fff;text-decoration:none;font-weight:600;font-size:14px;border:1px solid rgba(255,255,255,.4)}.months a.off{opacity:.45}
.flt{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:15px}.flt select{font:inherit;padding:7px 10px;border-radius:10px;border:1px solid var(--line)}.flt label{display:flex;gap:6px;align-items:center}
.rchips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}.rchips b{font-size:13px;color:var(--mute);margin-right:4px;min-width:96px}.rc{font:inherit;font-size:14px;font-weight:600;padding:6px 12px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}.rc .ko{font-size:12px}.rc.on{background:var(--blue);border-color:var(--blue);color:#fff}.rc.on .ko{color:#dfe5ff}</style>
</head>
<body>
<header><div class="w"><a class="logo" href="/">Routemark<span>Korea</span></a><a class="btn b2" href="/">Open the map</a></div></header>
<div class="hero"><div class="w">
<div class="crumb"><a href="/">Korea</a> › Festivals 2027</div>
<h1>Korea festivals 2027<span class="ko">2027 축제 달력</span></h1>
<p>${FEST.list.length} festivals across Korea, month by month. Plan your trip around ice fishing, cherry blossoms, mud, lanterns and fireworks.</p>
<nav class="months">${byM.map(([mn,l],i)=>`<a href="#m${i+1}"${l.length?'':' class="off"'}>${mn.slice(0,3)}</a>`).join('')}</nav>
</div></div>
<main class="w">
<section><p style="margin:0 0 10px"><span class="ok">2027 dates confirmed</span> ${nConf} festivals have announced their 2027 dates. <span class="tba">Expected</span> means the 2027 dates are not announced yet, so we show when the festival is usually held, based on past years. We update this page when dates are announced. Always check the latest dates before you book.</p>
<h2 style="font-size:20px;margin:6px 0 8px">Browse by region · 지역별 축제</h2>${regionChips}<div class="flt"><label>Region · 지역 <select id="fr"><option value="">All of Korea · 전체</option>${regionOpts}</select></label><label><input type="checkbox" id="fc"> Confirmed dates only · 날짜 확정만</label></div></section>
${byM.filter(([,l])=>l.length).map(([mn,l])=>`<section id="m${MON.indexOf(mn)+1}" class="mon"><h2>${mn}</h2><ul class="l">${l.map(f=>festLi(f,name(f.r)).replace('<li>',`<li data-r="${f.r}" data-c="${f.status==='confirmed'?1:0}">`)).join('')}</ul></section>`).join('\n')}
<p id="none" hidden>No festivals match this filter.</p>
<section><h2>Plan the rest of your trip</h2><nav class="others">${order.map(o=>`<a href="/${o}/">${esc(name(o))}</a>`).join('')}</nav></section>
<section class="partner"><h2>Run a festival in Korea?</h2><p>Send us your 2027 dates and official page and we will update the listing. 축제 날짜와 공식 안내 페이지를 보내 주시면 반영합니다.</p><a class="btn" href="mailto:info@routemark.kr?subject=${enc('2027 festival dates')}">Send festival dates</a></section>
</main>
<footer><div class="w">© 2026 Routemark Korea · <a href="mailto:info@routemark.kr">info@routemark.kr</a><br>Festival information checked ${new Date(FEST.checked+'T00:00:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'})}. Dates can change; confirm with the organizer before you travel.</div></footer>
<script>(function(){var r=document.getElementById('fr'),c=document.getElementById('fc');function go(){var any=0;document.querySelectorAll('.mon').forEach(function(s){var n=0;s.querySelectorAll('li[data-r]').forEach(function(li){var ok=(!r.value||li.dataset.r===r.value)&&(!c.checked||li.dataset.c==='1');li.hidden=!ok;if(ok)n++;});s.hidden=!n;any+=n;});document.getElementById('none').hidden=!!any;}var cs=document.querySelectorAll('.rc');function mark(){cs.forEach(function(b){b.classList.toggle('on',b.dataset.r===r.value);});}cs.forEach(function(b){b.onclick=function(){r.value=b.dataset.r;go();mark();var m=document.querySelector('.mon:not([hidden])');if(m&&b.dataset.r)m.scrollIntoView({behavior:'smooth',block:'start'});};});r.onchange=function(){go();mark();};c.onchange=go;function fromHash(){var h=(location.hash.match(/^#r=([a-z-]+)/)||[])[1];if(h&&r.querySelector('option[value="'+h+'"]')){r.value=h;go();mark();}}fromHash();window.addEventListener('hashchange',fromHash);})();</script>
${money}
</body>
</html>
`;
  fs.mkdirSync(path.join(ROOT,'festivals'),{recursive:true});fs.writeFileSync(path.join(ROOT,'festivals','index.html'),page);}
 const today=new Date().toISOString().slice(0,10);
 const urls=[SITE+'/'].concat(pages.map(id=>`${SITE}/${id}/`)).concat([SITE+'/festivals/',SITE+'/privacy/']);
 fs.writeFileSync(path.join(ROOT,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
 console.log('built',pages.length,'region pages');
})().catch(e=>{console.error(e);process.exit(1);});
