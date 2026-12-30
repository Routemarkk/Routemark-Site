/* Import official tourism data (Korea Tourism Organization TourAPI 4.0, data.go.kr, free, KOGL) for town guide pages.
   Run from the repo root:   TOUR_API_KEY=... node tools/tourapi-import.js [--all]
   The key is read from the environment only. Never commit it or paste it anywhere.
   Without --all it covers towns that have a guide page (tools/town-details-*.js); --all covers every town on the map.
   Writes tools/tourapi-data.json, which tools/build-regions.js reads on its next run.
   Photos: only images marked cpyrhtDivCd "Type1" (KOGL Type 1, credit required) are kept; Type3 and unmarked are dropped. */
const fs=require('fs'),path=require('path'),https=require('https');
const ROOT=path.join(__dirname,'..');
const KEY=process.env.TOUR_API_KEY;
if(!KEY){console.error('TOUR_API_KEY is not set. Nothing was fetched.');process.exit(1);}
const ALL=process.argv.includes('--all');
// --eat: refresh only restaurants (up to 60 per town, with food type) for every town on the map, keeping other data
const EAT=process.argv.includes('--eat');
// --see: sights and festivals for map towns that have none yet (no guide page), keeping other data
const SEE=process.argv.includes('--see');
const MERGE=EAT||SEE;
const TD=Object.assign({},require('./town-details-1.js'),require('./town-details-2.js'),require('./town-details-3.js'));

// Town list with coordinates, taken from index.html (SPOTS: [name, nameKo, tag, lat, lng])
function spots(){const s=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');const m=s.match(/const SPOTS=(\{[\s\S]*?\});/);if(!m)throw new Error('SPOTS not found in index.html');return Function('return '+m[1])();}
const KEYQ=KEY.includes('%')?KEY:encodeURIComponent(KEY);
async function get(svc,op,params){for(let i=0;;i++){try{return await get1(svc,op,params);}catch(e){if(i>=6||!/connect|reset|timeout|ECONN|socket/i.test(e.message))throw e;await new Promise(r=>setTimeout(r,5000*(i+1)));}}}
function get1(svc,op,params){const q=Object.entries(Object.assign({MobileOS:'ETC',MobileApp:'Routemark',_type:'json'},params)).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
 const url=`https://apis.data.go.kr/B551011/${svc}/${op}?serviceKey=${KEYQ}&${q}`;
 return new Promise((res,rej)=>{https.get(url,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>{try{const j=JSON.parse(d);const h=(j.response&&j.response.header)||{};if(h.resultCode&&h.resultCode!=='0000')return rej(new Error(op+': '+h.resultMsg));
  if(!j.response)return rej(new Error(op+': '+d.slice(0,200)));const it=(j.response.body.items||{}).item||[];res(Array.isArray(it)?it:[it]);}catch(e){rej(new Error(op+': '+d.slice(0,200)));}});}).on('error',rej);});}
