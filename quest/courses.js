/* Routemark Quest: course data and shared helpers (visitor app + desk screen).
   To add a region, add one entry to COURSES. Coordinates are only given where checked. */
window.RQ = (function () {
  const COURSES = {
    gokseong: {
      area: 'south-jeolla', // same slug as the site's region page (routemark.kr/south-jeolla/); used to link visits, malls and partners later
      region: ['Gokseong, South Jeolla', '전라남도 곡성군'],
      title: ['Gokseong Train Village Quest', '곡성 기차마을 퀘스트'],
      blurb: [
        'At Seomjin River Train Village, a short walk from the tourist information center, pick one of three photo spots and take your photo there.',
        '관광안내소에서 걸어갈 수 있는 섬진강기차마을 안에서 사진 장소 세 곳 중 한 곳을 골라 사진을 찍어요.'
      ],
      gift: ['Numbered Gokseong city card in lacquer and mother-of-pearl (sample design)', '번호가 새겨진 곡성 옻칠·자개 도시 카드 (예시 디자인)'],
      desk: ['Gokseong tourist information center', '곡성 관광안내소'],
      sample: true,
      tag: 'Gokseong', tagKo: '곡성',                        // town hashtag for the SNS post
      spend: { receipts: 2, minKrw: 20000 }, // no-SNS alternative, pilot example; each local government sets its own rule
      pick: 1, // photo spots: finish any one of them. Spots stay within walking distance of the desk (train village entrance).
      greet: ['annyeonghaseyo, Gokseong!', '안녕하세요, 곡성!'], // optional bonus at the desk: staff say it, the visitor repeats it
      steps: [
        { id: 'g1', type: 'photo', name: ['Steam locomotive in the train village', '기차마을 증기기관차 앞'], q: '섬진강기차마을', lat: 35.2775, lng: 127.3083 },
        { id: 'g2', type: 'photo', name: ['Old Gokseong Station building', '옛 곡성역 건물'], q: '섬진강기차마을', lat: 35.2775, lng: 127.3083 },
        { id: 'g3', type: 'photo', name: ['Seomjin River Rose Park', '섬진강 장미공원'], q: '섬진강장미공원', lat: 35.2799, lng: 127.3073 }
      ]
    }
  };

  // PILOT ONLY: desk codes are computed in the browser from this seed, so a
  // determined person could copy them. The live version moves this to a server.
  const SEED = 'rm-desk';
  const WINDOW_MS = 30000;
  const STAFF_PIN = '2027'; // sample PIN shown in the demo; real PINs live on the server

  async function deskCode(courseId, w) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(SEED + ':' + courseId + ':' + w));
    return String(new DataView(buf).getUint32(0) % 1e6).padStart(6, '0');
  }
  async function checkDeskCode(courseId, code) {
    const w = Math.floor(Date.now() / WINDOW_MS);
    const ok = await Promise.all([deskCode(courseId, w), deskCode(courseId, w - 1)]);
    return ok.includes(String(code).trim());
  }
  function dist(a, b, c, d) {
    const r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r;
    const h = Math.sin(x / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) ** 2;
    return 2 * 6371e3 * Math.asin(Math.sqrt(h));
  }
  function lang() {
    // Same language as the main site: ?lang=, then the site's choice (rm-lang), then the older Quest-only key.
    const q = (location.search.match(/[?&]lang=(ko|en)/) || [])[1];
    if (q) { try { localStorage.setItem('rm-lang', q); } catch (e) {} return q; }
    const s = localStorage.getItem('rm-lang') || localStorage.getItem('rq_lang');
    if (s === 'ko' || s === 'en') return s;
    return (navigator.language || '').toLowerCase().startsWith('ko') ? 'ko' : 'en';
  }
  return { COURSES, deskCode, checkDeskCode, dist, lang, WINDOW_MS, STAFF_PIN, GPS_RADIUS_M: 300 };
})();
