/* Auto guide pages for map towns that have no hand-written guide (tools/town-details-*.js).
   A town gets a page only when the official data (tools/tourapi-data.json) has at least
   3 sights, 1 KOGL Type 1 photo and 3 restaurants. Others stay on the list in skippedTowns()
   so thin pages are never published. Text comes only from official data; nothing is invented. */
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const TD=Object.assign({},require('./town-details-1.js'),require('./town-details-2.js'),require('./town-details-3.js'));
const TA=(()=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,'tourapi-data.json'),'utf8')).towns||{};}catch(e){return {};}})();
const OV=(()=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,'tourapi-overview.json'),'utf8'));}catch(e){return {};}})();
function spots(){const s=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');const m=s.match(/const SPOTS=(\{[\s\S]*?\});/);return Function('return '+m[1])();}
// Korean particles that depend on the final consonant (받침)
const bat=w=>{const c=(w||'').trim().slice(-1).charCodeAt(0)-0xAC00;return c>=0&&c<11172?c%28:0;};
const eun=w=>w+(bat(w)?'은':'는'),euro=w=>w+(bat(w)&&bat(w)!==8?'으로':'로');
// Official descriptions, cut to the first sentence or two
const cut=(t,max)=>{if(!t)return '';const s=t.match(/[^.!?]+[.!?]+(\s|$)/g)||[t];let o='';for(const x of s){if((o+x).length>max&&o)break;o+=x;}return (o||t).trim();};
const slugify=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
// Medical-tourism listings (clinics) are not sights
const notMed=o=>!/^EX0508/.test(o.c||'')&&!/의원|치과|피부과|성형|병원|클리닉|의료재단/.test(o.ko);
const ok=t=>{const see=(t.see||[]).filter(notMed);return see.length>=3&&see.some(o=>o.img&&!(o.kb>600))&&(t.eat||[]).length>=3;};
function all(){const S=spots(),out=[];
 for(const [r,l] of Object.entries(S))l.forEach((s,i)=>{const [tn,tk,tag,lat]=s;if(!lat||(TD[tn]&&TD[tn].r===r))return;
  const t=TA[r+'|'+tn]||{};const sights=(t.see||[]).filter(notMed).sort((a,b)=>(b.img&&!(b.kb>600)?2:0)+(b.en?1:0)-((a.img&&!(a.kb>600)?2:0)+(a.en?1:0))).slice(0,4);
  out.push({tn,tk,tag,r,i,slug:slugify(tn),sights,ok:ok(t),n:{see:(t.see||[]).length,photos:(t.see||[]).filter(o=>o.img).length,eat:(t.eat||[]).length}});});
 return out;}
const autoTowns=()=>all().filter(a=>a.ok);
const skippedTowns=()=>all().filter(a=>!a.ok);
// TD-style entries for build-regions.js. tagKo: Korean tag of the town (from the map data)
/* Korean text for sights that TourAPI lists only in English (ids starting with 'e'), translated from the English overview. */
const OVKO={
 e2946714:'김포 중앙공원에는 초화원과 자생식물을 주제로 한 야생화 정원이 있어요.',
 e822959:'청계산 남쪽 태봉 아래에 있는 절로, 불상에 드물게 피는 우담바라가 발견된 곳으로 알려졌어요.',
 e3006925:'1953년에 완공된 인공 호수로, 청계산·백운산·모락산이 병풍처럼 둘러싼 평지에 있어요.',
 e4016993:'아이들이 자연 속에서 놀며 생태 감수성을 기를 수 있는 체험 공간으로, 전시관과 여러 프로그램이 있어요.'};
function autoDetails(tagKo,regionName,regionKo){const o={};
 for(const a of autoTowns()){const tko=tagKo(a)||a.tag;
  o[a.tn]={slug:a.slug,r:a.r,auto:true,
   intro:`${a.tn} (${a.tk}) is in ${regionName(a.r)}, known for ${a.tag.charAt(0).toLowerCase()+a.tag.slice(1)}. Below are the sights, places to eat and festivals that the Korea Tourism Organization lists around here, with official photos.`,
   introKo:`${eun(a.tk)} ${regionKo(a.r)}에 있고, ${euro(tko)} 알려져 있어요. 아래는 한국관광공사가 이 주변에 올려 둔 볼거리, 식당, 축제를 공식 사진과 함께 모은 거예요.`,
   see:a.sights.map(s=>{const eid=String(s.id).startsWith('e')?String(s.id).slice(1):s.eid;return [s.en||'',s.ko,cut((eid&&OV['e'+eid])||'',220),cut(OVKO[s.id]||(String(s.id).startsWith('e')?'':OV[s.id])||'',130)];}),
   dish:[],tips:[]};}
 return o;}
module.exports={notMed,autoTowns,skippedTowns,autoDetails,slugify};
