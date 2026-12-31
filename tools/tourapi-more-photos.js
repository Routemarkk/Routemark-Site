/* Extra official photos for guide pages with fewer than 6 usable photos: asks TourAPI detailImage2 for each
   sight's other images and keeps only KOGL Type 1 ones. Saved as towns[key].pics in tools/tourapi-data.json.
   Run from the repo root: TOUR_API_KEY=... node tools/tourapi-more-photos.js   then node tools/tourapi-photo-sizes.js */
const fs=require('fs'),path=require('path'),https=require('https');
const KEY=process.env.TOUR_API_KEY;if(!KEY){console.error('TOUR_API_KEY is not set. Nothing was fetched.');process.exit(1);}
const KEYQ=KEY.includes('%')?KEY:encodeURIComponent(KEY);
const P=path.join(__dirname,'tourapi-data.json'),J=JSON.parse(fs.readFileSync(P,'utf8'));
const TD=Object.assign({},require('./town-details-1.js'),require('./town-details-2.js'),require('./town-details-3.js'));
const {notMed,autoTowns}=require('./town-auto.js');
// extra map towns can be named on the command line, e.g. busan|Gijang
const keys=Object.entries(TD).map(([n,x])=>x.r+'|'+n).concat(autoTowns().map(t=>t.r+'|'+t.tn)).concat(process.argv.slice(2));
const usable=o=>o.img&&!(o.kb>600);
function get1(id){const url=`https://apis.data.go.kr/B551011/KorService2/detailImage2?serviceKey=${KEYQ}&MobileOS=ETC&MobileApp=Routemark&_type=json&contentId=${id}&imageYN=Y&numOfRows=20&pageNo=1`;
 return new Promise((res,rej)=>{https.get(url,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>{try{const j=JSON.parse(d);const it=((j.response.body||{}).items||{}).item||[];res(Array.isArray(it)?it:[it]);}catch(e){rej(new Error('detailImage2: '+d.slice(0,120)));}});}).on('error',rej);});}
async function get(id){for(let i=0;;i++){try{return await get1(id);}catch(e){if(i>=6)throw e;await new Promise(r=>setTimeout(r,5000*(i+1)));}}}
(async()=>{let calls=0;
 for(const k of keys){const t=J.towns[k];if(!t)continue;const see=(t.see||[]).filter(notMed);
  const have=new Set(see.filter(usable).map(o=>o.img));t.pics=(t.pics||[]).filter(p=>!have.has(p.img));
  let n=have.size+t.pics.filter(usable).length,tried=0;
  for(const o of see){if(n>=6||tried>=8)break;if(String(o.id).startsWith('e'))continue;tried++;calls++;
   for(const im of await get(o.id)){if(im.cpyrhtDivCd!=='Type1'||!im.originimgurl)continue;const img=im.originimgurl.replace(/^http:/,'https:');
    if(have.has(img)||t.pics.some(p=>p.img===img))continue;t.pics.push({img,ko:o.ko,en:o.en||'',id:o.id});n++;if(n>=8)break;}}
  console.log(k,'photos now',n);}
 fs.writeFileSync(P,JSON.stringify(J,null,1));console.log('done,',calls,'API calls');
})().catch(e=>{fs.writeFileSync(P,JSON.stringify(J,null,1));console.error('Stopped:',e.message);process.exit(1);});
