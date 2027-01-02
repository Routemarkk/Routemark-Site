/* Share images (1200x630) for the pages we send to partners: /og/<name>.jpg.
   Run from the repo root: node tools/make-og.js   (needs Playwright + Chromium). Photo credits are drawn on the image. */
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const ROOT=process.cwd();
const CARDS=[
 {name:'gokseong',kick:'South Jeolla · KTX 2h from Seoul',title:'Gokseong',sub:'Steam trains, roses and the Seomjingang',ko:'곡성: 증기기관차 · 장미 · 섬진강',
  img:'https://tong.visitkorea.or.kr/cms/resource/47/3532347_image2_1.jpg',credit:'Photo: Korea Tourism Organization, Seomjingang Train Village (KOGL Type 1)'},
 {name:'daegu-markets',kick:'Daegu · walkable from the KTX',title:'Daegu’s traditional markets',sub:'Gyodong · Seomun · Chilseong · Yangnyeongsi',ko:'대구 전통시장, 구역별로 보기',chips:['Dawn markets','Night markets','Since 1658','45 markets']},
 {name:'advertise',kick:'For cities, counties and tourism offices',title:'Be seen while travelers plan their Korea trip',sub:'Region pages, English Shorts and visitor quests',ko:'지자체·관광 기관 협력 안내'},
 {name:'quest',kick:'Routemark Quest',title:'Walk the route, take home a city card',sub:'Photo mission, checked at the tourist information center',ko:'루트마크 퀘스트: 방문 미션과 도시 카드',
  img:'data:image/webp;base64,'+fs.readFileSync(path.join(ROOT,'quest/card-gokseong.webp')).toString('base64'),fit:'contain'}];
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function page(c){const photo=c.img?`<div class="ph ${c.fit||''}" style="background-image:url('${c.img}')"></div>`:'';
 const chips=(c.chips||[]).map(x=>`<span>${esc(x)}</span>`).join('');
 return `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@600;700;800&family=Noto+Sans+KR:wght@500;700&display=swap" rel="stylesheet"><style>
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#081243;color:#fff;font-family:"Inter Tight","Noto Sans KR",sans-serif;position:relative;overflow:hidden}
.t{position:absolute;left:64px;top:56px;bottom:56px;width:${c.img?600:1060}px;display:flex;flex-direction:column}
.logo{font-weight:700;font-size:30px}.logo span{background:#D63E28;font-size:16px;padding:4px 12px;border-radius:999px;margin-left:10px;vertical-align:middle}
.k{margin-top:auto;font-size:24px;font-weight:600;color:#9fb0ff}h1{font-size:${c.title.length>30?62:76}px;line-height:1.05;font-weight:800;margin:12px 0 16px;letter-spacing:-.01em}
.s{font-size:28px;font-weight:600;color:#dfe5ff}.ko{font-family:"Noto Sans KR";font-size:26px;font-weight:700;color:#fff;margin-top:14px;opacity:.9}
.u{margin-top:auto;font-size:22px;font-weight:600;color:#9fb0ff}.chips{display:flex;gap:10px;margin-top:22px}.chips span{border:2px solid rgba(255,255,255,.35);border-radius:999px;padding:6px 16px;font-size:20px;font-weight:600}
.ph{position:absolute;right:0;top:0;width:520px;height:630px;background-size:cover;background-position:center}.ph.contain{background-size:auto 82%;background-repeat:no-repeat;background-color:#0d1a5c}
.cr{position:absolute;right:12px;bottom:8px;font:500 13px "Inter Tight",sans-serif;color:#fff;text-shadow:0 1px 3px #000;opacity:.9}
.bar{position:absolute;left:0;top:0;width:12px;height:630px;background:#D63E28}
</style></head><body><div class="bar"></div>${photo}<div class="t"><div class="logo">Routemark<span>Korea</span></div><div class="k">${esc(c.kick)}</div><h1>${esc(c.title)}</h1><div class="s">${esc(c.sub)}</div><div class="ko">${esc(c.ko)}</div>${chips?`<div class="chips">${chips}</div>`:''}<div class="u">routemark.kr</div></div>${c.credit?`<div class="cr">${esc(c.credit)}</div>`:''}</body></html>`;}
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:630}});fs.mkdirSync(path.join(ROOT,'og'),{recursive:true});
 for(const c of CARDS){await p.setContent(page(c),{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:path.join(ROOT,'og',c.name+'.jpg'),type:'jpeg',quality:85});console.log('og/'+c.name+'.jpg');}
 await b.close();})();
