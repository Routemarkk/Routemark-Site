/* Records each photo's size in KB (field kb) in tools/tourapi-data.json, so build-regions.js can skip huge originals.
   Run from the repo root after an import: node tools/tourapi-photo-sizes.js  (no key needed; photos are public) */
const fs=require('fs'),https=require('https'),path=require('path'),p=path.join(__dirname,'tourapi-data.json');const j=JSON.parse(fs.readFileSync(p,'utf8'));
const items=[];for(const t of Object.values(j.towns))for(const k of ['see','eat','fest','pics'])for(const x of (t[k]||[]))if(x.img&&!(x.kb>0))items.push(x);
const head=u=>new Promise(r=>{const q=https.request(u,{method:'GET',headers:{Range:'bytes=0-0'},timeout:15000},res=>{const m=(res.headers['content-range']||'').match(/\/(\d+)/);r(m?+m[1]:(+res.headers['content-length']||0));res.resume();});q.on('error',()=>r(-1));q.on('timeout',()=>{q.destroy();r(-1);});q.end();});
(async()=>{let i=0;const N=12;await Promise.all(Array.from({length:N},async()=>{while(i<items.length){const x=items[i++];const b=await head(x.img);x.kb=b<0?-1:Math.round(b/1024);}}));
fs.writeFileSync(p,JSON.stringify(j,null,1));const big=items.filter(x=>x.kb>700).length,err=items.filter(x=>x.kb<0).length;console.log(items.length,'photos; over 700KB:',big,'failed:',err);})();
