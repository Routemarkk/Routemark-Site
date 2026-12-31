/* Adds an official photo for every map town that has none yet to window.RM_PHOTOS in index.html
   (used by the homepage town cards, the map's town view and town page heroes).
   Source: Korea Tourism Organization TourAPI (tools/tourapi-data.json), KOGL Type 1 photos only, under 600 KB.
   Hand-picked entries are kept; entries this script made carry "auto":1 and are remade each run.
   Run from the repo root before build-regions.js:  node tools/town-photos.js */
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),IX=path.join(ROOT,'index.html');
const TD=Object.assign({},require('./town-details-1.js'),require('./town-details-2.js'),require('./town-details-3.js'));
const {notMed}=require('./town-auto.js');
const TA=JSON.parse(fs.readFileSync(path.join(__dirname,'tourapi-data.json'),'utf8')).towns;
let ix=fs.readFileSync(IX,'utf8');
const re=/window\.RM_PHOTOS=(\{.*?\});/;const m=ix.match(re);if(!m)throw new Error('RM_PHOTOS not found');
const P=JSON.parse(m[1]);for(const k of Object.keys(P))if(P[k].auto)delete P[k];
const S=Function('return '+ix.match(/const SPOTS=(\{[\s\S]*?\});/)[1])();
const used=new Set(Object.values(P).map(p=>p.src));
const nk=v=>v.replace(/\s|\(.*?\)/g,'');
let added=0;
for(const [r,list] of Object.entries(S))for(const s of list){const k=r+'|'+s[0];if(P[k])continue;
 const see=((TA[k]||{}).see||[]).filter(o=>notMed(o)&&o.img&&o.kb>0&&o.kb<=600&&!used.has(o.img));if(!see.length)continue;
 // the town's best-known sight first (first sight of its written guide), else the nearest sight with a photo
 const main=TD[s[0]]&&TD[s[0]].r===r&&TD[s[0]].see[0]?nk(TD[s[0]].see[0][1]):'';
 const o=(main&&see.find(x=>nk(x.ko).includes(main)||main.includes(nk(x.ko))))||see[0];
 used.add(o.img);added++;
 P[k]={src:o.img,page:'https://api.visitkorea.or.kr/',by:'한국관광공사 (Korea Tourism Organization): '+(o.en||o.ko),lic:'KOGL Type 1',ll:'https://www.kogl.or.kr/info/licenseType1.do',auto:1};}
ix=ix.replace(re,()=>'window.RM_PHOTOS='+JSON.stringify(P).replace(/</g,'\\u003c')+';');
fs.writeFileSync(IX,ix);console.log('town photos added:',added,'total entries:',Object.keys(P).length);
