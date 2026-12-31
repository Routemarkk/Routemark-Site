/* Adds an official photo for every map town that has none yet to window.RM_PHOTOS in index.html
   (used by the homepage town cards, the map's town view and town page heroes).
   Source: Korea Tourism Organization TourAPI (tools/tourapi-data.json), KOGL Type 1 photos only, under 600 KB.
   Region photos come from REGION (sights picked by eye from the official photos). Older Wikimedia entries are
   replaced, because Wikimedia rate-limits image loading. Entries this script made carry "auto":1 and are remade each run.
   Run from the repo root before build-regions.js:  node tools/town-photos.js */
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),IX=path.join(ROOT,'index.html');
const TD=Object.assign({},require('./town-details-1.js'),require('./town-details-2.js'),require('./town-details-3.js'));
const {notMed}=require('./town-auto.js');
const TA=JSON.parse(fs.readFileSync(path.join(__dirname,'tourapi-data.json'),'utf8')).towns;
let ix=fs.readFileSync(IX,'utf8');
const re=/window\.RM_PHOTOS=(\{.*?\});/;const m=ix.match(re);if(!m)throw new Error('RM_PHOTOS not found');
const P=JSON.parse(m[1]);for(const k of Object.keys(P))if(P[k].auto||/wikimedia\.org/.test(P[k].src))delete P[k];
// Region hero and homepage card photo: [town on the map, Korean name of the sight]
const REGION={seoul:['Jongno','광화문'],busan:['Haeundae','해운대해수욕장'],daegu:['Seomun Market','국채보상운동기념공원'],incheon:['Chinatown','월미바다열차'],
 gwangju:['Chungjang-ro','5·18민주광장'],daejeon:['Daedeok','한빛탑'],ulsan:['Ganjeolgot','간절곶'],sejong:['Jochiwon','조천연꽃공원'],gyeonggi:['Suwon','수원 화성'],
 gangwon:['Sokcho','속초항'],'north-chungcheong':['Danyang','단양생태체육공원'],'south-chungcheong':['Gongju','공주 반죽동 당간지주'],'north-jeolla':['Namwon','실상암'],
 'south-jeolla':['Yeosu','웅천친수공원'],'north-gyeongsang':['Gyeongju','황성공원'],'south-gyeongsang':['Tongyeong','통영 세병관'],jeju:['Seongsan','성산일출봉'],'ulleung-dokdo':['Ulleungdo','울릉도']};
const S=Function('return '+ix.match(/const SPOTS=(\{[\s\S]*?\});/)[1])();

const nk=v=>v.replace(/\s|\(.*?\)|\[.*?\]|·/g,'');
const entry=o=>({src:o.img,page:'https://api.visitkorea.or.kr/',by:'한국관광공사 (Korea Tourism Organization): '+(o.en||o.ko),lic:'KOGL Type 1',ll:'https://www.kogl.or.kr/info/licenseType1.do',auto:1});
const okImg=o=>notMed(o)&&o.img&&o.kb>0&&o.kb<=600;
let added=0;
const used=new Set();
for(const [r,[town,ko]] of Object.entries(REGION)){const all=[];for(const [k,t] of Object.entries(TA))if(k.startsWith(r+'|'))all.push(...(t.see||[]));
 const o=all.find(x=>okImg(x)&&(nk(x.ko)===nk(ko)||nk(x.ko).startsWith(nk(ko))));if(!o){console.log('region photo not found:',r,ko);continue;}
 P[r]=entry(o);used.add(o.img);added++;}
for(const [r,list] of Object.entries(S))for(const s of list){const k=r+'|'+s[0];if(P[k])continue;
 const see=((TA[k]||{}).see||[]).concat((TA[k]||{}).pics||[]).filter(o=>okImg(o)&&!used.has(o.img));if(!see.length)continue;
 // the town's best-known sight first (first sight of its written guide), else the nearest sight with a photo
 const main=TD[s[0]]&&TD[s[0]].r===r&&TD[s[0]].see[0]?nk(TD[s[0]].see[0][1]):'';
 const o=(main&&see.find(x=>nk(x.ko).includes(main)||main.includes(nk(x.ko))))||see[0];
 used.add(o.img);added++;
 P[k]=entry(o);}
ix=ix.replace(re,()=>'window.RM_PHOTOS='+JSON.stringify(P).replace(/</g,'\\u003c')+';');
fs.writeFileSync(IX,ix);console.log('town photos added:',added,'total entries:',Object.keys(P).length);
