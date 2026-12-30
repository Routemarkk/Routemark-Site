/* Short official descriptions (TourAPI detailCommon2 overview) for the top sights of towns that
   have no hand-written guide but enough official data for an auto guide page (see build-regions.js).
   Run from the repo root: TOUR_API_KEY=... node tools/tourapi-overview.js   (key from the environment only)
   Writes tools/tourapi-overview.json: { "<contentid>": "first sentences" }. Already fetched ids are skipped. */
const fs=require('fs'),path=require('path'),https=require('https');
const KEY=process.env.TOUR_API_KEY;if(!KEY){console.error('TOUR_API_KEY is not set. Nothing was fetched.');process.exit(1);}
const KEYQ=KEY.includes('%')?KEY:encodeURIComponent(KEY);
const {autoTowns}=require('./town-auto.js');
const OUT=path.join(__dirname,'tourapi-overview.json');
const ov=(()=>{try{return JSON.parse(fs.readFileSync(OUT,'utf8'));}catch(e){return {};}})();
function get1(svc,id){const url=`https://apis.data.go.kr/B551011/${svc}/detailCommon2?serviceKey=${KEYQ}&MobileOS=ETC&MobileApp=Routemark&_type=json&contentId=${id}`;
 return new Promise((res,rej)=>{https.get(url,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>{try{const j=JSON.parse(d);const it=((j.response.body||{}).items||{}).item||[];res(((Array.isArray(it)?it[0]:it)||{}).overview||'');}catch(e){rej(new Error('detailCommon2: '+d.slice(0,120)));}});}).on('error',rej);});}
async function get(svc,id){for(let i=0;;i++){try{return await get1(svc,id);}catch(e){if(i>=6)throw e;await new Promise(r=>setTimeout(r,5000*(i+1)));}}}
// Keep the first one or two sentences, at most about 220 characters
const clean=t=>t.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const short=t=>{t=clean(t);const s=t.match(/[^.!?。]+[.!?。]+(\s|$)/g)||[t];let o='';for(const x of s){if((o+x).length>220&&o)break;o+=x;}return (o||t).trim().slice(0,260);};
(async()=>{let calls=0;
 for(const a of autoTowns())for(const o of a.sights){
  if(o.id&&ov[o.id]===undefined&&!String(o.id).startsWith('e')){ov[o.id]=short(await get('KorService2',o.id));calls++;}
  const eid=String(o.id).startsWith('e')?String(o.id).slice(1):o.eid;
  if(eid&&ov['e'+eid]===undefined){ov['e'+eid]=short(await get('EngService2',eid));calls++;}
  if(calls%20===0)fs.writeFileSync(OUT,JSON.stringify(ov,null,1));}
 fs.writeFileSync(OUT,JSON.stringify(ov,null,1));console.log('done,',calls,'API calls,',Object.keys(ov).length,'descriptions');
})().catch(e=>{fs.writeFileSync(OUT,JSON.stringify(ov,null,1));console.error('Stopped:',e.message);process.exit(1);});