// A position-only match must share a name part with the romanised Korean name, or it is dropped
const {roman}=require('./eat-list.js');
const toks=v=>v.toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(w=>w.length>=3);
const alike=(ko,en)=>{const a=toks(roman(ko)),b=toks(en);return a.some(u=>b.some(v=>u.slice(0,4)===v.slice(0,4)||u.startsWith(v)||v.startsWith(u)));};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const km=(a,b,c,d)=>{const r=Math.PI/180,h=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(h));};
const img=u=>u?u.replace(/^http:\/\//,'https://'):'';
function item(x){return{id:x.contentid,t:x.title,addr:x.addr1||'',lat:+x.mapy,lng:+x.mapx,img:x.cpyrhtDivCd==='Type1'?img(x.firstimage):'',lic:x.cpyrhtDivCd||'',c:x.lclsSystm3||''};}
// Korean content type -> English content type
const TYPES=[['see',12,76],['eat',39,82],['fest',15,85]];

(async()=>{const SP=spots(),old=(()=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,'tourapi-data.json'),'utf8')).towns||{};}catch(e){return {};}})(),out={source:'Korea Tourism Organization TourAPI 4.0 (data.go.kr), KOGL Type 1 photos only',fetched:new Date().toISOString().slice(0,10),towns:{}};
 let calls=0;
 for(const [rid,list] of Object.entries(SP))for(const s of list){const [tn,tk,,lat,lng]=s;if(!lat||(!ALL&&!MERGE&&!(TD[tn]&&TD[tn].r===rid)))continue;if(SEE&&old[rid+'|'+tn]&&old[rid+'|'+tn].see)continue;
  const radius=/^(seoul|busan|daegu|incheon|gwangju|daejeon|ulsan)$/.test(rid)?2000:5000,t=MERGE?Object.assign({},old[rid+'|'+tn]||{}):{},rows=EAT?60:20;
  for(const [k,ko,en] of (EAT?TYPES.filter(x=>x[0]==='eat'):SEE?TYPES.filter(x=>x[0]!=='eat'):TYPES)){
   const [K,E]=await Promise.all([get('KorService2','locationBasedList2',{mapX:lng,mapY:lat,radius,contentTypeId:ko,arrange:'E',numOfRows:rows,pageNo:1}),
                                  get('EngService2','locationBasedList2',{mapX:lng,mapY:lat,radius,contentTypeId:en,arrange:'E',numOfRows:rows,pageNo:1}).catch(()=>[])]);calls+=2;
   const ek=E.map(item);
   // Pair each Korean entry with the English entry at (almost) the same spot
   // English titles usually end with the Korean name in brackets: match on that first, then on position
   const nk=v=>v.replace(/\s|\[.*?\]|\([^()]*\)/g,'');
   const KP=/\s*\(((?:[^()]|\([^()]*\))*[가-힣](?:[^()]|\([^()]*\))*)\)\s*$/;
   const koIn=y=>{const m=y.t.match(KP);return m?nk(m[1]):'';};
   const enT=y=>y.t.replace(KP,'').replace(/\s*\[.*?\]/g,'').trim();
   const used=new Set();
   t[k]=K.map(item).map(x=>{const c=nk(x.t);let e=ek.find(y=>!used.has(y.id)&&koIn(y)&&koIn(y)===c)||ek.filter(y=>!used.has(y.id)&&km(x.lat,x.lng,y.lat,y.lng)<0.15&&alike(x.t,enT(y))).sort((a,b)=>km(x.lat,x.lng,a.lat,a.lng)-km(x.lat,x.lng,b.lat,b.lng))[0];if(e)used.add(e.id);
    return{ko:x.t,en:e?enT(e):'',addr:x.addr,addrEn:e?e.addr:'',lat:x.lat,lng:x.lng,img:x.img||(e&&e.img)||'',id:x.id,eid:e?e.id:'',c:x.c||(e&&e.c)||''};});
   // English-only entries (no Korean match nearby): keep them, the Korean name comes from the brackets
   for(const e of ek)if(!used.has(e.id)){const m=e.t.match(KP);if(!m)continue;const ko=m[1].trim();if(t[k].some(x=>x.ko.replace(/\s/g,'')===ko.replace(/\s/g,'')))continue;
    t[k].push({ko,en:enT(e),addr:'',addrEn:e.addr,lat:e.lat,lng:e.lng,img:e.img,id:'e'+e.id,c:e.c});}
   await sleep(150);}
  out.towns[rid+'|'+tn]=t;if(MERGE){old[rid+'|'+tn]=t;fs.writeFileSync(path.join(__dirname,'tourapi-data.json'),JSON.stringify(Object.assign({},out,{towns:old}),null,1));}console.log(rid,tn,'see',(t.see||[]).length,'eat',(t.eat||[]).length,'fest',(t.fest||[]).length,'photos',(t.see||[]).filter(x=>x.img).length);}
 if(MERGE)for(const k in old)if(!out.towns[k])out.towns[k]=old[k];
 fs.writeFileSync(path.join(__dirname,'tourapi-data.json'),JSON.stringify(out,null,1));
 console.log('done:',Object.keys(out.towns).length,'towns,',calls,'API calls. Now run: node tools/build-regions.js');
})().catch(e=>{console.error('Stopped:',e.message);process.exit(1);});
